# Smart Wardrobe AI — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack AI-powered smart wardrobe mobile app with outfit recommendations (CLIP), fashion chat (Mistral 7B), outfit visualization (Stable Diffusion), and sustainability tracking — all using free tools only.

**Architecture:** Expo (React Native) mobile app → Flask API on Render.com → Hugging Face Inference API for AI + Supabase for database, storage, and auth. Mobile app authenticates directly with Supabase JS; Flask verifies Supabase JWTs on every request.

**Tech Stack:** Python 3.11 · Flask 3.0 · supabase-py 2.x · numpy · requests · Expo SDK 51 · TypeScript · @supabase/supabase-js · expo-router · expo-image-picker · Render.com (free) · Supabase (free) · Hugging Face Inference API (free)

---

## File Map

```
smart-wardrobe-ai/
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── requirements.txt
│   ├── render.yaml
│   ├── middleware/
│   │   ├── __init__.py
│   │   └── auth.py
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── wardrobe.py
│   │   ├── recommend.py
│   │   ├── chat.py
│   │   └── sustainability.py
│   ├── services/
│   │   ├── __init__.py
│   │   ├── supabase_client.py
│   │   ├── clip_service.py
│   │   ├── llm_service.py
│   │   └── sd_service.py
│   └── tests/
│       ├── conftest.py
│       ├── test_wardrobe.py
│       ├── test_recommend.py
│       ├── test_chat.py
│       └── test_sustainability.py
└── mobile/
    ├── package.json
    ├── app.json
    ├── .env
    ├── app/
    │   ├── _layout.tsx
    │   ├── (auth)/
    │   │   └── index.tsx
    │   └── (tabs)/
    │       ├── _layout.tsx
    │       ├── wardrobe/
    │       │   ├── index.tsx
    │       │   └── add-item.tsx
    │       ├── recommend/
    │       │   ├── index.tsx
    │       │   └── visual.tsx
    │       ├── chat.tsx
    │       └── sustainability.tsx
    ├── services/
    │   ├── supabase.ts
    │   └── api.ts
    ├── types/
    │   └── index.ts
    └── components/
        ├── ClothingCard.tsx
        ├── ChatBubble.tsx
        └── LoadingOverlay.tsx
```

---

## Task 1: Repository Setup & Backend Scaffold

**Files:**
- Create: `backend/app.py`
- Create: `backend/config.py`
- Create: `backend/requirements.txt`
- Create: `backend/middleware/__init__.py`
- Create: `backend/routes/__init__.py`
- Create: `backend/services/__init__.py`

- [ ] **Step 1: Create the project structure**

```bash
cd "c:\Users\Nwobodo Samuel\Documents\smart-wardrobe-ai"
mkdir backend\middleware backend\routes backend\services backend\tests
type nul > backend\middleware\__init__.py
type nul > backend\routes\__init__.py
type nul > backend\services\__init__.py
type nul > backend\tests\__init__.py
```

- [ ] **Step 2: Write requirements.txt**

```
# backend/requirements.txt
flask==3.0.3
flask-cors==4.0.1
supabase==2.4.6
python-dotenv==1.0.1
requests==2.31.0
numpy==1.26.4
gunicorn==21.2.0
pytest==8.1.1
pytest-mock==3.14.0
```

- [ ] **Step 3: Write config.py**

```python
# backend/config.py
import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")
HF_API_TOKEN = os.getenv("HF_API_TOKEN", "")
```

- [ ] **Step 4: Write app.py**

```python
# backend/app.py
from flask import Flask
from flask_cors import CORS
from routes.wardrobe import wardrobe_bp
from routes.recommend import recommend_bp
from routes.chat import chat_bp
from routes.sustainability import sustainability_bp


def create_app():
    app = Flask(__name__)
    CORS(app)
    app.register_blueprint(wardrobe_bp, url_prefix="/wardrobe")
    app.register_blueprint(recommend_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(sustainability_bp)
    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
```

- [ ] **Step 5: Create a .env file for local development**

```bash
# backend/.env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key-here
HF_API_TOKEN=hf_your_token_here
```

- [ ] **Step 6: Install dependencies and verify Flask runs**

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
python app.py
```

Expected output:
```
 * Running on http://127.0.0.1:5000
 * Debug mode: on
```

- [ ] **Step 7: Commit**

```bash
cd ..
git init
git add backend/
git commit -m "feat: scaffold Flask backend with blueprints"
```

---

## Task 2: Supabase Database & Storage Setup

**No code files — done in Supabase dashboard.**

- [ ] **Step 1: Create a free Supabase project**

Go to https://supabase.com → New Project → name it `smart-wardrobe` → choose a region → note the Project URL and service_role key (Settings → API).

- [ ] **Step 2: Run the database schema in SQL Editor**

In Supabase dashboard → SQL Editor → New query → paste and run:

```sql
-- Enable UUID
create extension if not exists "uuid-ossp";

-- Clothing items
create table clothing_items (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  category text not null check (category in ('top','bottom','shoes','accessory')),
  color text not null,
  occasion text not null check (occasion in ('casual','formal','sport','date')),
  image_url text,
  wear_count integer default 0,
  last_worn_at timestamptz,
  created_at timestamptz default now()
);

alter table clothing_items enable row level security;
create policy "own items" on clothing_items for all using (auth.uid() = user_id);

-- Outfits
create table outfits (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  item_ids uuid[] not null,
  occasion text not null,
  generated_image_url text,
  created_at timestamptz default now()
);

alter table outfits enable row level security;
create policy "own outfits" on outfits for all using (auth.uid() = user_id);

-- Chat history
create table chat_history (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('user','assistant')),
  message text not null,
  created_at timestamptz default now()
);

alter table chat_history enable row level security;
create policy "own chat" on chat_history for all using (auth.uid() = user_id);
```

- [ ] **Step 3: Create Supabase Storage bucket**

In Supabase dashboard → Storage → New Bucket → name: `clothing-images` → toggle Public ON → Create.

Then create a second bucket: name `outfit-images` → Public ON → Create.

- [ ] **Step 4: Copy credentials into backend/.env**

From Supabase → Settings → API:
- `SUPABASE_URL` = Project URL (e.g. `https://abcdef.supabase.co`)
- `SUPABASE_SERVICE_KEY` = `service_role` secret key (not the anon key)

- [ ] **Step 5: Get a free Hugging Face token**

Go to https://huggingface.co → Settings → Access Tokens → New Token → role: Read → copy it into `.env` as `HF_API_TOKEN`.

---

## Task 3: Auth Middleware & Supabase Client

**Files:**
- Create: `backend/services/supabase_client.py`
- Create: `backend/middleware/auth.py`
- Create: `backend/tests/conftest.py`

- [ ] **Step 1: Write the Supabase client**

```python
# backend/services/supabase_client.py
from supabase import create_client, Client
from config import SUPABASE_URL, SUPABASE_SERVICE_KEY

supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
```

- [ ] **Step 2: Write the auth middleware**

```python
# backend/middleware/auth.py
from functools import wraps
from flask import request, jsonify, g
from services.supabase_client import supabase


def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Missing or invalid Authorization header"}), 401
        token = auth_header[7:]
        try:
            response = supabase.auth.get_user(token)
            g.user_id = response.user.id
        except Exception:
            return jsonify({"error": "Invalid or expired token"}), 401
        return f(*args, **kwargs)
    return decorated
```

- [ ] **Step 3: Write conftest.py for tests**

```python
# backend/tests/conftest.py
import pytest
from app import create_app


@pytest.fixture
def app():
    app = create_app()
    app.config["TESTING"] = True
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def auth_headers(mocker):
    """Patch require_auth so tests don't need a real Supabase token."""
    from flask import g
    mocker.patch(
        "middleware.auth.supabase.auth.get_user",
        return_value=type("R", (), {"user": type("U", (), {"id": "test-user-uuid"})()})(),
    )
    return {"Authorization": "Bearer fake-test-token"}
```

- [ ] **Step 4: Run tests to confirm setup is healthy**

```bash
cd backend
pytest tests/ -v
```

