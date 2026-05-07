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
