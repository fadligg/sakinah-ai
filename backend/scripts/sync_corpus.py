import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.services.opensource_rag_sync import sync_corpus_from_opensource_apis

if __name__ == "__main__":
    result = sync_corpus_from_opensource_apis()
    print(result)