Expected: `no tests ran` (0 tests collected) — that's fine, we haven't written test functions yet.

- [ ] **Step 5: Commit**

```bash
git add backend/
git commit -m "feat: add Supabase client and auth middleware"
```

---

## Task 4: Wardrobe CRUD Endpoints

**Files:**
- Create: `backend/routes/wardrobe.py`
- Create: `backend/tests/test_wardrobe.py`

- [ ] **Step 1: Write the failing tests**

```python
# backend/tests/test_wardrobe.py
import json
import pytest


def test_get_wardrobe_requires_auth(client):
    response = client.get("/wardrobe")
    assert response.status_code == 401


def test_get_wardrobe_returns_list(client, auth_headers, mocker):
    mocker.patch(
        "routes.wardrobe.supabase.table",
        return_value=type("T", (), {
            "select": lambda self, *a: self,
            "eq": lambda self, *a: self,
            "order": lambda self, *a: self,
            "execute": lambda self: type("R", (), {"data": []})(),
        })(),
    )
    response = client.get("/wardrobe", headers=auth_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_add_item_requires_name(client, auth_headers):
    response = client.post(
        "/wardrobe",
        headers={**auth_headers, "Content-Type": "application/json"},
        data=json.dumps({"category": "top", "color": "blue", "occasion": "casual"}),
    )
    assert response.status_code == 400
    assert "name" in response.get_json()["error"]
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
pytest tests/test_wardrobe.py -v
```

Expected: `FAILED` — routes not implemented yet.

- [ ] **Step 3: Write the wardrobe route**

```python
# backend/routes/wardrobe.py
import uuid
from flask import Blueprint, request, jsonify, g
from middleware.auth import require_auth
from services.supabase_client import supabase

wardrobe_bp = Blueprint("wardrobe", __name__)


@wardrobe_bp.get("")
@require_auth
def get_wardrobe():
    result = (
        supabase.table("clothing_items")
        .select("*")
        .eq("user_id", g.user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return jsonify(result.data)


@wardrobe_bp.post("")
@require_auth
def add_item():
    data = request.get_json()
    name = data.get("name", "").strip()
    category = data.get("category", "").strip()
    color = data.get("color", "").strip()
    occasion = data.get("occasion", "").strip()
    image_url = data.get("image_url", None)

    if not name:
        return jsonify({"error": "name is required"}), 400
    if category not in ("top", "bottom", "shoes", "accessory"):
        return jsonify({"error": "invalid category"}), 400
    if occasion not in ("casual", "formal", "sport", "date"):
        return jsonify({"error": "invalid occasion"}), 400

    result = supabase.table("clothing_items").insert({
        "user_id": g.user_id,
        "name": name,
        "category": category,
        "color": color,
        "occasion": occasion,
        "image_url": image_url,
    }).execute()
    return jsonify(result.data[0]), 201


@wardrobe_bp.patch("/<item_id>/wear")
@require_auth
def mark_worn(item_id):
    from datetime import datetime, timezone
    item = (
        supabase.table("clothing_items")
        .select("wear_count")
        .eq("id", item_id)
        .eq("user_id", g.user_id)
        .execute()
    )
    if not item.data:
        return jsonify({"error": "Item not found"}), 404
    new_count = item.data[0]["wear_count"] + 1
    result = supabase.table("clothing_items").update({
        "wear_count": new_count,
        "last_worn_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", item_id).eq("user_id", g.user_id).execute()
    return jsonify(result.data[0])


@wardrobe_bp.delete("/<item_id>")
@require_auth
def delete_item(item_id):
    result = (
        supabase.table("clothing_items")
        .delete()
        .eq("id", item_id)
        .eq("user_id", g.user_id)
        .execute()
    )
    if not result.data:
        return jsonify({"error": "Item not found"}), 404
    return jsonify({"deleted": item_id})


@wardrobe_bp.post("/upload-image")
@require_auth
def upload_image():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400
    file = request.files["file"]
    file_bytes = file.read()
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "jpg"
    path = f"{g.user_id}/{uuid.uuid4()}.{ext}"
    supabase.storage.from_("clothing-images").upload(
        path=path,
        file=file_bytes,
        file_options={"content-type": f"image/{ext}"},
    )
    url = supabase.storage.from_("clothing-images").get_public_url(path)
    return jsonify({"url": url})
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
pytest tests/test_wardrobe.py -v
```

Expected:
```
PASSED tests/test_wardrobe.py::test_get_wardrobe_requires_auth
PASSED tests/test_wardrobe.py::test_get_wardrobe_returns_list
PASSED tests/test_wardrobe.py::test_add_item_requires_name
```

- [ ] **Step 5: Commit**

```bash
git add backend/
git commit -m "feat: wardrobe CRUD endpoints with tests"
```

---

## Task 5: CLIP Recommendation Service

**Files:**
- Create: `backend/services/clip_service.py`
- Create: `backend/routes/recommend.py`
- Create: `backend/tests/test_recommend.py`

- [ ] **Step 1: Write the failing test**

```python
# backend/tests/test_recommend.py
import json
import pytest


def test_recommend_requires_auth(client):
    response = client.post("/recommend", json={"occasion": "casual"})
    assert response.status_code == 401


def test_recommend_returns_outfit(client, auth_headers, mocker):
    fake_items = [
        {"id": "1", "name": "Blue Shirt", "category": "top", "color": "blue", "occasion": "casual"},
        {"id": "2", "name": "Black Jeans", "category": "bottom", "color": "black", "occasion": "casual"},
        {"id": "3", "name": "White Sneakers", "category": "shoes", "color": "white", "occasion": "casual"},
    ]
    mocker.patch("routes.recommend.supabase.table", return_value=type("T", (), {
        "select": lambda self, *a: self,
        "eq": lambda self, *a: self,
        "execute": lambda self: type("R", (), {"data": fake_items})(),
    })())
    mocker.patch(
        "routes.recommend.clip_service.recommend_outfit",
        return_value={"top": fake_items[0], "bottom": fake_items[1], "shoes": fake_items[2]},
    )
    response = client.post("/recommend", headers={**auth_headers, "Content-Type": "application/json"},
                           data=json.dumps({"occasion": "casual"}))
    assert response.status_code == 200
    body = response.get_json()
    assert "top" in body
    assert "bottom" in body
    assert "shoes" in body
```

- [ ] **Step 2: Run to confirm it fails**

```bash
pytest tests/test_recommend.py -v
```

Expected: `FAILED` — clip_service not implemented yet.

- [ ] **Step 3: Write the CLIP service**

```python
# backend/services/clip_service.py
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


def get_embeddings(texts: list[str]) -> list[list[float]]:
    response = requests.post(HF_URL, headers=HEADERS, json={"inputs": texts}, timeout=30)
    response.raise_for_status()
    return response.json()


def cosine_similarity(a: list[float], b: list[float]) -> float:
    a, b = np.array(a), np.array(b)
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-8))


def recommend_outfit(occasion: str, items: list[dict]) -> dict:
    """
    Returns best top, bottom, and shoes from items for the given occasion.
    items: list of dicts with keys: id, name, category, color, occasion
    """
    if not items:
        return {}

    query = OCCASION_QUERIES.get(occasion, f"a {occasion} outfit")
    descriptions = [f"{item['color']} {item['occasion']} {item['category']} called {item['name']}"
                    for item in items]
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
```

- [ ] **Step 4: Write the recommend route**

