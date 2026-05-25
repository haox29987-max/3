import sqlite3
from typing import Any, Dict, List, Optional
from datetime import datetime, date
from database import get_connection
from utils.time_format import now_iso, today_str, parse_date_text
from utils.text_clean import json_dumps, json_loads, unscoped_entity_id

def video_to_frontend(row: sqlite3.Row) -> Dict[str, Any]:
    attached_product_ids = json_loads(row["attached_product_ids"], [])
    tags = json_loads(row["tags"], [])
    return {
        "id": unscoped_entity_id(row["id"]),
        "internalId": row["id"],
        "accountId": unscoped_entity_id(row["account_id"]),
        "internalAccountId": row["account_id"],
        "productId": unscoped_entity_id(row["product_id"]) or (attached_product_ids[0] if attached_product_ids else ""),
        "title": row["title"] or "",
        "url": row["url"] or "",
        "coverUrl": row["cover_url"] or "",
        "duration": row["duration"] or 0,
        "publishDate": row["publish_date"] or "",
        "playCount": row["play_count"] or 0,
        "diggCount": row["digg_count"] or 0,
        "commentCount": row["comment_count"] or 0,
        "shareCount": row["share_count"] or 0,
        "collectCount": row["collect_count"] or 0,
        "isAd": bool(row["is_ad"]),
        "qualityScore": row["quality_score"] or 0,
        "videoMajorCategory": row["video_major_category"] or "",
        "videoMinorCategory": row["video_minor_category"] or "",
        "attachedProductIds": attached_product_ids,
        "productCategoriesSummary": row["product_categories_summary"] or "",
        "productCategoryPathsSummary": row["product_category_paths_summary"] or "",
        "productDetails": row["product_details"] or "[]",
        "views": row["play_count"] or 0,
        "likes": row["digg_count"] or 0,
        "comments": row["comment_count"] or 0,
        "shares": row["share_count"] or 0,
        "publishTime": row["publish_date"] or "",
        "isAiGenerated": bool(row["is_ai_generated"]),
        "tags": tags,
        "status": row["status"] or "NORMAL",
        "views3dGrowth": row["views_3d_growth"] or 0,
        "views7dGrowth": row["views_7d_growth"] or 0,
        "videoAgeDay": row["video_age_day"],
        "videoLifecycleType": row["video_lifecycle_type"] or "",
    }

def list_videos_db(country: str = "", limit: int = 5000) -> List[Dict[str, Any]]:
    """支持模糊和自动国家匹配的短视频数据调出，保障多标签切换下的数据无损显化"""
    sql = "SELECT * FROM videos"
    params: List[Any] = []
    if country:
        sql += " WHERE (country = ? OR country = '')"
        params.append(country.upper())
    sql += " ORDER BY publish_date DESC, play_count DESC LIMIT ?"
    params.append(limit)
    with get_connection() as conn:
        return [video_to_frontend(row) for row in conn.execute(sql, params).fetchall()]

