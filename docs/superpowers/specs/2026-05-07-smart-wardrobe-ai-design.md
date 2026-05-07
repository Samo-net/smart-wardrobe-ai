# Smart Wardrobe AI — Design Spec

**Project:** AN AI-POWERED SMART WARDROBE AND FASHION ASSISTANT USING GENERATIVE MODELS  
**Author:** Nwobodo Samuel Tochukwu (VUG/CSC/22/7277)  
**Institution:** Veritas University, Abuja — BSc Computer Science  
**Date:** 2026-05-07  
**Deadline:** 5 days from spec date  
**Constraint:** All tools must be free

---

## 1. Overview

A mobile AI-powered fashion assistant that helps users manage their wardrobe, get personalized outfit recommendations, visualize outfit combinations, and track clothing usage for sustainable fashion habits.

The system uses **pre-trained models via Hugging Face Inference API** — no custom model training required. This is a valid research contribution: integrating, adapting, and evaluating state-of-the-art generative models (CLIP, Stable Diffusion, Mistral 7B) in a real-world mobile application.

---

## 2. Free Tools Stack

| Layer | Tool | Why Free |
|---|---|---|
| Mobile app | Expo (React Native) | Open source, free Expo Go testing |
| Backend API | Flask on Render.com | Free tier, always online |
| Database + Auth | Supabase | Free tier: 500MB DB, 1GB storage, built-in auth |
| Outfit matching (CLIP) | Hugging Face Inference API | Free tier with rate limits |
| Fashion chat (LLM) | Mistral 7B via HF Inference API | Free tier |
| Image generation (SD) | Stable Diffusion via HF Inference API | Free tier |
| Model training (if needed) | Google Colab + Kaggle Notebooks | Free GPU |
| Version control | GitHub | Free |

---

## 3. System Architecture

### Three Layers

```
┌─────────────────────────────────────┐
│         📱 Mobile Layer              │
│   Expo (React Native)               │
│   7 screens · Bottom tab nav        │
└──────────────┬──────────────────────┘
               │ HTTPS REST
┌──────────────▼──────────────────────┐
│         ⚙️  Backend Layer            │
│   Flask API · Render.com            │
│   11 endpoints · JWT auth           │
└──────┬───────────────────┬──────────┘
       │                   │
┌──────▼──────┐    ┌───────▼──────────┐
│  🤖 HF API  │    │  🗄️  Supabase    │
│  CLIP       │    │  PostgreSQL DB   │
│  Mistral 7B │    │  Storage (imgs)  │
│  Stable Diff│    │  Auth            │
└─────────────┘    └──────────────────┘
```

### Data Flow (per request)
1. Expo app sends request to Flask API with JWT token
2. Flask validates token via Supabase Auth
3. Flask calls Hugging Face Inference API for AI features
4. Flask reads/writes to Supabase PostgreSQL
5. Response returned to Expo app

---

## 4. Database Schema (Supabase PostgreSQL)

### `users`
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key (Supabase Auth managed) |
| email | text | Unique |
| name | text | Display name |
| created_at | timestamptz | Auto |

### `clothing_items`
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | FK → users.id |
| name | text | e.g. "Blue Shirt" |
| category | text | top / bottom / shoes / accessory |
| color | text | e.g. "navy blue" |
| occasion | text | casual / formal / sport / date |
| image_url | text | Supabase Storage URL |
| wear_count | integer | Default 0 |
| last_worn_at | timestamptz | Nullable |
| created_at | timestamptz | Auto |

### `outfits`
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | FK → users.id |
| item_ids | uuid[] | Array of clothing_item IDs |
| occasion | text | Occasion this outfit is for |
| generated_image_url | text | Stable Diffusion output URL |
| created_at | timestamptz | Auto |

### `chat_history`
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | FK → users.id |
| role | text | "user" or "assistant" |
| message | text | Chat message content |
| created_at | timestamptz | Auto |

---

## 5. Backend API (Flask)

Base URL: `https://smart-wardrobe-api.onrender.com`

### Auth Endpoints
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create account (email + password) |
| POST | `/auth/login` | Login, returns JWT token |