```python
# backend/routes/recommend.py
from flask import Blueprint, request, jsonify, g
from middleware.auth import require_auth
from services.supabase_client import supabase
import services.clip_service as clip_service

recommend_bp = Blueprint("recommend", __name__)


@recommend_bp.post("/recommend")
@require_auth
def recommend():
    data = request.get_json()
    occasion = data.get("occasion", "casual")
    if occasion not in ("casual", "formal", "sport", "date"):
        return jsonify({"error": "Invalid occasion. Use: casual, formal, sport, date"}), 400

    items_result = (
        supabase.table("clothing_items")
        .select("id,name,category,color,occasion")
        .eq("user_id", g.user_id)
        .execute()
    )
    items = items_result.data
    if not items:
        return jsonify({"error": "No clothing items found. Add items to your wardrobe first."}), 422

    try:
        outfit = clip_service.recommend_outfit(occasion, items)
    except Exception as e:
        return jsonify({"error": f"AI service unavailable: {str(e)}"}), 503

    return jsonify(outfit)


@recommend_bp.post("/generate-outfit")
@require_auth
def generate_outfit():
    from services.sd_service import generate_outfit_image
    from services.supabase_client import supabase as sb
    import uuid

    data = request.get_json()
    occasion = data.get("occasion", "casual")
    items = data.get("items", [])

    if not items:
        return jsonify({"error": "items list is required"}), 400

    try:
        image_bytes = generate_outfit_image(occasion, items)
    except Exception as e:
        return jsonify({"error": f"Image generation failed: {str(e)}"}), 503

    path = f"{g.user_id}/{uuid.uuid4()}.png"
    sb.storage.from_("outfit-images").upload(
        path=path,
        file=image_bytes,
        file_options={"content-type": "image/png"},
    )
    image_url = sb.storage.from_("outfit-images").get_public_url(path)

    item_ids = [item["id"] for item in items if "id" in item]
    sb.table("outfits").insert({
        "user_id": g.user_id,
        "item_ids": item_ids,
        "occasion": occasion,
        "generated_image_url": image_url,
    }).execute()

    return jsonify({"image_url": image_url})
```

- [ ] **Step 5: Run tests**

```bash
pytest tests/test_recommend.py -v
```

Expected:
```
PASSED tests/test_recommend.py::test_recommend_requires_auth
PASSED tests/test_recommend.py::test_recommend_returns_outfit
```

- [ ] **Step 6: Commit**

```bash
git add backend/
git commit -m "feat: CLIP outfit recommendation service and route"
```

---

## Task 6: Mistral Fashion Chat

**Files:**
- Create: `backend/services/llm_service.py`
- Create: `backend/routes/chat.py`
- Create: `backend/tests/test_chat.py`

- [ ] **Step 1: Write the failing tests**

```python
# backend/tests/test_chat.py
import json
import pytest


def test_chat_requires_auth(client):
    response = client.post("/chat", json={"message": "hello"})
    assert response.status_code == 401


def test_chat_requires_message(client, auth_headers):
    response = client.post("/chat", headers={**auth_headers, "Content-Type": "application/json"},
                           data=json.dumps({}))
    assert response.status_code == 400


def test_chat_returns_reply(client, auth_headers, mocker):
    mocker.patch("routes.chat.supabase.table", return_value=type("T", (), {
        "select": lambda self, *a: self,
        "eq": lambda self, *a: self,
        "order": lambda self, *a: self,
        "limit": lambda self, *a: self,
        "execute": lambda self: type("R", (), {"data": []})(),
        "insert": lambda self, *a: self,
    })())
    mocker.patch("routes.chat.llm_service.get_fashion_advice", return_value="Wear your blue shirt!")
    response = client.post("/chat", headers={**auth_headers, "Content-Type": "application/json"},
                           data=json.dumps({"message": "What should I wear today?"}))
    assert response.status_code == 200
    assert response.get_json()["reply"] == "Wear your blue shirt!"
```

- [ ] **Step 2: Run to confirm they fail**

```bash
pytest tests/test_chat.py -v
```

Expected: `FAILED`

- [ ] **Step 3: Write the LLM service**

```python
# backend/services/llm_service.py
import requests
from config import HF_API_TOKEN

HF_URL = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3"
HEADERS = {"Authorization": f"Bearer {HF_API_TOKEN}"}

SYSTEM_PROMPT = (
    "You are StyleAI, a friendly and knowledgeable fashion advisor. "
    "You help users decide what to wear based on occasions, weather, and their personal wardrobe. "
    "Keep responses concise, warm, and practical. "
    "If the user's wardrobe is provided, refer to specific items they own."
)


def get_fashion_advice(user_message: str, chat_history: list[dict], wardrobe_summary: str) -> str:
    history_text = ""
    for msg in chat_history[-6:]:
        role = "User" if msg["role"] == "user" else "StyleAI"
        history_text += f"{role}: {msg['message']}\n"

    context = f"{SYSTEM_PROMPT}\n\nUser's wardrobe: {wardrobe_summary}\n\n{history_text}User: {user_message}"
    prompt = f"<s>[INST] {context} [/INST]"

    response = requests.post(
        HF_URL,
        headers=HEADERS,
        json={
            "inputs": prompt,
            "parameters": {
                "max_new_tokens": 400,
                "temperature": 0.7,
                "do_sample": True,
                "return_full_text": False,
            },
        },
        timeout=60,
    )
    response.raise_for_status()
    result = response.json()
    if isinstance(result, list) and result:
        return result[0].get("generated_text", "").strip()
    return "I'm having trouble right now. Please try again in a moment."
```

- [ ] **Step 4: Write the chat route**

```python
# backend/routes/chat.py
from flask import Blueprint, request, jsonify, g
from middleware.auth import require_auth
from services.supabase_client import supabase
import services.llm_service as llm_service

chat_bp = Blueprint("chat", __name__)


def _get_wardrobe_summary(user_id: str) -> str:
    result = (
        supabase.table("clothing_items")
        .select("name,category,color,occasion")
        .eq("user_id", user_id)
        .execute()
    )
    if not result.data:
        return "No items in wardrobe yet."
    lines = [f"- {i['color']} {i['name']} ({i['category']}, {i['occasion']})" for i in result.data]
    return "\n".join(lines)


@chat_bp.post("/chat")
@require_auth
def chat():
    data = request.get_json()
    message = data.get("message", "").strip()
    if not message:
        return jsonify({"error": "message is required"}), 400

    history_result = (
        supabase.table("chat_history")
        .select("role,message")
        .eq("user_id", g.user_id)
        .order("created_at", desc=True)
        .limit(10)
        .execute()
    )
    history = list(reversed(history_result.data))
    wardrobe_summary = _get_wardrobe_summary(g.user_id)

    try:
        reply = llm_service.get_fashion_advice(message, history, wardrobe_summary)
    except Exception as e:
        return jsonify({"error": f"AI advisor unavailable: {str(e)}"}), 503

    supabase.table("chat_history").insert([
        {"user_id": g.user_id, "role": "user", "message": message},
        {"user_id": g.user_id, "role": "assistant", "message": reply},
    ]).execute()

    return jsonify({"reply": reply})


@chat_bp.get("/chat/history")
@require_auth
def chat_history():
    result = (
        supabase.table("chat_history")
        .select("id,role,message,created_at")
        .eq("user_id", g.user_id)
        .order("created_at")
        .limit(20)
        .execute()
    )
    return jsonify(result.data)
```

- [ ] **Step 5: Run tests**

```bash
pytest tests/test_chat.py -v
```

Expected: 3 tests `PASSED`

- [ ] **Step 6: Commit**

```bash
git add backend/
git commit -m "feat: Mistral fashion chat endpoint with history"
```

---

## Task 7: Stable Diffusion Service

**Files:**
- Create: `backend/services/sd_service.py`

- [ ] **Step 1: Write the SD service**

```python
# backend/services/sd_service.py
import requests
from config import HF_API_TOKEN

HF_URL = "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0"
HEADERS = {"Authorization": f"Bearer {HF_API_TOKEN}"}


def generate_outfit_image(occasion: str, items: list[dict]) -> bytes:
    """
    items: list of dicts with keys: name, color, category
    Returns PNG image as bytes.
    """
    item_descriptions = ", ".join(
        f"{item.get('color', '')} {item.get('name', item.get('category', ''))}"
        for item in items
    )
    prompt = (
        f"fashion photography, {occasion} outfit, {item_descriptions}, "
        "professional product photo, clean white background, high quality, detailed clothing"
    )
    negative_prompt = "low quality, blurry, distorted, watermark, text, logo, person, face"

    response = requests.post(
        HF_URL,
        headers=HEADERS,
        json={
            "inputs": prompt,
            "parameters": {
                "negative_prompt": negative_prompt,
                "num_inference_steps": 30,
                "guidance_scale": 7.5,
            },
        },
        timeout=120,
    )
    response.raise_for_status()
    return response.content
```

