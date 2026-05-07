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
