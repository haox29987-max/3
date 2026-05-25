import sqlite3
import shutil
from config import DATABASE_DIR, LEGACY_DATABASE_PATH, DATABASE_PATH

def get_connection() -> sqlite3.Connection:
    """获取高并发、支持外键与 WAL 模式的 SQLite 连接实例"""
    DATABASE_DIR.mkdir(parents=True, exist_ok=True)
    if LEGACY_DATABASE_PATH.exists() and not DATABASE_PATH.exists():
        shutil.move(str(LEGACY_DATABASE_PATH), str(DATABASE_PATH))
    conn = sqlite3.connect(DATABASE_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA synchronous = NORMAL")
    conn.execute("PRAGMA temp_store = MEMORY")
    return conn

def ensure_column(conn: sqlite3.Connection, table: str, column: str, definition: str) -> None:
    """动态检查字段，若缺失则追加扩展（支持在线平滑数据库升级）"""
    columns = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in columns:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")

def init_db() -> None:
    """初始化数据库架构，完成无损建表并执行生命周期等迁移初始化"""
    from services.video_service import backfill_video_lifecycle
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS accounts (
                id TEXT PRIMARY KEY,
                sec_uid TEXT DEFAULT '',
                username TEXT NOT NULL,
                nickname TEXT DEFAULT '',
                signature TEXT DEFAULT '',
                estimated_register_time TEXT DEFAULT '',
                followers INTEGER DEFAULT 0,
                following_count INTEGER DEFAULT 0,
                total_likes INTEGER DEFAULT 0,
                total_videos INTEGER DEFAULT 0,
                homepage_url TEXT DEFAULT '',
                avatar TEXT DEFAULT '',
                has_showcase INTEGER DEFAULT 0,
                risk_level TEXT DEFAULT 'LOW',
                ai_content_ratio REAL DEFAULT 0,
                real_content_ratio REAL DEFAULT 1,
                ad_video_ratio REAL DEFAULT 0,
                country TEXT DEFAULT '',
                last_updated TEXT NOT NULL,
                status TEXT DEFAULT 'ACTIVE',
                raw_json TEXT DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_accounts_username
                ON accounts(username);
            CREATE INDEX IF NOT EXISTS idx_accounts_sec_uid
                ON accounts(sec_uid);
            CREATE INDEX IF NOT EXISTS idx_accounts_country
                ON accounts(country);
            CREATE INDEX IF NOT EXISTS idx_accounts_updated
                ON accounts(updated_at);

            CREATE TABLE IF NOT EXISTS videos (
                id TEXT PRIMARY KEY,
                account_id TEXT NOT NULL,
                product_id TEXT DEFAULT '',
                title TEXT DEFAULT '',
                url TEXT DEFAULT '',
                cover_url TEXT DEFAULT '',
                duration INTEGER DEFAULT 0,
                publish_date TEXT DEFAULT '',
                play_count INTEGER DEFAULT 0,
                digg_count INTEGER DEFAULT 0,
                comment_count INTEGER DEFAULT 0,
                share_count INTEGER DEFAULT 0,
                collect_count INTEGER DEFAULT 0,
                is_ad INTEGER DEFAULT 0,
                quality_score REAL DEFAULT 0,
                video_major_category TEXT DEFAULT '',
                video_minor_category TEXT DEFAULT '',
                attached_product_ids TEXT DEFAULT '[]',
                product_categories_summary TEXT DEFAULT '',
                product_category_paths_summary TEXT DEFAULT '',
                product_details TEXT DEFAULT '[]',
                is_ai_generated INTEGER DEFAULT 0,
                tags TEXT DEFAULT '[]',
                status TEXT DEFAULT 'NORMAL',
                views_3d_growth REAL DEFAULT 0,
                views_7d_growth REAL DEFAULT 0,
                video_age_day INTEGER DEFAULT NULL,
                video_lifecycle_type TEXT DEFAULT '',
                country TEXT DEFAULT '',
                first_seen_at TEXT NOT NULL,
                last_seen_at TEXT NOT NULL,
                raw_json TEXT DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_videos_account
                ON videos(account_id);
            CREATE INDEX IF NOT EXISTS idx_videos_publish_date
                ON videos(publish_date);
            CREATE INDEX IF NOT EXISTS idx_videos_play_count
                ON videos(play_count);
            CREATE INDEX IF NOT EXISTS idx_videos_country
                ON videos(country);
            CREATE INDEX IF NOT EXISTS idx_videos_is_ad
                ON videos(is_ad);

            CREATE TABLE IF NOT EXISTS video_products (
                video_id TEXT NOT NULL,
                product_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY(video_id, product_id)
            );

            CREATE INDEX IF NOT EXISTS idx_video_products_product
                ON video_products(product_id);

            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT DEFAULT '',
                category1 TEXT DEFAULT '',
                category2 TEXT DEFAULT '',
                category3 TEXT DEFAULT '',
                price REAL DEFAULT 0,
                heat_level TEXT DEFAULT 'C',
                total_sales INTEGER DEFAULT 0,
                growth_rate_3d REAL DEFAULT 0,
                growth_rate_7d REAL DEFAULT 0,
                video_count INTEGER DEFAULT 0,
                account_coverage INTEGER DEFAULT 0,
                image_url TEXT DEFAULT '',
                seller_id TEXT DEFAULT '',
                sku_count TEXT DEFAULT '',
                product_url TEXT DEFAULT '',
                shop_name TEXT DEFAULT '',
                rating TEXT DEFAULT '',
                yesterday_sales TEXT DEFAULT '',
                info_status TEXT DEFAULT '',
                info_error TEXT DEFAULT '',
                country TEXT DEFAULT '',
                first_seen_at TEXT NOT NULL,
                last_seen_at TEXT NOT NULL,
                raw_json TEXT DEFAULT '{}',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_products_heat
                ON products(heat_level);
            CREATE INDEX IF NOT EXISTS idx_products_country
                ON products(country);
            CREATE INDEX IF NOT EXISTS idx_products_updated
                ON products(updated_at);

            CREATE TABLE IF NOT EXISTS account_snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                account_id TEXT NOT NULL,
                snapshot_date TEXT NOT NULL,
                followers INTEGER DEFAULT 0,
                following_count INTEGER DEFAULT 0,
                total_likes INTEGER DEFAULT 0,
                total_videos INTEGER DEFAULT 0,
                raw_json TEXT DEFAULT '{}',
                created_at TEXT NOT NULL,
                UNIQUE(account_id, snapshot_date)
            );

            CREATE INDEX IF NOT EXISTS idx_account_snapshots_date
                ON account_snapshots(snapshot_date);

            CREATE TABLE IF NOT EXISTS video_snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                video_id TEXT NOT NULL,
                snapshot_date TEXT NOT NULL,
                play_count INTEGER DEFAULT 0,
                digg_count INTEGER DEFAULT 0,
                comment_count INTEGER DEFAULT 0,
                share_count INTEGER DEFAULT 0,
                collect_count INTEGER DEFAULT 0,
                raw_json TEXT DEFAULT '{}',
                created_at TEXT NOT NULL,
                UNIQUE(video_id, snapshot_date)
            );

            CREATE INDEX IF NOT EXISTS idx_video_snapshots_date
                ON video_snapshots(snapshot_date);
            CREATE INDEX IF NOT EXISTS idx_video_snapshots_video
                ON video_snapshots(video_id);

            CREATE TABLE IF NOT EXISTS crawl_jobs (
                id TEXT PRIMARY KEY,
                status TEXT NOT NULL,
                handles TEXT NOT NULL,
                video_limit INTEGER DEFAULT 50,
                product_country TEXT DEFAULT 'AUTO',
                total_accounts INTEGER DEFAULT 0,
                succeeded INTEGER DEFAULT 0,
                failed INTEGER DEFAULT 0,
                error TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                started_at TEXT DEFAULT '',
                finished_at TEXT DEFAULT ''
            );
            """
        )
        ensure_column(conn, "videos", "video_age_day", "INTEGER DEFAULT NULL")
        ensure_column(conn, "videos", "video_lifecycle_type", "TEXT DEFAULT ''")
        ensure_column(conn, "products", "product_url", "TEXT DEFAULT ''")
        ensure_column(conn, "products", "shop_name", "TEXT DEFAULT ''")
        ensure_column(conn, "products", "rating", "TEXT DEFAULT ''")
        ensure_column(conn, "products", "yesterday_sales", "TEXT DEFAULT ''")
        ensure_column(conn, "products", "info_status", "TEXT DEFAULT ''")
        ensure_column(conn, "products", "info_error", "TEXT DEFAULT ''")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_videos_lifecycle ON videos(video_lifecycle_type)")
        backfill_video_lifecycle(conn)