- [ ] **Step 2: Commit**

```bash
git add backend/services/sd_service.py
git commit -m "feat: Stable Diffusion outfit image generation service"
```

---

## Task 8: Sustainability Endpoint

**Files:**
- Create: `backend/routes/sustainability.py`
- Create: `backend/tests/test_sustainability.py`

- [ ] **Step 1: Write the failing test**

```python
# backend/tests/test_sustainability.py
import pytest
from datetime import datetime, timezone, timedelta


def test_sustainability_requires_auth(client):
    response = client.get("/sustainability")
    assert response.status_code == 401


def test_sustainability_score_calculation(client, auth_headers, mocker):
    now = datetime.now(timezone.utc)
    recent = (now - timedelta(days=5)).isoformat()
    old = (now - timedelta(days=45)).isoformat()
    fake_items = [
        {"id": "1", "last_worn_at": recent},
        {"id": "2", "last_worn_at": recent},
        {"id": "3", "last_worn_at": old},
        {"id": "4", "last_worn_at": None},
    ]
    mocker.patch("routes.sustainability.supabase.table", return_value=type("T", (), {
        "select": lambda self, *a: self,
        "eq": lambda self, *a: self,
        "execute": lambda self: type("R", (), {"data": fake_items})(),
    })())
    response = client.get("/sustainability", headers={"Authorization": "Bearer fake-test-token"})
    # Patching require_auth side effect happens via conftest fixture binding to mocker
    # Score = 2 worn in 30 days / 4 total * 100 = 50
    assert response.status_code == 200
    body = response.get_json()
    assert "score" in body
    assert "total_items" in body
    assert body["total_items"] == 4
```

- [ ] **Step 2: Write the sustainability route**

```python
# backend/routes/sustainability.py
from flask import Blueprint, jsonify, g
from datetime import datetime, timezone, timedelta
from middleware.auth import require_auth
from services.supabase_client import supabase

sustainability_bp = Blueprint("sustainability", __name__)


@sustainability_bp.get("/sustainability")
@require_auth
def sustainability():
    result = (
        supabase.table("clothing_items")
        .select("id,name,last_worn_at,wear_count")
        .eq("user_id", g.user_id)
        .execute()
    )
    items = result.data
    total = len(items)
    if total == 0:
        return jsonify({"score": 0, "total_items": 0, "worn_last_30_days": 0, "unworn_30_plus": []})

    cutoff_30 = datetime.now(timezone.utc) - timedelta(days=30)
    worn_recently = 0
    unworn_30_plus = []

    for item in items:
        last_worn = item.get("last_worn_at")
        if last_worn:
            last_worn_dt = datetime.fromisoformat(last_worn.replace("Z", "+00:00"))
            if last_worn_dt >= cutoff_30:
                worn_recently += 1
            else:
                unworn_30_plus.append(item)
        else:
            unworn_30_plus.append(item)

    score = round((worn_recently / total) * 100)

    return jsonify({
        "score": score,
        "total_items": total,
        "worn_last_30_days": worn_recently,
        "unworn_30_plus": unworn_30_plus,
    })
```

- [ ] **Step 3: Run all tests**

```bash
pytest tests/ -v
```

Expected: all tests `PASSED`

- [ ] **Step 4: Commit**

```bash
git add backend/
git commit -m "feat: sustainability dashboard endpoint with scoring"
```

---

## Task 9: Deploy Backend to Render.com

**Files:**
- Create: `backend/render.yaml`

- [ ] **Step 1: Write render.yaml**

```yaml
# backend/render.yaml
services:
  - type: web
    name: smart-wardrobe-api
    env: python
    rootDir: backend
    buildCommand: pip install -r requirements.txt
    startCommand: gunicorn app:app
    envVars:
      - key: SUPABASE_URL
        sync: false
      - key: SUPABASE_SERVICE_KEY
        sync: false
      - key: HF_API_TOKEN
        sync: false
```

- [ ] **Step 2: Push to GitHub**

```bash
git add backend/render.yaml
git commit -m "chore: add Render deployment config"
git remote add origin https://github.com/YOUR_USERNAME/smart-wardrobe-ai.git
git push -u origin main
```

- [ ] **Step 3: Deploy on Render**

1. Go to https://render.com → New → Web Service
2. Connect your GitHub repo
3. Root Directory: `backend`
4. Build Command: `pip install -r requirements.txt`
5. Start Command: `gunicorn app:app`
6. Add environment variables (SUPABASE_URL, SUPABASE_SERVICE_KEY, HF_API_TOKEN)
7. Click Deploy

- [ ] **Step 4: Verify deployment**

Once deployed, copy the URL (e.g. `https://smart-wardrobe-api.onrender.com`) and test:

```bash
curl https://smart-wardrobe-api.onrender.com/wardrobe
```

Expected: `{"error": "Missing or invalid Authorization header"}` with status 401 — that means it's live.

> **Note:** Render free tier spins down after 15 min inactivity. First request after sleep takes ~30 sec. This is fine for a thesis demo.

---

## Task 10: Expo Mobile App Scaffold

**Files:**
- Create: `mobile/package.json` (via Expo CLI)
- Create: `mobile/app.json`
- Create: `mobile/.env`
- Create: `mobile/types/index.ts`
- Create: `mobile/services/supabase.ts`
- Create: `mobile/services/api.ts`

- [ ] **Step 1: Initialize Expo project**

```bash
npx create-expo-app mobile --template blank-typescript
cd mobile
```

- [ ] **Step 2: Install dependencies**

```bash
npx expo install expo-router expo-image-picker @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill
```

- [ ] **Step 3: Update app.json for expo-router**

```json
{
  "expo": {
    "name": "StyleAI",
    "slug": "style-ai",
    "version": "1.0.0",
    "scheme": "style-ai",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#6366f1"
    },
    "web": {
      "bundler": "metro"
    },
    "plugins": ["expo-router"]
  }
}
```

- [ ] **Step 4: Update package.json main entry**

Open `mobile/package.json` and add/change the `"main"` field:

```json
{
  "main": "expo-router/entry"
}
```

- [ ] **Step 5: Create .env file**

```bash
# mobile/.env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_BACKEND_URL=https://smart-wardrobe-api.onrender.com
```

Get `EXPO_PUBLIC_SUPABASE_ANON_KEY` from Supabase → Settings → API → `anon` public key.

- [ ] **Step 6: Write shared TypeScript types**

```typescript
// mobile/types/index.ts
export interface ClothingItem {
  id: string;
  user_id: string;
  name: string;
  category: 'top' | 'bottom' | 'shoes' | 'accessory';
  color: string;
  occasion: 'casual' | 'formal' | 'sport' | 'date';
  image_url: string | null;
  wear_count: number;
  last_worn_at: string | null;
  created_at: string;
}

export interface Outfit {
  top?: ClothingItem;
  bottom?: ClothingItem;
  shoes?: ClothingItem;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  message: string;
  created_at: string;
}

export interface SustainabilityData {
  score: number;
  total_items: number;
  worn_last_30_days: number;
  unworn_30_plus: ClothingItem[];
}
```

- [ ] **Step 7: Write the Supabase client**

```typescript
// mobile/services/supabase.ts
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

- [ ] **Step 8: Write the API service**

```typescript
// mobile/services/api.ts
import { supabase } from './supabase';

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

async function apiCall<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error ?? `HTTP ${response.status}`);
  }
  return response.json();
}

export const wardrobeApi = {
  getAll: () => apiCall<any[]>('/wardrobe'),
  addItem: (data: object) => apiCall<any>('/wardrobe', { method: 'POST', body: JSON.stringify(data) }),
  markWorn: (id: string) => apiCall<any>(`/wardrobe/${id}/wear`, { method: 'PATCH' }),
  deleteItem: (id: string) => apiCall<any>(`/wardrobe/${id}`, { method: 'DELETE' }),
  uploadImage: async (uri: string): Promise<string> => {
    const { data: { session } } = await supabase.auth.getSession();
    const formData = new FormData();
    formData.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' } as any);
    const response = await fetch(`${BASE_URL}/wardrobe/upload-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session!.access_token}` },
      body: formData,
    });
    const json = await response.json();
    return json.url;
  },
};

