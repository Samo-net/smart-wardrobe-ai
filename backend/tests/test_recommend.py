import json


def test_recommend_requires_auth(client):
    response = client.post("/recommend", json={"occasion": "casual"})
    assert response.status_code == 401


def test_recommend_returns_outfit(client, auth_headers, mocker):
    fake_items = [
        {"id": "1", "name": "Blue Shirt", "category": "top", "color": "blue", "occasion": "casual"},
        {"id": "2", "name": "Black Jeans", "category": "bottom", "color": "black", "occasion": "casual"},
        {"id": "3", "name": "White Sneakers", "category": "shoes", "color": "white", "occasion": "casual"},
    ]
    mock_sb = mocker.MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = fake_items
    mocker.patch("routes.recommend.supabase", mock_sb)
    mocker.patch(
        "routes.recommend.clip_service.recommend_outfit",
        return_value={"top": fake_items[0], "bottom": fake_items[1], "shoes": fake_items[2]},
    )
    response = client.post(
        "/recommend",
        headers={**auth_headers, "Content-Type": "application/json"},
        data=json.dumps({"occasion": "casual"}),
    )
    assert response.status_code == 200
    body = response.get_json()
    assert "top" in body
    assert "bottom" in body
    assert "shoes" in body


def test_recommend_accepts_custom_occasion(client, auth_headers, mocker):
    fake_items = [{"id": "1", "name": "Blue Shirt", "category": "top", "color": "blue", "occasion": "casual"}]
    mock_sb = mocker.MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.execute.return_value.data = fake_items
    mocker.patch("routes.recommend.supabase", mock_sb)
    mocker.patch(
        "routes.recommend.clip_service.recommend_outfit",
        return_value={"top": fake_items[0]},
    )
    response = client.post(
        "/recommend",
        headers={**auth_headers, "Content-Type": "application/json"},
        data=json.dumps({"occasion": "birthday party"}),
    )
    assert response.status_code == 200
