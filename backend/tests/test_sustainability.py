from datetime import datetime, timezone, timedelta


def test_sustainability_requires_auth(client):
    response = client.get("/sustainability")
    assert response.status_code == 401


def test_sustainability_empty_wardrobe(client, auth_headers, mocker):
    mock_sb = mocker.MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = []
    mocker.patch("routes.sustainability.supabase", mock_sb)
    response = client.get("/sustainability", headers=auth_headers)
    assert response.status_code == 200
    body = response.get_json()
    assert body["score"] == 0
    assert body["total_items"] == 0


def test_sustainability_score_calculation(client, auth_headers, mocker):
    now = datetime.now(timezone.utc)
    recent = (now - timedelta(days=5)).isoformat()
    old = (now - timedelta(days=45)).isoformat()
    fake_items = [
        {"id": "1", "name": "Blue Shirt", "last_worn_at": recent, "wear_count": 3},
        {"id": "2", "name": "Black Jeans", "last_worn_at": recent, "wear_count": 2},
        {"id": "3", "name": "Red Dress", "last_worn_at": old, "wear_count": 1},
        {"id": "4", "name": "White Sneakers", "last_worn_at": None, "wear_count": 0},
    ]
    mock_sb = mocker.MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = fake_items
    mocker.patch("routes.sustainability.supabase", mock_sb)
    response = client.get("/sustainability", headers=auth_headers)
    assert response.status_code == 200
    body = response.get_json()
    assert body["total_items"] == 4
    assert body["worn_last_30_days"] == 2
    assert body["score"] == 50
    assert len(body["unworn_30_plus"]) == 2
