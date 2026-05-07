import requests
import numpy as np
from config import HF_API_TOKEN

HF_URL = "https://api-inference.huggingface.co/pipeline/feature-extraction/openai/clip-vit-base-patch32"
HEADERS = {"Authorization": f"Bearer {HF_API_TOKEN}"}

OCCASION_QUERIES = {
    "casual": "a relaxed casual everyday outfit",
    "formal": "a formal professional business outfit for important meetings",
    "sport": "athletic sportswear for physical exercise",
    "date": "a stylish romantic outfit for a special occasion",
}


def get_embeddings(texts: list) -> list:
    response = requests.post(HF_URL, headers=HEADERS, json={"inputs": texts}, timeout=30)
    response.raise_for_status()
    return response.json()


def cosine_similarity(a: list, b: list) -> float:
    a, b = np.array(a), np.array(b)
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-8))


def recommend_outfit(occasion: str, items: list) -> dict:
    """
    Returns best top, bottom, and shoes from items for the given occasion.
    items: list of dicts with keys: id, name, category, color, occasion
    """
    if not items:
        return {}

    query = OCCASION_QUERIES.get(occasion, f"a {occasion} outfit")
    descriptions = [
        f"{item['color']} {item['occasion']} {item['category']} called {item['name']}"
        for item in items
    ]
    all_texts = [query] + descriptions
    all_embeddings = get_embeddings(all_texts)
    query_emb = all_embeddings[0]
    item_embeddings = all_embeddings[1:]

    scored = [
        {"item": items[i], "score": cosine_similarity(query_emb, item_embeddings[i])}
        for i in range(len(items))
    ]

    result = {}
    for category in ("top", "bottom", "shoes"):
        candidates = [s for s in scored if s["item"]["category"] == category]
        if candidates:
            best = max(candidates, key=lambda x: x["score"])
            result[category] = best["item"]

    return result
