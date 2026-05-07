import json


def test_chat_requires_auth(client):
    response = client.post("/chat", json={"message": "hello"})
    assert response.status_code == 401


def test_chat_requires_message(client, auth_headers):
    response = client.post(
        "/chat",
        headers={**auth_headers, "Content-Type": "application/json"},
        data=json.dumps({}),
    )
    assert response.status_code == 400


def test_chat_returns_reply(client, auth_headers, mocker):
    mock_sb = mocker.MagicMock()
    # chat history query returns empty list
    mock_sb.table.return_value.select.return_value.eq.return_value.order.return_value.limit.return_value.execute.return_value.data = []
    mocker.patch("routes.chat.supabase", mock_sb)
    mocker.patch("routes.chat.llm_service.get_fashion_advice", return_value="Wear your blue shirt!")
    response = client.post(
        "/chat",
        headers={**auth_headers, "Content-Type": "application/json"},
        data=json.dumps({"message": "What should I wear today?"}),
    )
    assert response.status_code == 200
    assert response.get_json()["reply"] == "Wear your blue shirt!"
