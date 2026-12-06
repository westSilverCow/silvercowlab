from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "storage"
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = DATA_DIR / "stock_cache.db"

# Cache time-to-live (seconds)
LISTING_CACHE_TTL_SEC = 60 * 60 * 6  # 6 hours
OHLCV_CACHE_TTL_SEC = 60 * 60       # 1 hour
DEFAULT_HISTORY_YEARS = 10
