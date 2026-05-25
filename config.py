from pathlib import Path

# 定义基础工作路径
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent
DATABASE_DIR = PROJECT_DIR / "database"

# 数据库文件物理路径
DATABASE_PATH = DATABASE_DIR / "tiktok_datahub.sqlite3"

# 遗留脚本及遗留数据库存放路径
LEGACY_SCRAPER_PATH = BACKEND_DIR / "1.py"
LEGACY_DATABASE_PATH = BACKEND_DIR / "database" / "tiktok_datahub.sqlite3"