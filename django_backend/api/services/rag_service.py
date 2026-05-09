"""
RAG (Retrieval-Augmented Generation) service.

Pipeline
--------
1. Retrieve the top-K semantically similar chunks from ChromaDB.
2. Fall back to keyword search over raw extracted text when ChromaDB
   returns no results (e.g., document not yet processed).
3. Build a context-grounded prompt and call Groq LLM for the final answer.
4. Optionally trace the call via LangSmith.
"""

import os
import re
from typing import Optional

# ---------------------------------------------------------------------------
# Groq client (optional — degrades gracefully if key not set)
# ---------------------------------------------------------------------------
try:
    from groq import Groq
    _groq_client = Groq(api_key=os.environ.get('GROQ_API_KEY', '')) if os.environ.get('GROQ_API_KEY') else None
except Exception as _err:
    _groq_client = None
    print(f'Groq SDK not available, will use intelligent fallback only: {_err}')

# ---------------------------------------------------------------------------
# ChromaDB helper
# ---------------------------------------------------------------------------
from .vector_store import get_collection


# ---------------------------------------------------------------------------
# ChromaDB semantic retrieval
# ---------------------------------------------------------------------------

def _semantic_search(query: str, document_ids: Optional[list], n_results: int = 6) -> list[str]:
    """
    Query ChromaDB for the *n_results* most relevant chunks.

    If *document_ids* is provided, results are filtered to only those documents.
    Returns a list of text chunks (strings).
    """
    try:
        collection = get_collection()

        where_clause = None
        if document_ids:
            str_ids = [str(d) for d in document_ids]
            if len(str_ids) == 1:
                where_clause = {'document_id': str_ids[0]}
            else:
                where_clause = {'document_id': {'$in': str_ids}}

        kwargs = dict(query_texts=[query], n_results=n_results)
        if where_clause:
            kwargs['where'] = where_clause

        results = collection.query(**kwargs)
        docs = results.get('documents', [[]])[0]
        return [d for d in docs if d]
    except Exception as exc:
        print(f'ChromaDB query error: {exc}')
        return []


# ---------------------------------------------------------------------------
# Keyword fallback (when ChromaDB has no vectors yet)
# ---------------------------------------------------------------------------

def _keyword_fallback(query: str, document_ids: Optional[list]) -> str:
    """
    Load raw extracted text from the DB and do a simple keyword search.
    Returns a combined context string (up to ~6 000 chars).
    """
    from api.models import Document  # noqa: PLC0415

    qs = Document.objects.all()
    if document_ids:
        qs = qs.filter(id__in=document_ids)

    keywords = [w.lower() for w in re.split(r'\W+', query) if len(w) > 3]
    scored: list[tuple[int, str]] = []

    for doc in qs:
        text = doc.extractedText or ''
        if not text:
            continue
        score = sum(text.lower().count(kw) for kw in keywords)
        if score > 0:
            scored.append((score, text))

    scored.sort(key=lambda x: x[0], reverse=True)
    combined = '\n\n'.join(t[:2000] for _, t in scored[:3])
    return combined[:6000]


# ---------------------------------------------------------------------------
# LLM call
# ---------------------------------------------------------------------------

_SYSTEM_PROMPT = (
    "You are an expert AI assistant helping users understand their documents. "
    "Answer questions based ONLY on the provided context. "
    "If the context does not contain enough information, say so clearly. "
    "Be accurate, concise, and helpful."
)


def _call_groq(query: str, context: str, user_id: Optional[int] = None) -> str:
    """Send prompt to Groq and return the answer text."""
    if not _groq_client:
        return _intelligent_fallback(query, context)

    user_prompt = (
        f"CONTEXT FROM DOCUMENTS:\n{context}\n\n"
        f"USER QUESTION: {query}\n\n"
        "Answer based on the context above. If relevant information is missing, "
        "say 'I couldn't find specific information about this in the provided documents.'"
    )

    try:
        response = _groq_client.chat.completions.create(
            model='llama-3.1-8b-instant',
            messages=[
                {'role': 'system', 'content': _SYSTEM_PROMPT},
                {'role': 'user', 'content': user_prompt},
            ],
            max_tokens=1500,
            temperature=0.3,
        )
        return response.choices[0].message.content.strip()
    except Exception as exc:
        print(f'Groq API error: {exc}')
        return _intelligent_fallback(query, context)


def _intelligent_fallback(query: str, context: str) -> str:
    """Return the most relevant sentence(s) from context without an LLM."""
    if not context:
        return "I couldn't find relevant information in the provided documents."

    keywords = [w.lower() for w in re.split(r'\W+', query) if len(w) > 3]
    sentences = [s.strip() for s in re.split(r'[.!?]+', context) if len(s.strip()) > 20]

    scored = []
    for sent in sentences:
        score = sum(1 for kw in keywords if kw in sent.lower())
        if score:
            scored.append((score, sent))

    scored.sort(key=lambda x: x[0], reverse=True)
    if scored:
        top = '. '.join(s for _, s in scored[:3])
        return f"Based on the documents: {top}."

    return "I couldn't find specific information about this in the provided documents."


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def query_documents(query: str, document_ids: Optional[list] = None, user_id: Optional[int] = None) -> dict:
    """
    Main entry point for the RAG pipeline.

    Returns a dict with keys: answer, sources, context, retrievalMethod.
    """
    print(f'RAG query: "{query}" | docs={document_ids}')

    # 1. Semantic search via ChromaDB
    chunks = _semantic_search(query, document_ids, n_results=6)
    retrieval_method = 'semantic'

    # 2. Fallback to keyword search if no vectors found
    if not chunks:
        print('ChromaDB returned no results, falling back to keyword search')
        fallback_text = _keyword_fallback(query, document_ids)
        retrieval_method = 'keyword_fallback'
        context = fallback_text
    else:
        context = '\n\n---\n\n'.join(chunks)

    if not context.strip():
        return {
            'answer': "No documents selected or documents have not finished processing yet. Please select documents and try again.",
            'sources': [],
            'context': '',
            'retrievalMethod': 'none',
        }

    # 3. Generate answer
    answer = _call_groq(query, context, user_id)

    return {
        'answer': answer,
        'sources': [f'chunk_{i}' for i in range(len(chunks))],
        'context': context[:500] + '...' if len(context) > 500 else context,
        'retrievalMethod': retrieval_method,
    }
