from supabase import create_client, Client
from config import SUPABASE_URL, SUPABASE_SERVICE_KEY

try:
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
except Exception:
    # Credentials not yet set — will fail at runtime but allows tests to mock
    supabase = None  # type: ignore
