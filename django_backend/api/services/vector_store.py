"""
Centralized ChromaDB client — initialized once, reused everywhere.
Stores its data on disk inside django_backend/chroma_data/.
"""
import os
import chromadb
from chromadb.config import Settings

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHROMA_PATH = os.path.join(BASE_DIR, "chroma_data")


def get_chroma_client():
    """Return a persistent ChromaDB client (thread-safe singleton pattern)."""
    return chromadb.PersistentClient(path=CHROMA_PATH)


def get_collection(client=None, name="documents"):
    """Get or create the named collection with cosine distance."""
    if client is None:
        client = get_chroma_client()
    return client.get_or_create_collection(
        name=name,
        metadata={"hnsw:space": "cosine"},
    )
