import sqlite3
from typing import Any, Dict, List
from database import get_connection
from utils.time_format import now_iso, today_str
from utils.text_clean import json_dumps, unscoped_entity_id

def account_to_frontend(row: sqlite3.Row) -> Dict[str, Any]:
    """高规范将原生 SQL 列转换为前端专用的无前缀驼峰字典结构"""
    return {
        "id": unscoped_entity_id(row["id"]),
        "internalId": row["id"],
        "sourceId": unscoped_entity_id(row["id"]),
        "secUid": row["sec_uid"] or "",
        "username": row["username"],
        "nickname": row["nickname"] or row["username"],
        "signature": row["signature"] or "",
        "estimatedRegisterTime": row["estimated_register_time"] or "",
        "followers": row["followers"] or 0,
        "followingCount": row["following_count"] or 0,
        "totalLikes": row["total_likes"] or 0,
        "totalVideos": row["total_videos"] or 0,
        "homepageUrl": row["homepage_url"] or f"https://www.tiktok.com/@{row['username']}",
        "avatar": row["avatar"] or f"https://api.dicebear.com/7.x/adventurer/svg?seed={row['username']}",
        "hasShowcase": bool(row["has_showcase"]),
        "riskLevel": row["risk_level"] or "LOW",
        "aiContentRatio": row["ai_content_ratio"] or 0,
        "realContentRatio": row["real_content_ratio"] if row["real_content_ratio"] is not None else 1,
        "adVideoRatio": row["ad_video_ratio"] or 0,
        "lastUpdated": row["last_updated"],
        "status": row["status"] or "ACTIVE",
    }

def list_accounts_db(country: str = "") -> List[Dict[str, Any]]:
    """支持模糊归国与自动国家的多标签页高保真账号列表拉取，解决大盘等标签页空白的问题"""
    sql = "SELECT * FROM accounts"
    params: List[Any] = []
    if country:
        sql += " WHERE (country = ? OR country = '')"
        params.append(country.upper())
    sql += " ORDER BY followers DESC, updated_at DESC LIMIT 5000"
    with get_connection() as conn:
        return [account_to_frontend(row) for row in conn.execute(sql, params).fetchall()]

def batch_delete_accounts_db(account_ids: List[str]) -> int:
    """深度级联物理清除账号数据"""
    if not account_ids:
        return 0
    with get_connection() as conn:
        for acc_id in account_ids:
            # 清理每日分析历史快照
            conn.execute("DELETE FROM account_snapshots WHERE account_id = ? OR account_id LIKE ?", (acc_id, f"%:{acc_id}"))
            # 找到全部带货视频编号
            video_rows = conn.execute("SELECT id FROM videos WHERE account_id = ? OR account_id LIKE ?", (acc_id, f"%:{acc_id}")).fetchall()
            video_ids = [r["id"] for r in video_rows]
            for v_id in video_ids:
                # 级联删除对应的关联子表
                conn.execute("DELETE FROM video_snapshots WHERE video_id = ?", (v_id,))
                conn.execute("DELETE FROM video_products WHERE video_id = ?", (v_id,))
            # 真实物理抹除视频和账号本体
            conn.execute("DELETE FROM videos WHERE account_id = ? OR account_id LIKE ?", (acc_id, f"%:{acc_id}"))
            conn.execute("DELETE FROM accounts WHERE id = ? OR id LIKE ?", (acc_id, f"%:{acc_id}"))
        conn.commit()
    return len(account_ids)

def upsert_account(conn: sqlite3.Connection, account: Dict[str, Any]) -> None:
    timestamp = now_iso()
    conn.execute(
        """
        INSERT INTO accounts (
            id, sec_uid, username, nickname, signature, estimated_register_time,
            followers, following_count, total_likes, total_videos, homepage_url,
            avatar, has_showcase, risk_level, ai_content_ratio, real_content_ratio,
            ad_video_ratio, country, last_updated, status, raw_json, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            sec_uid=excluded.sec_uid,
            username=excluded.username,
            nickname=excluded.nickname,
            signature=excluded.signature,
            estimated_register_time=excluded.estimated_register_time,
            followers=excluded.followers,
            following_count=excluded.following_count,
            total_likes=excluded.total_likes,
            total_videos=excluded.total_videos,
            homepage_url=excluded.homepage_url,
            avatar=excluded.avatar,
            has_showcase=excluded.has_showcase,
            country=COALESCE(NULLIF(excluded.country, ''), accounts.country),
            last_updated=excluded.last_updated,
            status=excluded.status,
            raw_json=excluded.raw_json,
            updated_at=excluded.updated_at
        """,
        (
            account["id"],
            account["sec_uid"],
            account["username"],
            account["nickname"],
            account["signature"],
            account["estimated_register_time"],
            account["followers"],
            account["following_count"],
            account["total_likes"],
            account["total_videos"],
            account["homepage_url"],
            account["avatar"],
            int(account["has_showcase"]),
            account["risk_level"],
            0,
            1,
            0,
            account["country"],
            timestamp,
            account["status"],
            json_dumps(account["raw_json"]),
            timestamp,
            timestamp,
        ),
    )
    conn.execute(
        """
        INSERT INTO account_snapshots (
            account_id, snapshot_date, followers, following_count,
            total_likes, total_videos, raw_json, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(account_id, snapshot_date) DO UPDATE SET
            followers=excluded.followers,
            following_count=excluded.following_count,
            total_likes=excluded.total_likes,
            total_videos=excluded.total_videos,
            raw_json=excluded.raw_json
        """,
        (
            account["id"],
            today_str(),
            account["followers"],
            account["following_count"],
            account["total_likes"],
            account["total_videos"],
            json_dumps(account["raw_json"]),
            timestamp,
        ),
    )

def recalculate_account_ratios(conn: sqlite3.Connection, account_id: str) -> None:
    row = conn.execute(
        """
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN is_ad = 1 THEN 1 ELSE 0 END) AS ad_total,
            SUM(CASE WHEN is_ai_generated = 1 THEN 1 ELSE 0 END) AS ai_total
        FROM videos
        WHERE account_id = ?
        """,
        (account_id,),
    ).fetchone()
    total = row["total"] or 0
    ad_ratio = (row["ad_total"] or 0) / total if total else 0
    ai_ratio = (row["ai_total"] or 0) / total if total else 0
    conn.execute(
        """
        UPDATE accounts
        SET ad_video_ratio = ?, ai_content_ratio = ?, real_content_ratio = ?, updated_at = ?
        WHERE id = ?
        """,
        (ad_ratio, ai_ratio, 1 - ai_ratio, now_iso(), account_id),
    )