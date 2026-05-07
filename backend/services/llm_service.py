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


def get_fashion_advice(user_message: str, chat_history: list, wardrobe_summary: str) -> str:
    history_text = ""
    for msg in chat_history[-6:]:
        role = "User" if msg["role"] == "user" else "StyleAI"
        history_text += f"{role}: {msg['message']}\n"

    context = f"{SYSTEM_PROMPT}\n\nUser's wardrobe:\n{wardrobe_summary}\n\n{history_text}User: {user_message}"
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
