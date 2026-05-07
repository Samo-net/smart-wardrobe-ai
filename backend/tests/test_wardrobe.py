import json


def test_get_wardrobe_requires_auth(client):
    response = client.get("/wardrobe")
    assert response.status_code == 401


def test_get_wardrobe_returns_list(client, auth_headers, mocker):
    mock_sb = mocker.MagicMock()
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.execute.return_value.data = []
    mocker.patch("routes.wardrobe.supabase", mock_sb)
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


def test_add_item_rejects_invalid_category(client, auth_headers):
    response = client.post(
        "/wardrobe",
        headers={**auth_headers, "Content-Type": "application/json"},
        data=json.dumps({"name": "Shirt", "category": "hat", "color": "blue", "occasion": "casual"}),
    )
    assert response.status_code == 400
    assert "category" in response.get_json()["error"]