export const recommendApi = {
  recommend: (occasion: string) =>
    apiCall<any>('/recommend', { method: 'POST', body: JSON.stringify({ occasion }) }),
  generateOutfit: (occasion: string, items: any[]) =>
    apiCall<{ image_url: string }>('/generate-outfit', {
      method: 'POST',
      body: JSON.stringify({ occasion, items }),
    }),
};

export const chatApi = {
  sendMessage: (message: string) =>
    apiCall<{ reply: string }>('/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  getHistory: () => apiCall<any[]>('/chat/history'),
};

export const sustainabilityApi = {
  getData: () => apiCall<any>('/sustainability'),
};
```

- [ ] **Step 9: Commit**

```bash
git add mobile/
git commit -m "feat: Expo app scaffold with Supabase client and API service"
```

---

## Task 11: Navigation & Auth Screen

**Files:**
- Create: `mobile/app/_layout.tsx`
- Create: `mobile/app/(auth)/index.tsx`
- Create: `mobile/app/(tabs)/_layout.tsx`

- [ ] **Step 1: Write the root layout (auth guard)**

```typescript
// mobile/app/_layout.tsx
import { useEffect, useState } from 'react';
import { Stack, router } from 'expo-router';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) router.replace('/(auth)');
      else router.replace('/(tabs)/wardrobe');
    });
    return () => subscription.unsubscribe();
  }, []);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
```

- [ ] **Step 2: Write the Auth screen**

```typescript
// mobile/app/(auth)/index.tsx
import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { supabase } from '../../services/supabase';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);

  async function handleAuth() {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        Alert.alert('Success', 'Account created! You can now log in.');
        setIsLogin(true);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.logo}>
        <Text style={styles.logoIcon}>👗</Text>
        <Text style={styles.logoText}>StyleAI</Text>
        <Text style={styles.logoSub}>Your AI Fashion Assistant</Text>
      </View>

      <TextInput style={styles.input} placeholder="Email" value={email}
        onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Password" value={password}
        onChangeText={setPassword} secureTextEntry />

      <TouchableOpacity style={styles.primaryBtn} onPress={handleAuth} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>{isLogin ? 'Log In' : 'Create Account'}</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsLogin(!isLogin)}>
        <Text style={styles.switchText}>
          {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
        </Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 24, justifyContent: 'center' },
  logo: { alignItems: 'center', marginBottom: 40 },
  logoIcon: { fontSize: 56 },
  logoText: { fontSize: 32, fontWeight: '800', color: '#6366f1', marginTop: 8 },
  logoSub: { fontSize: 14, color: '#9ca3af', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 14, marginBottom: 12, fontSize: 16 },
  primaryBtn: { backgroundColor: '#6366f1', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 12 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  switchText: { textAlign: 'center', color: '#6366f1', fontSize: 14 },
});
```

- [ ] **Step 3: Write the tab navigator**

```typescript
// mobile/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: '#6366f1',
      tabBarInactiveTintColor: '#9ca3af',
      headerShown: false,
      tabBarStyle: { paddingBottom: 4 },
    }}>
      <Tabs.Screen name="wardrobe" options={{ title: 'Wardrobe', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🏠</Text> }} />
      <Tabs.Screen name="recommend" options={{ title: 'Outfit', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>✨</Text> }} />
      <Tabs.Screen name="chat" options={{ title: 'Chat', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>💬</Text> }} />
      <Tabs.Screen name="sustainability" options={{ title: 'Eco', tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🌱</Text> }} />
    </Tabs>
  );
}
```

Add the missing import to the tab layout:
```typescript
import { Text } from 'react-native';
```

- [ ] **Step 4: Run the app and test login**

```bash
cd mobile
npx expo start
```

Scan the QR code with Expo Go on your phone. Verify the login screen appears and you can create an account.

- [ ] **Step 5: Commit**

```bash
git add mobile/
git commit -m "feat: navigation scaffold and auth screen"
```

---

## Task 12: Wardrobe Home Screen

**Files:**
- Create: `mobile/components/ClothingCard.tsx`
- Create: `mobile/app/(tabs)/wardrobe/index.tsx`

- [ ] **Step 1: Write ClothingCard component**

```typescript
// mobile/components/ClothingCard.tsx
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { ClothingItem } from '../types';

interface Props {
  item: ClothingItem;
  onPress: () => void;
}

const CATEGORY_EMOJI: Record<string, string> = {
  top: '👕', bottom: '👖', shoes: '👟', accessory: '💍',
};

export default function ClothingCard({ item, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.emoji}>{CATEGORY_EMOJI[item.category] ?? '👔'}</Text>
        </View>
      )}
      <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
      <Text style={styles.sub}>{item.color} · {item.occasion}</Text>
      <Text style={styles.wears}>Worn {item.wear_count}×</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, margin: 6, backgroundColor: '#f9fafb', borderRadius: 12, overflow: 'hidden' },
  image: { width: '100%', height: 120 },
  placeholder: { width: '100%', height: 120, backgroundColor: '#ede9fe', alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 40 },
  name: { fontWeight: '600', fontSize: 13, paddingHorizontal: 8, paddingTop: 6 },
  sub: { fontSize: 11, color: '#9ca3af', paddingHorizontal: 8 },
  wears: { fontSize: 10, color: '#a78bfa', paddingHorizontal: 8, paddingBottom: 8 },
});
```

- [ ] **Step 2: Write the Wardrobe Home screen**

```typescript
// mobile/app/(tabs)/wardrobe/index.tsx
import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, Alert, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { wardrobeApi } from '../../../services/api';
import { ClothingItem } from '../../../types';
import ClothingCard from '../../../components/ClothingCard';

const CATEGORIES = ['All', 'top', 'bottom', 'shoes', 'accessory'];