def upsert_video(conn: sqlite3.Connection, video: Dict[str, Any]) -> None:
    timestamp = now_iso()
    existing = conn.execute("SELECT first_seen_at FROM videos WHERE id = ?", (video["id"],)).fetchone()
    first_seen_at = existing["first_seen_at"] if existing else timestamp
    conn.execute(
        """
        INSERT INTO videos (
            id, account_id, product_id, title, url, cover_url, duration,
            publish_date, play_count, digg_count, comment_count, share_count,
            collect_count, is_ad, quality_score, video_major_category,
            video_minor_category, attached_product_ids, product_categories_summary,
            product_category_paths_summary, product_details, is_ai_generated,
            tags, status, views_3d_growth, views_7d_growth, video_age_day,
            video_lifecycle_type, country,
            first_seen_at, last_seen_at, raw_json, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            account_id=excluded.account_id,
            product_id=excluded.product_id,
            title=excluded.title,
            url=excluded.url,
            cover_url=excluded.cover_url,
            duration=excluded.duration,
            publish_date=excluded.publish_date,
            play_count=excluded.play_count,
            digg_count=excluded.digg_count,
            comment_count=excluded.comment_count,
            share_count=excluded.share_count,
            collect_count=excluded.collect_count,
            is_ad=excluded.is_ad,
            quality_score=excluded.quality_score,
            video_major_category=excluded.video_major_category,
            video_minor_category=excluded.video_minor_category,
            attached_product_ids=excluded.attached_product_ids,
            product_categories_summary=excluded.product_categories_summary,
            product_category_paths_summary=excluded.product_category_paths_summary,
            product_details=excluded.product_details,
            is_ai_generated=excluded.is_ai_generated,
            tags=excluded.tags,
            video_age_day=excluded.video_age_day,
            video_lifecycle_type=excluded.video_lifecycle_type,
            country=COALESCE(NULLIF(excluded.country, ''), videos.country),
            last_seen_at=excluded.last_seen_at,
            raw_json=excluded.raw_json,
            updated_at=excluded.updated_at
        """,
        (
            video["id"],
            video["account_id"],
            video["product_id"],
            video["title"],
            video["url"],
            video["cover_url"],
            video["duration"],
            video["publish_date"],
            video["play_count"],
            video["digg_count"],
            video["comment_count"],
            video["share_count"],
            video["collect_count"],
            int(video["is_ad"]),
            video["quality_score"],
            video["video_major_category"],
            video["video_minor_category"],
            json_dumps(video["attached_product_ids"]),
            video["product_categories_summary"],
            video["product_category_paths_summary"],
            json_dumps(video["product_details"]),
            int(video["is_ai_generated"]),
            json_dumps(video["tags"]),
            "NORMAL",
            0,
            0,
            video["video_age_day"],
            video["video_lifecycle_type"],
            video["country"],
            first_seen_at,
            timestamp,
            json_dumps(video["raw_json"]),
            timestamp,
            timestamp,
        ),
    )
    conn.execute(
        """
        INSERT INTO video_snapshots (
            video_id, snapshot_date, play_count, digg_count, comment_count,
            share_count, collect_count, raw_json, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(video_id, snapshot_date) DO UPDATE SET
            play_count=excluded.play_count,
            digg_count=excluded.digg_count,
            comment_count=excluded.comment_count,
            share_count=excluded.share_count,
            collect_count=excluded.collect_count,
            raw_json=excluded.raw_json
        """,
        (
            video["id"],
            today_str(),
            video["play_count"],
            video["digg_count"],
            video["comment_count"],
            video["share_count"],
            video["collect_count"],
            json_dumps(video["raw_json"]),
            timestamp,
        ),
    )

def backfill_video_lifecycle(conn: sqlite3.Connection) -> None:
    rows = conn.execute(
        """
        SELECT id, publish_date
        FROM videos
        WHERE COALESCE(video_lifecycle_type, '') = ''
           OR video_age_day IS NULL
        """
    ).fetchall()
    for row in rows:
        lifecycle = video_lifecycle_for_publish_date(row["publish_date"])
        conn.execute(
            "UPDATE videos SET video_age_day = ?, video_lifecycle_type = ? WHERE id = ?",
            (lifecycle["video_age_day"], lifecycle["video_lifecycle_type"], row["id"]),
        )

def video_lifecycle_for_publish_date(publish_date: Any, stat_date: Optional[str] = None) -> Dict[str, Any]:
    publish = parse_date_text(publish_date)
    if not publish:
        return {"video_age_day": None, "video_lifecycle_type": ""}
    base = parse_date_text(stat_date) or datetime.now().date()
    age = (base - publish).days
    if age < 0:
        age = 0
    if age == 0:
        lifecycle = "TODAY_PUBLISHED"
    elif 1 <= age <= 3:
        lifecycle = "PUSH_PERIOD"
    elif 4 <= age <= 15:
        lifecycle = "MATURE_EXISTING"
    else:
        lifecycle = "OUT_OF_TRACKING_WINDOW"
    return {"video_age_day": age, "video_lifecycle_type": lifecycle}