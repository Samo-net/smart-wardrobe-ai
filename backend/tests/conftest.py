import pytest
from app import create_app


@pytest.fixture
def app():
    app = create_app()
    app.config["TESTING"] = True
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def auth_headers(mocker):
    """Patch require_auth so tests don't need a real Supabase token."""
    mock_sb = mocker.MagicMock()
    mock_sb.auth.get_user.return_value = type(
        "R", (), {"user": type("U", (), {"id": "test-user-uuid"})()}
    )()
    mocker.patch("middleware.auth.supabase", mock_sb)
    return {"Authorization": "Bearer fake-test-token"}
