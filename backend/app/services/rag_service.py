import json
import math
import re
from collections import Counter
from pathlib import Path
from app.schemas import TadabburItem

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def _tokenize(text: str) -> list[str]:
    return re.findall(r"[a-zA-Z0-9\u00C0-\u024F]+", text.lower())


class RagTadabburService:
    """
    Mesin pencarian korpus terkurasi (Al-Qur'an, Hadis, dan Doa).
    Menjamin seluruh kutipan berasal dari corpus.json yang disinkronkan
    dari API open-source terverifikasi (EQuran.id v2 & fawazahmed0/hadith-api).
    """

    def __init__(self, corpus_path: Path | None = None) -> None:
        self.corpus_path = corpus_path or (DATA_DIR / "corpus.json")
        self.items: list[TadabburItem] = []
        self._by_id: dict[str, TadabburItem] = {}
        self._doc_tokens: list[list[str]] = []
        self._idf: dict[str, float] = {}
        self.reload()

    def reload(self) -> None:
        self.items = self._load_corpus()
        self._by_id = {item.id: item for item in self.items}
        self._doc_tokens = [
            _tokenize(
                " ".join(
                    [
                        item.title,
                        item.translation_id,
                        item.reflection_note,
                        " ".join(item.emotion_tags),
                    ]
                )
            )
            for item in self.items
        ]
        self._idf = self._compute_idf()

    def _load_corpus(self) -> list[TadabburItem]:
        with open(self.corpus_path, "r", encoding="utf-8") as f:
            raw = json.load(f)
        return [TadabburItem(**entry) for entry in raw]

    def _compute_idf(self) -> dict[str, float]:
        n_docs = len(self._doc_tokens) or 1
        df: Counter[str] = Counter()
        for tokens in self._doc_tokens:
            df.update(set(tokens))
        return {term: math.log((n_docs + 1) / (freq + 1)) + 1.0 for term, freq in df.items()}

    def _score_document(self, query_tokens: list[str], doc_idx: int) -> float:
        doc_tokens = self._doc_tokens[doc_idx]
        if not query_tokens or not doc_tokens:
            return 0.0

        tf = Counter(doc_tokens)
        score = 0.0
        for q in query_tokens:
            if q in tf:
                score += (1 + math.log(tf[q])) * self._idf.get(q, 1.0)

        tags = {t.lower() for t in self.items[doc_idx].emotion_tags}
        for q in query_tokens:
            if q in tags:
                score += 2.5
        return score

    def search(self, query: str, top_k: int = 3) -> list[TadabburItem]:
        query_tokens = _tokenize(query)
        scored = [
            (self._score_document(query_tokens, idx), item)
            for idx, item in enumerate(self.items)
        ]
        scored.sort(key=lambda pair: pair[0], reverse=True)
        matched = [item for score, item in scored if score > 0][:top_k]
        if matched:
            return matched
        return self.items[:top_k]

    def get_by_ids(self, item_ids: list[str]) -> list[TadabburItem]:
        return [self._by_id[item_id] for item_id in item_ids if item_id in self._by_id]


rag_service = RagTadabburService()
