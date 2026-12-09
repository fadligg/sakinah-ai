import json
import math
import re
from collections import Counter
from pathlib import Path
from app.schemas import JournalRiskLevel

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
TIER_ORDER: tuple[JournalRiskLevel, ...] = ("aman", "waspada", "risiko_tinggi", "krisis")


def _extract_features(text: str) -> Counter[str]:
    """
    Mengekstrak fitur hibrida (kata, bigram kata, dan 4-gram karakter)
    agar pencocokan semantik tetap tahan terhadap variasi imbuhan dan bahasa sehari-hari.
    """
    normalized = " ".join(re.findall(r"[a-zA-Z0-9\u00C0-\u024F]+", text.lower()))
    if not normalized:
        return Counter()

    words = normalized.split()
    features: Counter[str] = Counter(f"w:{w}" for w in words)
    for i in range(len(words) - 1):
        features[f"b:{words[i]}_{words[i + 1]}"] += 1

    padded = f" {normalized} "
    if len(padded) >= 4:
        for i in range(len(padded) - 3):
            features[f"c:{padded[i : i + 4]}"] += 1
    return features


class SemanticRiskScorer:
    """
    Layer 2: Pengukur kemiripan semantik berbasis fitur TF-IDF hibrida
    terhadap bank frasa acuan (risk_anchors.json) untuk 4 level risiko.
    """

    def __init__(self, anchors_path: Path | None = None) -> None:
        self.anchors_path = anchors_path or (DATA_DIR / "risk_anchors.json")
        self._idf: dict[str, float] = {}
        self._tier_vectors: dict[JournalRiskLevel, list[dict[str, float]]] = {}
        self.reload()

    def reload(self) -> None:
        with open(self.anchors_path, "r", encoding="utf-8") as f:
            raw: dict[str, list[str]] = json.load(f)

        tier_counters: dict[JournalRiskLevel, list[Counter[str]]] = {
            tier: [_extract_features(sample) for sample in raw.get(tier, [])]
            for tier in TIER_ORDER
        }
        all_docs = [doc for docs in tier_counters.values() for doc in docs]
        n_docs = len(all_docs) or 1

        df: Counter[str] = Counter()
        for doc in all_docs:
            df.update(doc.keys())
        self._idf = {
            term: math.log((n_docs + 1) / (freq + 1)) + 1.0
            for term, freq in df.items()
        }

        self._tier_vectors = {
            tier: [self._to_tfidf_unit(doc) for doc in docs]
            for tier, docs in tier_counters.items()
        }

    def _to_tfidf_unit(self, counts: Counter[str]) -> dict[str, float]:
        weights = {
            term: (1.0 + math.log(freq)) * self._idf.get(term, 1.0)
            for term, freq in counts.items()
            if term in self._idf
        }
        norm = math.sqrt(sum(v * v for v in weights.values()))
        if norm == 0.0:
            return {}
        return {term: val / norm for term, val in weights.items()}

    @staticmethod
    def _cosine(vec_a: dict[str, float], vec_b: dict[str, float]) -> float:
        if not vec_a or not vec_b:
            return 0.0
        if len(vec_a) > len(vec_b):
            vec_a, vec_b = vec_b, vec_a
        return sum(val * vec_b.get(term, 0.0) for term, val in vec_a.items())

    def score(self, text: str) -> dict:
        query_vec = self._to_tfidf_unit(_extract_features(text))
        tier_scores: dict[JournalRiskLevel, float] = {}

        for tier in TIER_ORDER:
            sims = sorted(
                (self._cosine(query_vec, anchor) for anchor in self._tier_vectors.get(tier, [])),
                reverse=True,
            )
            top_sims = sims[:2]
            tier_scores[tier] = round(sum(top_sims) / len(top_sims), 4) if top_sims else 0.0

        best_tier: JournalRiskLevel = "aman"
        # Evaluasi dari tingkat keparahan tertinggi dengan ambang batas terkalibrasi
        if tier_scores["krisis"] >= 0.28 and tier_scores["krisis"] >= tier_scores["aman"] + 0.05:
            best_tier = "krisis"
        elif tier_scores["risiko_tinggi"] >= 0.25 and tier_scores["risiko_tinggi"] >= tier_scores["aman"] + 0.03:
            best_tier = "risiko_tinggi"
        elif tier_scores["waspada"] >= 0.20 and tier_scores["waspada"] >= tier_scores["aman"]:
            best_tier = "waspada"

        return {
            "tier": best_tier,
            "confidence": tier_scores[best_tier],
            "scores": tier_scores,
            "reason": (
                f"Skor kemiripan semantik (Layer 2) tertinggi pada kategori '{best_tier}' "
                f"(skor {tier_scores[best_tier]:.2f})."
            ),
        }


semantic_risk_scorer = SemanticRiskScorer()