### Wardrobe Endpoints
| Method | Endpoint | Description |
|---|---|---|
| GET | `/wardrobe` | Get all clothing items for user |
| POST | `/wardrobe` | Add new clothing item (with image upload) |
| PATCH | `/wardrobe/<id>/wear` | Increment wear_count, update last_worn_at |
| DELETE | `/wardrobe/<id>` | Remove item |

### AI Endpoints
| Method | Endpoint | Description |
|---|---|---|
| POST | `/recommend` | CLIP-powered outfit recommendation |
| POST | `/generate-outfit` | Stable Diffusion outfit visualization |
| POST | `/chat` | Mistral 7B fashion advisor chat |
| GET | `/chat/history` | Last 20 chat messages for user |
| GET | `/sustainability` | Wardrobe usage stats + unworn items |

### Auth
All endpoints except `/auth/*` require `Authorization: Bearer <jwt>` header.

---

## 6. AI Integrations

### 6.1 CLIP — Outfit Recommendation
- **Model:** `openai/clip-vit-base-patch32` via HF Inference API
- **Design note:** CLIP is used in text-to-text similarity mode (not image embeddings) because clothing images from user uploads vary too much in quality and background to produce reliable embeddings without preprocessing. Items are encoded as structured text descriptions (e.g. "navy blue casual top") and scored against an occasion prompt. This is a deliberate simplification appropriate for a BSc prototype and should be acknowledged as a limitation in the thesis.
- **How it works:**
  1. User selects an occasion (casual, formal, sport, date)
  2. Flask builds a text description per clothing item: `"{color} {occasion} {category}"` (e.g. "navy blue casual top")
  3. CLIP scores each item's text embedding against the occasion query text
  4. Top-scoring top + bottom + shoes combination returned as the outfit
- **Input:** occasion string + user's wardrobe item list
- **Output:** 3 clothing item IDs (top, bottom, shoes)

### 6.2 Mistral 7B — Fashion Advisor Chat
- **Model:** `mistralai/Mistral-7B-Instruct-v0.3` via HF Inference API
- **How it works:**
  1. User sends a message (e.g. "What should I wear to a job interview?")
  2. Flask builds a system prompt that includes the user's wardrobe inventory
  3. Mistral generates a contextual fashion recommendation
  4. Response saved to chat_history table
- **System prompt includes:** user's clothing items, occasions, Nigerian fashion context
- **Input:** user message + chat history (last 10 messages) + wardrobe summary
- **Output:** fashion advice text

### 6.3 Stable Diffusion — Outfit Visualization
- **Model:** `stabilityai/stable-diffusion-xl-base-1.0` via HF Inference API
- **How it works:**
  1. CLIP recommends an outfit (item names + colors)
  2. Flask builds a prompt: `"fashion photography, [occasion] outfit, [color] [item1] with [color] [item2] and [item3], professional product photo, clean white background, high quality"`
  3. SD generates a 512×512 image
  4. Image uploaded to Supabase Storage
  5. URL returned to app and saved in outfits table
- **Input:** outfit description string
- **Output:** image URL

---

## 7. Mobile Screens (Expo — React Native)

### Navigation Structure
```
Stack Navigator
├── AuthScreen          (no tab bar)
└── MainTabs (Bottom Tab Navigator)
    ├── WardrobeTab
    │   ├── WardrobeHomeScreen
    │   └── AddItemScreen   (stack push)
    ├── RecommendTab
    │   ├── OutfitRecommenderScreen
    │   └── OutfitVisualScreen  (stack push)
    ├── ChatTab
    │   └── FashionChatScreen
    └── SustainabilityTab
        └── SustainabilityScreen
```

### Screen Descriptions

**AuthScreen**
- Email + password fields
- Login and Register buttons
- Magic link option (Supabase)
- Navigates to WardrobeHome on success

