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
    lines = [
        f"- {i['color']} {i['name']} ({i['category']}, {i['occasion']})"
        for i in result.data
    ]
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