export default function WardrobeHome() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await wardrobeApi.getAll();
      setItems(data);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === 'All' ? items : items.filter(i => i.category === filter);

  async function handleMarkWorn(item: ClothingItem) {
    try {
      await wardrobeApi.markWorn(item.id);
      setItems(prev => prev.map(i => i.id === item.id
        ? { ...i, wear_count: i.wear_count + 1, last_worn_at: new Date().toISOString() }
        : i));
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#6366f1" /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Wardrobe</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/(tabs)/wardrobe/add-item')}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList horizontal showsHorizontalScrollIndicator={false}
        data={CATEGORIES} keyExtractor={i => i}
        style={styles.filterList} contentContainerStyle={{ paddingHorizontal: 16 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={[styles.pill, filter === item && styles.pillActive]} onPress={() => setFilter(item)}>
            <Text style={[styles.pillText, filter === item && styles.pillTextActive]}>
              {item === 'All' ? 'All' : item.charAt(0).toUpperCase() + item.slice(1) + 's'}
            </Text>
          </TouchableOpacity>
        )}
      />

      {filtered.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>👗</Text>
          <Text style={styles.emptyText}>No items yet. Tap + Add to start!</Text>
        </View>
      ) : (
        <FlatList data={filtered} keyExtractor={i => i.id} numColumns={2}
          contentContainerStyle={styles.grid}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          renderItem={({ item }) => (
            <ClothingCard item={item} onPress={() => handleMarkWorn(item)} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 60 },
  title: { fontSize: 26, fontWeight: '800', color: '#1f2937' },
  addBtn: { backgroundColor: '#6366f1', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  addBtnText: { color: '#fff', fontWeight: '700' },
  filterList: { maxHeight: 44, marginBottom: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: '#f3f4f6', borderRadius: 20, marginRight: 8 },
  pillActive: { backgroundColor: '#6366f1' },
  pillText: { fontSize: 13, color: '#6b7280' },
  pillTextActive: { color: '#fff', fontWeight: '600' },
  grid: { paddingHorizontal: 10, paddingBottom: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { color: '#9ca3af', fontSize: 16 },
});
```

- [ ] **Step 3: Commit**

```bash
git add mobile/
git commit -m "feat: wardrobe home screen with filter and mark-worn"
```

---

## Task 13: Add Item Screen

**Files:**
- Create: `mobile/components/LoadingOverlay.tsx`
- Create: `mobile/app/(tabs)/wardrobe/add-item.tsx`

- [ ] **Step 1: Write LoadingOverlay component**

```typescript
// mobile/components/LoadingOverlay.tsx
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';

export default function LoadingOverlay({ message = 'Loading...' }: { message?: string }) {
  return (
    <View style={styles.overlay}>
      <View style={styles.box}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', zIndex: 99 },
  box: { backgroundColor: '#fff', borderRadius: 16, padding: 24, alignItems: 'center', gap: 12 },
  text: { color: '#6b7280', fontSize: 14 },
});
```

- [ ] **Step 2: Write the Add Item screen**

```typescript
// mobile/app/(tabs)/wardrobe/add-item.tsx
import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Image, Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { wardrobeApi } from '../../../services/api';
import LoadingOverlay from '../../../components/LoadingOverlay';

const CATEGORIES = ['top', 'bottom', 'shoes', 'accessory'] as const;
const OCCASIONS = ['casual', 'formal', 'sport', 'date'] as const;

export default function AddItemScreen() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('top');
  const [color, setColor] = useState('');
  const [occasion, setOccasion] = useState<string>('casual');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Allow access to your photos.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Error', 'Please enter a name for this item.'); return; }
    if (!color.trim()) { Alert.alert('Error', 'Please enter a color.'); return; }
    setLoading(true);
    try {
      let image_url: string | null = null;
      if (imageUri) image_url = await wardrobeApi.uploadImage(imageUri);
      await wardrobeApi.addItem({ name: name.trim(), category, color: color.trim(), occasion, image_url });
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {loading && <LoadingOverlay message="Saving item..." />}

      <Text style={styles.title}>Add Clothing Item</Text>

      <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
        {imageUri ? <Image source={{ uri: imageUri }} style={styles.image} /> : (
          <View style={styles.imagePlaceholder}>
            <Text style={{ fontSize: 32 }}>📷</Text>
            <Text style={styles.imageHint}>Tap to upload photo</Text>
          </View>
        )}
      </TouchableOpacity>

      <Text style={styles.label}>Item Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Blue Linen Shirt" />

      <Text style={styles.label}>Color</Text>
      <TextInput style={styles.input} value={color} onChangeText={setColor} placeholder="e.g. Navy Blue" />

      <Text style={styles.label}>Category</Text>
      <View style={styles.pills}>
        {CATEGORIES.map(c => (
          <TouchableOpacity key={c} style={[styles.pill, category === c && styles.pillActive]} onPress={() => setCategory(c)}>
            <Text style={[styles.pillText, category === c && styles.pillTextActive]}>{c.charAt(0).toUpperCase() + c.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Occasion</Text>
      <View style={styles.pills}>
        {OCCASIONS.map(o => (
          <TouchableOpacity key={o} style={[styles.pill, occasion === o && styles.pillActive]} onPress={() => setOccasion(o)}>
            <Text style={[styles.pillText, occasion === o && styles.pillTextActive]}>{o.charAt(0).toUpperCase() + o.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Save to Wardrobe</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '800', color: '#1f2937', marginBottom: 20 },
  imagePicker: { borderRadius: 16, overflow: 'hidden', marginBottom: 20, borderWidth: 2, borderColor: '#e5e7eb', borderStyle: 'dashed' },
  image: { width: '100%', height: 200 },
  imagePlaceholder: { height: 180, alignItems: 'center', justifyContent: 'center', gap: 8 },
  imageHint: { color: '#9ca3af', fontSize: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 12, fontSize: 15 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#f3f4f6', borderRadius: 20 },
  pillActive: { backgroundColor: '#6366f1' },
  pillText: { fontSize: 13, color: '#6b7280' },
  pillTextActive: { color: '#fff', fontWeight: '600' },
  saveBtn: { backgroundColor: '#6366f1', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 28 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
```

- [ ] **Step 3: Test on device — add 3 clothing items with photos**

Items to add for testing the full demo:
- Blue Shirt (top, casual)
- Black Trousers (bottom, formal)
- White Sneakers (shoes, casual)

- [ ] **Step 4: Commit**

```bash
git add mobile/
git commit -m "feat: add item screen with image picker and upload"
```

---

## Task 14: Outfit Recommender & Visual Screens

**Files:**
- Create: `mobile/app/(tabs)/recommend/index.tsx`
- Create: `mobile/app/(tabs)/recommend/visual.tsx`

- [ ] **Step 1: Write the Outfit Recommender screen**

```typescript
// mobile/app/(tabs)/recommend/index.tsx
import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, Image } from 'react-native';
import { router } from 'expo-router';
import { recommendApi } from '../../../services/api';
import { Outfit } from '../../../types';

const OCCASIONS = ['casual', 'formal', 'sport', 'date'] as const;
const OCCASION_LABELS: Record<string, string> = { casual: 'Casual', formal: 'Formal', sport: 'Sport', date: 'Date Night' };
const OCCASION_ICONS: Record<string, string> = { casual: '😎', formal: '💼', sport: '🏋️', date: '💕' };

export default function OutfitRecommender() {
  const [occasion, setOccasion] = useState<string>('casual');
  const [loading, setLoading] = useState(false);
  const [outfit, setOutfit] = useState<Outfit | null>(null);

  async function handleRecommend() {
    setLoading(true);
    setOutfit(null);
    try {
      const result = await recommendApi.recommend(occasion);
      setOutfit(result);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>✨ Outfit Recommender</Text>
      <Text style={styles.subtitle}>What's the occasion?</Text>

      <View style={styles.occasions}>
        {OCCASIONS.map(o => (
          <TouchableOpacity key={o} style={[styles.occasionCard, occasion === o && styles.occasionCardActive]} onPress={() => setOccasion(o)}>
            <Text style={styles.occasionIcon}>{OCCASION_ICONS[o]}</Text>
            <Text style={[styles.occasionLabel, occasion === o && styles.occasionLabelActive]}>{OCCASION_LABELS[o]}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.generateBtn} onPress={handleRecommend} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.generateBtnText}>Generate Outfit ✨</Text>}
      </TouchableOpacity>

      {outfit && Object.keys(outfit).length > 0 && (
        <View style={styles.outfitCard}>
          <Text style={styles.outfitTitle}>AI Suggestion — {OCCASION_LABELS[occasion]}</Text>
          <View style={styles.outfitItems}>
            {(['top', 'bottom', 'shoes'] as const).map(key => outfit[key] && (
              <View key={key} style={styles.outfitItem}>
                {outfit[key]!.image_url
                  ? <Image source={{ uri: outfit[key]!.image_url! }} style={styles.outfitImage} />
                  : <View style={styles.outfitImagePlaceholder}><Text style={{ fontSize: 28 }}>{key === 'top' ? '👕' : key === 'bottom' ? '👖' : '👟'}</Text></View>}
                <Text style={styles.outfitItemName} numberOfLines={1}>{outfit[key]!.name}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.visualizeBtn}
            onPress={() => router.push({ pathname: '/(tabs)/recommend/visual', params: { outfit: JSON.stringify(outfit), occasion } })}>
            <Text style={styles.visualizeBtnText}>🎨 Visualize with AI</Text>
          </TouchableOpacity>
        </View>
      )}

      {outfit && Object.keys(outfit).length === 0 && (
        <View style={styles.emptyOutfit}>
          <Text style={styles.emptyText}>No matching items found. Add more clothes to your wardrobe!</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '800', color: '#1f2937', marginBottom: 4 },
  subtitle: { fontSize: 15, color: '#6b7280', marginBottom: 20 },
  occasions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  occasionCard: { flex: 1, minWidth: '45%', padding: 16, backgroundColor: '#f9fafb', borderRadius: 14, alignItems: 'center', borderWidth: 2, borderColor: '#f3f4f6' },
  occasionCardActive: { borderColor: '#6366f1', backgroundColor: '#eef2ff' },
  occasionIcon: { fontSize: 28, marginBottom: 4 },
  occasionLabel: { fontSize: 14, color: '#6b7280', fontWeight: '600' },
  occasionLabelActive: { color: '#6366f1' },
  generateBtn: { backgroundColor: '#6366f1', borderRadius: 14, padding: 16, alignItems: 'center', marginBottom: 24 },
  generateBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  outfitCard: { backgroundColor: '#f5f3ff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e0e7ff' },
  outfitTitle: { fontSize: 15, fontWeight: '700', color: '#4f46e5', marginBottom: 12 },
  outfitItems: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  outfitItem: { flex: 1, alignItems: 'center' },
  outfitImage: { width: '100%', height: 80, borderRadius: 10 },
  outfitImagePlaceholder: { width: '100%', height: 80, backgroundColor: '#ede9fe', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  outfitItemName: { fontSize: 11, color: '#6b7280', marginTop: 4, textAlign: 'center' },
  visualizeBtn: { backgroundColor: '#6366f1', borderRadius: 10, padding: 12, alignItems: 'center' },
  visualizeBtnText: { color: '#fff', fontWeight: '700' },
  emptyOutfit: { padding: 20, alignItems: 'center' },
  emptyText: { color: '#9ca3af', textAlign: 'center', fontSize: 15 },
});
```

- [ ] **Step 2: Write the Outfit Visual screen**

```typescript
// mobile/app/(tabs)/recommend/visual.tsx
import { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Share, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { recommendApi } from '../../../services/api';
import LoadingOverlay from '../../../components/LoadingOverlay';

export default function OutfitVisual() {
  const { outfit: outfitJson, occasion } = useLocalSearchParams<{ outfit: string; occasion: string }>();
  const outfit = JSON.parse(outfitJson ?? '{}');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const items = ['top', 'bottom', 'shoes'].map(k => outfit[k]).filter(Boolean);
    recommendApi.generateOutfit(occasion ?? 'casual', items)
      .then(res => setImageUrl(res.image_url))
      .catch(e => { Alert.alert('Error', e.message); router.back(); })
      .finally(() => setLoading(false));
  }, []);

  const outfitDescription = ['top', 'bottom', 'shoes']
    .map(k => outfit[k]?.name).filter(Boolean).join(' + ');

  async function handleShare() {
    await Share.share({ message: `Check out my AI-generated outfit: ${outfitDescription}` });
  }

  return (
    <View style={styles.container}>
      {loading && <LoadingOverlay message="Generating outfit visual... (up to 30 sec)" />}
      <Text style={styles.title}>🎨 AI Generated Outfit</Text>
      {imageUrl && <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="contain" />}
      <Text style={styles.description}>{outfitDescription}</Text>
      <Text style={styles.occasion}>{(occasion ?? 'casual').charAt(0).toUpperCase() + (occasion ?? '').slice(1)} Look</Text>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.back()}>
          <Text style={styles.secondaryBtnText}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleShare}>
          <Text style={styles.primaryBtnText}>📤 Share</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20, paddingTop: 60 },
  title: { fontSize: 22, fontWeight: '800', color: '#1f2937', marginBottom: 16 },
  image: { width: '100%', height: 320, borderRadius: 16, backgroundColor: '#f5f3ff', marginBottom: 16 },
  description: { fontSize: 16, fontWeight: '600', color: '#374151', textAlign: 'center' },
  occasion: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginTop: 4, marginBottom: 24 },
  actions: { flexDirection: 'row', gap: 12 },
  primaryBtn: { flex: 1, backgroundColor: '#6366f1', borderRadius: 12, padding: 14, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: { flex: 1, backgroundColor: '#f3f4f6', borderRadius: 12, padding: 14, alignItems: 'center' },
  secondaryBtnText: { color: '#374151', fontWeight: '700', fontSize: 15 },
});
```

- [ ] **Step 3: Commit**

```bash
git add mobile/
git commit -m "feat: outfit recommender and AI visual generation screens"
```

---

## Task 15: Fashion Chat Screen

**Files:**
- Create: `mobile/components/ChatBubble.tsx`
- Create: `mobile/app/(tabs)/chat.tsx`

- [ ] **Step 1: Write ChatBubble component**

```typescript
// mobile/components/ChatBubble.tsx
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  role: 'user' | 'assistant';
  message: string;
}

export default function ChatBubble({ role, message }: Props) {
  const isUser = role === 'user';
  return (
    <View style={[styles.row, isUser && styles.rowUser]}>
      {!isUser && <Text style={styles.avatar}>👗</Text>}
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
        <Text style={[styles.text, isUser && styles.textUser]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginVertical: 4, paddingHorizontal: 16, alignItems: 'flex-end' },
  rowUser: { flexDirection: 'row-reverse' },
  avatar: { fontSize: 22, marginHorizontal: 6 },
  bubble: { maxWidth: '75%', borderRadius: 18, padding: 12 },
  bubbleUser: { backgroundColor: '#6366f1', borderBottomRightRadius: 4 },
  bubbleAssistant: { backgroundColor: '#f3f4f6', borderBottomLeftRadius: 4 },
  text: { fontSize: 15, color: '#1f2937', lineHeight: 20 },
  textUser: { color: '#fff' },
});
```

- [ ] **Step 2: Write the Chat screen**

```typescript
// mobile/app/(tabs)/chat.tsx
import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { chatApi } from '../../services/api';
import { ChatMessage } from '../../types';
import ChatBubble from '../../components/ChatBubble';

export default function FashionChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    chatApi.getHistory().then(setMessages).catch(() => {});
  }, []);

  async function handleSend() {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', message: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setSending(true);
    try {
      const { reply } = await chatApi.sendMessage(text);
      const assistantMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'assistant', message: reply, created_at: new Date().toISOString() };
      setMessages(prev => [...prev, assistantMsg]);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e: any) {
      const errMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'assistant', message: 'Sorry, the advisor is unavailable right now. Please try again!', created_at: new Date().toISOString() };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.title}>💬 Fashion Advisor</Text>
        <Text style={styles.subtitle}>Powered by Mistral 7B</Text>
      </View>

      {messages.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>👗</Text>
          <Text style={styles.emptyText}>Ask me anything about fashion!</Text>
          <Text style={styles.suggestion}>Try: "What should I wear to a job interview?"</Text>
        </View>
      )}

      <FlatList ref={listRef} data={messages} keyExtractor={m => m.id} style={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd()}
        renderItem={({ item }) => <ChatBubble role={item.role} message={item.message} />}
      />

      <View style={styles.inputRow}>
        <TextInput style={styles.input} value={input} onChangeText={setInput}
          placeholder="Ask your fashion advisor..." multiline
          onSubmitEditing={handleSend} returnKeyType="send" />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSend} disabled={sending}>
          {sending ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.sendIcon}>➤</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  title: { fontSize: 22, fontWeight: '800', color: '#1f2937' },
  subtitle: { fontSize: 12, color: '#a78bfa', marginTop: 2 },
  list: { flex: 1, paddingVertical: 8 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { fontSize: 56, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#6b7280', textAlign: 'center', marginBottom: 8 },
  suggestion: { fontSize: 13, color: '#a78bfa', textAlign: 'center', fontStyle: 'italic' },
  inputRow: { flexDirection: 'row', padding: 12, gap: 10, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  input: { flex: 1, backgroundColor: '#f9fafb', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, backgroundColor: '#6366f1', borderRadius: 22, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  sendIcon: { color: '#fff', fontSize: 16 },
});
```

- [ ] **Step 3: Commit**

```bash
git add mobile/
git commit -m "feat: fashion chat screen with Mistral 7B"
```

---

## Task 16: Sustainability Screen

**Files:**
- Create: `mobile/app/(tabs)/sustainability.tsx`

- [ ] **Step 1: Write the Sustainability screen**

```typescript
// mobile/app/(tabs)/sustainability.tsx
import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { sustainabilityApi, wardrobeApi } from '../../services/api';
import { SustainabilityData, ClothingItem } from '../../types';

function ScoreRing({ score }: { score: number }) {
  const color = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';
  return (
    <View style={[styles.scoreRing, { borderColor: color }]}>
      <Text style={[styles.scoreNumber, { color }]}>{score}</Text>
      <Text style={styles.scoreLabel}>/ 100</Text>
    </View>
  );
}

export default function SustainabilityScreen() {
  const [data, setData] = useState<SustainabilityData | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    sustainabilityApi.getData()
      .then(setData)
      .catch(e => Alert.alert('Error', e.message))
      .finally(() => setLoading(false));
  }, []));

  async function handleMarkWorn(item: ClothingItem) {
    try {
      await wardrobeApi.markWorn(item.id);
      const fresh = await sustainabilityApi.getData();
      setData(fresh);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#10b981" /></View>;
  if (!data) return null;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      ListHeaderComponent={() => (
        <>
          <Text style={styles.title}>🌱 Sustainability</Text>

          <View style={styles.scoreCard}>
            <ScoreRing score={data.score} />
            <View style={styles.scoreInfo}>
              <Text style={styles.scoreTitle}>Wardrobe Score</Text>
              <Text style={styles.scoreDesc}>Based on how often you wear your clothes</Text>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{data.total_items}</Text>
              <Text style={styles.statLabel}>Total Items</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNum, { color: '#10b981' }]}>{data.worn_last_30_days}</Text>
              <Text style={styles.statLabel}>Worn (30 days)</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNum, { color: '#ef4444' }]}>{data.unworn_30_plus.length}</Text>
              <Text style={styles.statLabel}>Unworn 30d+</Text>
            </View>
          </View>

          {data.unworn_30_plus.length > 0 && (
            <Text style={styles.sectionTitle}>⚠️ Consider wearing or donating:</Text>
          )}
        </>
      )}
      data={data.unworn_30_plus}
      keyExtractor={i => i.id}
      renderItem={({ item }) => (
        <View style={styles.unwornItem}>
          <View style={styles.unwornInfo}>
            <Text style={styles.unwornName}>{item.name}</Text>
            <Text style={styles.unwornSub}>{item.color} · {item.occasion}</Text>
          </View>
          <TouchableOpacity style={styles.wearBtn} onPress={() => handleMarkWorn(item)}>
            <Text style={styles.wearBtnText}>Worn ✓</Text>
          </TouchableOpacity>
        </View>
      )}
      ListEmptyComponent={data.total_items > 0 ? (
        <View style={styles.allGoodBanner}>
          <Text style={{ fontSize: 32 }}>🎉</Text>
          <Text style={styles.allGoodText}>Great job! You've worn all your items recently.</Text>
        </View>
      ) : null}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: '#1f2937', marginBottom: 20 },
  scoreCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0fdf4', borderRadius: 16, padding: 16, marginBottom: 16, gap: 16 },
  scoreRing: { width: 80, height: 80, borderRadius: 40, borderWidth: 6, alignItems: 'center', justifyContent: 'center' },
  scoreNumber: { fontSize: 24, fontWeight: '800' },
  scoreLabel: { fontSize: 10, color: '#9ca3af' },
  scoreInfo: { flex: 1 },
  scoreTitle: { fontSize: 16, fontWeight: '700', color: '#1f2937' },
  scoreDesc: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: '#f9fafb', borderRadius: 12, padding: 14, alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '800', color: '#1f2937' },
  statLabel: { fontSize: 11, color: '#9ca3af', marginTop: 2, textAlign: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#92400e', marginBottom: 12 },
  unwornItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff7ed', borderRadius: 12, padding: 14, marginBottom: 8, borderLeftWidth: 3, borderLeftColor: '#f59e0b' },
  unwornInfo: { flex: 1 },
  unwornName: { fontSize: 15, fontWeight: '600', color: '#1f2937' },
  unwornSub: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  wearBtn: { backgroundColor: '#10b981', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  wearBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  allGoodBanner: { alignItems: 'center', padding: 32, gap: 12 },
  allGoodText: { fontSize: 15, color: '#6b7280', textAlign: 'center' },
});
```

- [ ] **Step 2: Commit**

```bash
git add mobile/
git commit -m "feat: sustainability dashboard with score and unworn items"
```

---

## Task 17: Final Polish & Demo Prep

- [ ] **Step 1: Run all backend tests one final time**

```bash
cd backend
pytest tests/ -v --tb=short
```

Expected: All tests `PASSED`.

- [ ] **Step 2: Test all API endpoints with Postman**

Import the following requests into Postman (free):

1. `GET  https://smart-wardrobe-api.onrender.com/wardrobe` — expect 401
2. Add Bearer token from Supabase (login in the app and copy the token from AsyncStorage or Supabase logs)
3. `GET  /wardrobe` with token — expect `[]` or list of items
4. `POST /wardrobe` with body `{"name":"Test Shirt","category":"top","color":"red","occasion":"casual"}` — expect 201
5. `POST /recommend` with `{"occasion":"casual"}` — expect outfit object
6. `POST /chat` with `{"message":"What should I wear today?"}` — expect `{reply: "..."}` (takes ~10 sec)
7. `GET  /sustainability` — expect score object

- [ ] **Step 3: Test on a real device with Expo Go**

Walk through the full user journey:
1. Register a new account
2. Add 4+ clothing items (at least 1 top, 1 bottom, 1 shoes)
3. Go to Outfit Recommender → select "Casual" → Generate Outfit
4. Tap "Visualize with AI" (wait 30 sec for SD)
5. Go to Chat → ask "What should I wear to a wedding?"
6. Go to Sustainability → verify score shows

- [ ] **Step 4: Add demo data for the thesis presentation**

In the app, add these items so evaluators see realistic data:
- White Ankara Top (top, casual)
- Navy Blue Shirt (top, formal)
- Black Chino Trousers (bottom, formal)
- Blue Denim Jeans (bottom, casual)
- Brown Oxford Shoes (shoes, formal)
- White Sneakers (shoes, casual)

- [ ] **Step 5: Take screenshots for the thesis**

Capture screenshots of:
1. Auth screen
2. Wardrobe Home with 6+ items
3. Outfit Recommender showing a result
4. AI-generated outfit image from Stable Diffusion
5. Fashion Chat with a 3-turn conversation
6. Sustainability screen with score

- [ ] **Step 6: Final commit**

```bash
git add .
git commit -m "chore: final polish and demo data for thesis submission"
git push origin main
```

---

## Self-Review Checklist

**Spec coverage:**
- ✅ Supabase Auth → Task 11 (Expo Supabase client + AuthScreen)
- ✅ Wardrobe CRUD → Tasks 4, 12, 13
- ✅ CLIP recommendations → Tasks 5, 14
- ✅ Mistral 7B chat → Tasks 6, 15
- ✅ Stable Diffusion visualization → Tasks 7, 14
- ✅ Sustainability tracking → Tasks 8, 16
- ✅ Deploy to Render.com → Task 9
- ✅ Error handling → all routes return structured errors + mobile catches them
- ✅ Testing → Tasks 3–8 include PyTest; Task 17 includes Postman + device testing
- ✅ 5-day timeline → Tasks 1–9 = Days 1–3, Tasks 10–16 = Days 4–5, Task 17 = Day 5 afternoon

**Type consistency verified:**
- `ClothingItem`, `Outfit`, `ChatMessage`, `SustainabilityData` defined once in `mobile/types/index.ts` and referenced throughout
- Flask routes use consistent key names: `user_id`, `item_ids`, `generated_image_url`, `last_worn_at`
- `recommendApi.recommend()` returns `Outfit` shape matching `{'top': item, 'bottom': item, 'shoes': item}`
- `chatApi.sendMessage()` returns `{reply: string}` matching Flask `{"reply": ...}`
- `sustainabilityApi.getData()` returns `SustainabilityData` matching Flask response keys