**WardrobeHomeScreen**
- Grid of clothing items (user's wardrobe)
- Filter pills: All / Tops / Bottoms / Shoes / Accessories
- Floating "+" button → AddItemScreen
- Tap item → mark as worn (updates wear_count)

**AddItemScreen**
- Photo picker (camera or gallery via Expo ImagePicker)
- Fields: name, category (dropdown), color, occasion (dropdown)
- Save → uploads image to Supabase Storage, POST /wardrobe

**OutfitRecommenderScreen**
- Occasion selector (pill buttons: Casual / Formal / Date / Sport)
- "Generate Outfit" button → POST /recommend → displays 3 items
- "Visualize with AI" button → POST /generate-outfit → navigates to OutfitVisualScreen

**OutfitVisualScreen**
- Shows Stable Diffusion generated image
- Outfit item names listed below image
- Save and Share buttons

**FashionChatScreen**
- Scrollable chat bubble list
- Text input + send button
- Sends to POST /chat, appends response to list
- Loads chat history on mount (GET /chat/history)

**SustainabilityScreen**
- Wardrobe score (0–100) calculated as: `score = (items_worn_in_last_30_days / total_items) * 100`, capped at 100
- Stats grid: total items, items worn this week, unworn 30d+
- Alert list of items unworn for 30+ days with "Mark as Worn" or "Consider Donating" actions

---

## 8. Error Handling

- **HF API rate limit (429):** Flask returns a friendly message: "AI is busy, please try again in a moment." No crash.
- **Image upload failure:** Retry once, then show error toast in app.
- **No wardrobe items:** Recommender shows empty state with prompt to add items first.
- **Chat API failure:** Show "Advisor unavailable" message, keep chat history visible.
- **Auth token expired:** App auto-redirects to AuthScreen.

---

## 9. Testing Plan

| Type | Tool | What |
|---|---|---|
| API testing | Postman (free) | All 9 Flask endpoints |
| Unit tests | PyTest (free) | Flask route logic, AI prompt builders |
| Mobile testing | Expo Go (free) | All 7 screens on real device |
| AI output quality | Manual + FID score | SD image quality evaluation |
| User evaluation | Google Forms survey (free) | Usability testing with 5+ users |

---

## 10. Five-Day Build Plan

| Day | Focus | Deliverable |
|---|---|---|
| **Day 1** | Setup + Auth | Supabase project, Expo app scaffold, Flask on Render, working login/register |
| **Day 2** | Wardrobe Core | Add Item screen, image upload to Supabase Storage, Wardrobe Home grid |
| **Day 3** | AI Features | CLIP recommendations, Mistral chat, connect HF Inference API |
| **Day 4** | Stable Diffusion + Sustainability | Outfit visualization, sustainability dashboard + scoring logic |
| **Day 5** | Polish + Demo Prep | Error handling, UI polish, Postman tests, user survey, thesis screenshots |

---

## 11. Project Folder Structure

```
smart-wardrobe-ai/
├── mobile/                   # Expo React Native app
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── index.tsx     # AuthScreen
│   │   ├── (tabs)/
│   │   │   ├── wardrobe/
│   │   │   │   ├── index.tsx       # WardrobeHomeScreen
│   │   │   │   └── add-item.tsx    # AddItemScreen
│   │   │   ├── recommend/
│   │   │   │   ├── index.tsx       # OutfitRecommenderScreen
│   │   │   │   └── visual.tsx      # OutfitVisualScreen
│   │   │   ├── chat.tsx            # FashionChatScreen
│   │   │   └── sustainability.tsx  # SustainabilityScreen
│   │   └── _layout.tsx       # Root navigator
│   ├── components/           # Reusable UI components
│   ├── services/             # API call functions
│   │   ├── api.ts            # Flask backend calls
│   │   └── supabase.ts       # Supabase client
│   └── package.json
│
├── backend/                  # Flask API
│   ├── app.py                # Main Flask app
│   ├── routes/
│   │   ├── auth.py
│   │   ├── wardrobe.py
│   │   ├── recommend.py
│   │   ├── chat.py
│   │   └── sustainability.py
│   ├── services/
│   │   ├── clip_service.py   # HF CLIP calls
│   │   ├── llm_service.py    # HF Mistral calls
│   │   └── sd_service.py     # HF Stable Diffusion calls
│   ├── requirements.txt
│   └── render.yaml           # Render.com deployment config
│
└── docs/
    └── superpowers/
        └── specs/
            └── 2026-05-07-smart-wardrobe-ai-design.md
```

---

## 12. Environment Variables

### Backend (set in Render.com dashboard)
```
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
HF_API_TOKEN=
JWT_SECRET_KEY=
```

### Mobile (set in Expo .env)
```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_BACKEND_URL=
```

All free — Supabase and Hugging Face accounts are free to create.
