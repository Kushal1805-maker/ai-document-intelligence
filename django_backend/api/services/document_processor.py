"""
Document processing service.

Responsibilities:
  1. Split raw text into overlapping chunks.
  2. Generate a lightweight extractive summary.
  3. Extract key metadata (word count, topics, structure).
  4. Persist chunks + metadata into ChromaDB for semantic search.
  5. Update the Django Document record with the summary.
"""

import re
import uuid
from collections import Counter
from .vector_store import get_collection


# ---------------------------------------------------------------------------
# Text utilities
# ---------------------------------------------------------------------------

def split_text_into_chunks(text: str, chunk_size: int = 1000, overlap: int = 200):
    """Split *text* into overlapping chunks of *chunk_size* characters."""
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        chunks.append(text[start:end])
        if end == len(text):
            break
        start = end - overlap
    return chunks


def generate_intelligent_summary(text: str) -> str:
    """Extractive summary: first sentence of each paragraph, up to 5 sentences."""
    try:
        clean = re.sub(r'\s+', ' ', text).strip()
        paragraphs = [p for p in re.split(r'\n\s*\n', clean) if len(p.strip()) > 50]
        sentences = []
        for para in paragraphs:
            parts = [s for s in re.split(r'[.!?]+', para) if len(s.strip()) > 20]
            if parts:
                sentences.append(parts[0].strip())

        summary = '. '.join(sentences[:5])
        if summary and not summary.endswith('.'):
            summary += '.'

        if not summary or len(summary) < 50:
            words = clean.split()
            summary = ' '.join(words[:100]) + '...'

        return summary or 'Document content processed successfully.'
    except Exception as exc:
        print(f'Error generating summary: {exc}')
        return 'Document content processed successfully.'


def extract_key_information(text: str) -> dict:
    """Return basic statistics and dominant topics for the document."""
    info = {
        'wordCount': 0,
        'paragraphCount': 0,
        'hasStructuredContent': False,
        'topics': [],
    }
    try:
        info['wordCount'] = len([w for w in text.split() if w.strip()])
        info['paragraphCount'] = len([p for p in re.split(r'\n\s*\n', text) if p.strip()])
        info['hasStructuredContent'] = bool(
            re.search(r'\b(chapter|section|module|part)\s+\d+', text, re.IGNORECASE)
            or re.search(r'^\s*\d+\.\s+', text, re.MULTILINE)
            or re.search(r'^\s*[*\-]\s+', text, re.MULTILINE)
        )
        words = [
            w for w in re.split(r'\s+', re.sub(r'[^\w\s]', ' ', text.lower()))
            if len(w) > 4
        ]
        info['topics'] = [w for w, _ in Counter(words).most_common(10)]
    except Exception as exc:
        print(f'Error extracting key information: {exc}')
    return info


# ---------------------------------------------------------------------------
# ChromaDB helpers
# ---------------------------------------------------------------------------

def _upsert_chunks_to_chroma(doc_id: int, chunks: list[str], metadata: dict):
    """
    Upsert all chunks for *doc_id* into the shared ChromaDB collection.

    ChromaDB's default embedding function (all-MiniLM-L6-v2 via sentence-
    transformers) will embed the chunks automatically on first use.
    """
    if not chunks:
        return

    collection = get_collection()

    ids = [f"doc_{doc_id}_chunk_{i}" for i in range(len(chunks))]
    metadatas = [
        {
            'document_id': str(doc_id),
            'chunk_index': i,
            **{k: str(v) for k, v in metadata.items()},
        }
        for i in range(len(chunks))
    ]

    # Upsert so re-processing a doc replaces old vectors
    collection.upsert(documents=chunks, ids=ids, metadatas=metadatas)
    print(f'ChromaDB: upserted {len(chunks)} chunks for document {doc_id}')


def delete_document_from_chroma(doc_id: int):
    """Remove all vectors for a given document from ChromaDB."""
    try:
        collection = get_collection()
        results = collection.get(where={'document_id': str(doc_id)})
        if results and results.get('ids'):
            collection.delete(ids=results['ids'])
            print(f'ChromaDB: deleted {len(results["ids"])} chunks for document {doc_id}')
    except Exception as exc:
        print(f'ChromaDB delete failed for doc {doc_id}: {exc}')


# ---------------------------------------------------------------------------
# Main entry point (called as a background task)
# ---------------------------------------------------------------------------

def process_document(document_id: int, text: str):
    """
    Full processing pipeline for a single document.

    This function is designed to be called from a django-q2 background task
    so it never blocks the HTTP request cycle.
    """
    # Deferred import avoids circular imports and Django app-registry issues
    # when the function is called from a worker process.
    from api.models import Document  # noqa: PLC0415

    try:
        print(f'Processing document {document_id}')

        summary = generate_intelligent_summary(text)
        key_info = extract_key_information(text)
        chunks = split_text_into_chunks(text, chunk_size=1200, overlap=300)

        # Persist to ChromaDB
        _upsert_chunks_to_chroma(
            doc_id=document_id,
            chunks=chunks,
            metadata={
                'word_count': key_info['wordCount'],
                'topics': ','.join(key_info.get('topics', [])),
            },
        )

        # Update the Django model record
        Document.objects.filter(id=document_id).update(
            summary=summary,
            processingStatus='completed',
        )

        print(
            f'Done: document {document_id} — '
            f'{key_info["wordCount"]} words, '
            f'{key_info["paragraphCount"]} paragraphs, '
            f'{len(chunks)} chunks'
        )

        return {
            'success': True,
            'summary': summary,
            'keyInfo': key_info,
            'chunkCount': len(chunks),
        }

    except Exception as exc:
        print(f'Error processing document {document_id}: {exc}')
        try:
            from api.models import Document  # noqa: PLC0415
            Document.objects.filter(id=document_id).update(processingStatus='failed')
        except Exception:
            pass
        raise
