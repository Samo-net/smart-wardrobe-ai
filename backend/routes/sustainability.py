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
        .select("id,name,category,color,last_worn_at,wear_count")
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
