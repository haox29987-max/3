from fastapi import APIRouter
from datetime import datetime, timedelta
from typing import Dict, Any, List
from database import get_connection
from utils.time_format import today_str
from utils.text_clean import json_loads

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

def parse_days_local(date_range: str) -> int:
    if date_range in {"7", "14", "30"}:
        return int(date_range)
    if date_range.startswith("custom:"):
        try:
            start_text, end_text = date_range.split(":", 1)[1].split(",", 1)
            start = datetime.fromisoformat(start_text).date()
            end = datetime.fromisoformat(end_text).date()
            return max(1, min(366, (end - start).days + 1))
        except Exception:
            return 14
    return 14

@router.get("/stats")
def dashboard_stats(dateRange: str = "14", country: str = "") -> Dict[str, Any]:
    """大盘概览与流量结构核心计算"""
    days = parse_days_local(dateRange)
    start_date = (datetime.now().date() - timedelta(days=days - 1)).isoformat()
    today = today_str()
    trend_dates = [(datetime.now().date() - timedelta(days=days - 1 - i)).isoformat() for i in range(days)]
    country = country.upper() if country.upper() in {"US", "MX"} else ""
    country_clause = " AND (country = ? OR country = '')" if country else ""
    country_params: List[Any] = [country] if country else []

    with get_connection() as conn:
        trend_rows = conn.execute(
            f"""
            SELECT substr(COALESCE(NULLIF(publish_date, ''), first_seen_at), 1, 10) AS day,
                   SUM(play_count) AS views,
                   SUM(CASE WHEN is_ad = 1 THEN play_count ELSE 0 END) AS ad_views
            FROM videos
            WHERE substr(COALESCE(NULLIF(publish_date, ''), first_seen_at), 1, 10) >= ?{country_clause}
            GROUP BY day
            """,
            (start_date, *country_params),
        ).fetchall()
        trend_map = {row["day"]: row for row in trend_rows}

        content = conn.execute(
            f"""
            SELECT COUNT(*) AS total,
                   SUM(CASE WHEN is_ad = 1 THEN 1 ELSE 0 END) AS ad_total,
                   SUM(CASE WHEN is_ai_generated = 1 THEN 1 ELSE 0 END) AS ai_total,
                   SUM(CASE WHEN is_ad = 1 AND is_ai_generated = 1 THEN 1 ELSE 0 END) AS ai_ad_total
            FROM videos
            WHERE substr(COALESCE(NULLIF(publish_date, ''), first_seen_at), 1, 10) >= ?{country_clause}
            """,
            (start_date, *country_params),
        ).fetchone()

        today_products = conn.execute(
            f"""
            SELECT id, name, category1, category2, category3, video_count
            FROM products
            WHERE substr(first_seen_at, 1, 10) = ?{country_clause}
            ORDER BY video_count DESC
            LIMIT 20
            """,
            (today, *country_params),
        ).fetchall()

        top_products = conn.execute(
            """
            SELECT p.id, p.name, p.growth_rate_3d,
                   COALESCE(SUM(v.play_count), 0) AS views
            FROM products p
            LEFT JOIN video_products vp ON vp.product_id = p.id
            LEFT JOIN videos v ON v.id = vp.video_id
            WHERE (? = '' OR p.country = ? OR p.country = '')
            GROUP BY p.id
            ORDER BY views DESC
            LIMIT 20
            """,
            (country, country),
        ).fetchall()

        high_categories = conn.execute(
            f"""
            SELECT COALESCE(NULLIF(video_major_category, ''), '未分类') AS name,
                   COUNT(*) AS video_count,
                   SUM(play_count) AS views
            FROM videos
            WHERE (? = '' OR country = ? OR country = '')
            GROUP BY COALESCE(NULLIF(video_major_category, ''), '未分类')
            ORDER BY views DESC
            LIMIT 10
            """,
            (country, country),
        ).fetchall()

    total = content["total"] or 0
    ad_total = content["ad_total"] or 0
    ai_total = content["ai_total"] or 0
    ai_ad_total = content["ai_ad_total"] or 0
    real_total = max(total - ai_total, 0)
    real_ad_total = max(ad_total - ai_ad_total, 0)

    total_views_trend = []
    for date_text in trend_dates:
        row = trend_map.get(date_text)
        total_views_trend.append(
            {
                "date": date_text[5:],
                "views": row["views"] if row else 0,
                "adViews": row["ad_views"] if row else 0,
                "categoryData": {},
                "aiData": {},
                "productData": {},
            }
        )

    return {
        "todayNewProducts": {
            "value": len(today_products),
            "trend": 0,
            "history": [],
            "list": [
                {
                    "pid": row["id"],
                    "name": row["name"] or f"PID {row['id']}",
                    "category": row["category1"] or "",
                    "categoryPath": " > ".join(part for part in [row["category1"], row["category2"], row["category3"]] if part),
                    "views": row["video_count"] or 0,
                }
                for row in today_products
            ],
        },
        "viewsGrowthRate": {"value": 0, "trend": 0, "history": [], "countryDetails": []},
        "todayNewHitsRate": {"value": 0, "trend": 0, "history": [], "details": []},
        "highGrowthCategories": {
            "value": len(high_categories),
            "trend": 0,
            "history": [],
            "list": [{"name": row["name"], "growth": 0} for row in high_categories],
        },
        "contentStructure": {
            "total": total,
            "totalAd": ad_total,
            "totalOrganic": max(total - ad_total, 0),
            "aiVideos": {
                "total": ai_total,
                "ad": ai_ad_total,
                "organic": max(ai_total - ai_ad_total, 0),
                "ratio": ai_total / total if total else 0,
            },
            "realVideos": {
                "total": real_total,
                "ad": real_ad_total,
                "organic": max(real_total - real_ad_total, 0),
                "ratio": real_total / total if total else 0,
            },
        },
        "topGrowthPids": [
            {
                "pid": row["id"],
                "productName": row["name"] or f"PID {row['id']}",
                "growthRate": row["growth_rate_3d"] or 0,
                "views": row["views"] or 0,
            }
            for row in top_products
        ],
        "totalViewsTrend": total_views_trend,
    }