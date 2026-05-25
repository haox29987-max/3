import sqlite3
import re
from typing import Any, Dict, List
from database import get_connection
from utils.time_format import now_iso
from utils.text_clean import (
    json_dumps, unscoped_entity_id, scoped_entity_id, parse_product_ids,
    value_by_key_fragments, as_int, as_float, normalize_country
)

def product_to_frontend(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": unscoped_entity_id(row["id"]),
        "internalId": row["id"],
        "name": row["name"] or f"PID {row['id']}",
        "category1": row["category1"] or "未分类",
        "category2": row["category2"] or "",
        "category3": row["category3"] or "",
        "price": row["price"] or 0,
        "heatLevel": row["heat_level"] or "C",
        "totalSales": row["total_sales"] or 0,
        "growthRate3d": row["growth_rate_3d"] or 0,
        "growthRate7d": row["growth_rate_7d"] or 0,
        "videoCount": row["video_count"] or 0,
        "accountCoverage": row["account_coverage"] or 0,
        "imageUrl": row["image_url"] or "",
        "sellerId": row["seller_id"] or "",
        "skuCount": row["sku_count"] or "",
        "productUrl": row["product_url"] or "",
        "shopName": row["shop_name"] or "",
        "rating": row["rating"] or "",
        "yesterdaySales": row["yesterday_sales"] or "",
        "infoStatus": row["info_status"] or "",
        "infoError": row["info_error"] or "",
    }

def list_products_db(country: str = "") -> List[Dict[str, Any]]:
    sql = "SELECT * FROM products"
    params: List[Any] = []
    if country:
        sql += " WHERE (country = ? OR country = '')"
        params.append(country.upper())
    sql += " ORDER BY video_count DESC, account_coverage DESC, updated_at DESC LIMIT 5000"
    with get_connection() as conn:
        return [product_to_frontend(row) for row in conn.execute(sql, params).fetchall()]

def list_categories_db(country: str = "") -> List[Dict[str, Any]]:
    country = normalize_country(country)
    with get_connection() as conn:
        rows = conn.execute(
            f"""
            SELECT
                COALESCE(NULLIF(video_major_category, ''), '未分类') AS name,
                COUNT(*) AS video_count,
                SUM(play_count) AS total_views,
                AVG(CASE WHEN is_ad = 1 THEN 1.0 ELSE 0.0 END) AS ad_ratio,
                AVG(CASE WHEN is_ai_generated = 1 THEN 1.0 ELSE 0.0 END) AS ai_ratio
            FROM videos
            WHERE (? = '' OR country = ? OR country = '')
            GROUP BY COALESCE(NULLIF(video_major_category, ''), '未分类')
            ORDER BY total_views DESC
            LIMIT 200
            """,
            (country, country),
        ).fetchall()
    return [
        {
            "id": f"cat-{index + 1}",
            "name": row["name"],
            "level": 1,
            "heatScore": row["total_views"] or 0,
            "growthRate": 0,
            "videoCount": row["video_count"] or 0,
            "totalViews": row["total_views"] or 0,
            "adRatio": row["ad_ratio"] or 0,
            "aiRatio": row["ai_ratio"] or 0,
            "children": [],
        }
        for index, row in enumerate(rows)
    ]

def heat_level_from_views(views: int) -> str:
    if views >= 250_000:
        return "S"
    if views >= 100_000:
        return "A"
    if views >= 30_000:
        return "B"
    return "C"

def upsert_products_from_video(conn: sqlite3.Connection, video: Dict[str, Any]) -> None:
    timestamp = now_iso()
    product_ids = video["attached_product_ids"]
    details = video["product_details"] if isinstance(video["product_details"], list) else []
    detail_by_id: Dict[str, Dict[str, Any]] = {}
    for detail in details:
        for product_id in parse_product_ids(detail):
            detail_by_id.setdefault(product_id, detail)

    for product_id in product_ids:
        internal_product_id = scoped_entity_id(product_id, video["country"])
        conn.execute(
            f"""
            INSERT OR IGNORE INTO video_products (video_id, product_id, created_at)
            VALUES (?, ?, ?)
            """,
            (video["id"], internal_product_id, timestamp),
        )
        detail = detail_by_id.get(product_id, {})
        name = str(
            detail.get("name")
            or detail.get("title")
            or detail.get("商品名称翻译")
            or detail.get("商品名称")
            or value_by_key_fragments(detail, "商品名", "鍟嗗搧鍚", default="")
            or f"PID {product_id}"
        )
        category_path = str(
            detail.get("category_path")
            or detail.get("category")
            or detail.get("类目路径")
            or detail.get("商品类目路径")
            or value_by_key_fragments(detail, "类目", "類目", "绫荤洰", default="")
            or video["product_category_paths_summary"]
        )
        categories = [part.strip() for part in re.split(r">|/|｜|\|", category_path) if part.strip()]
        total_views = as_int(video["play_count"])
        image_url = str(detail.get("image_url") or detail.get("商品图片链接") or value_by_key_fragments(detail, "图片", "圖片", "鍥剧墖", default="") or "")
        seller_id = str(detail.get("seller_id") or detail.get("卖家ID") or value_by_key_fragments(detail, "seller", "卖家", "賣家", "鍗栧", default="") or "")
        sku_count = str(detail.get("sku_count") or detail.get("SKU数量") or value_by_key_fragments(detail, "sku", "SKU", default="") or "")
        product_url = str(detail.get("product_url") or detail.get("url") or detail.get("商品链接") or "")
        shop_name = str(detail.get("shop_name") or detail.get("商品店铺") or detail.get("store") or "")
        rating = str(detail.get("rating") or detail.get("商品评分") or "")
        yesterday_sales = str(detail.get("yesterday_sales") or detail.get("商品昨日销量") or "")
        info_status = str(detail.get("info_status") or detail.get("商品信息抓取状态") or "")
        info_error = str(detail.get("info_error") or detail.get("商品信息抓取错误") or "")
        conn.execute(
            """
            INSERT INTO products (
                id, name, category1, category2, category3, price, heat_level,
                total_sales, growth_rate_3d, growth_rate_7d, video_count,
                account_coverage, image_url, seller_id, sku_count, product_url,
                shop_name, rating, yesterday_sales, info_status, info_error, country,
                first_seen_at, last_seen_at, raw_json, created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name=CASE WHEN excluded.name <> '' THEN excluded.name ELSE products.name END,
                category1=CASE WHEN excluded.category1 <> '' THEN excluded.category1 ELSE products.category1 END,
                category2=CASE WHEN excluded.category2 <> '' THEN excluded.category2 ELSE products.category2 END,
                category3=CASE WHEN excluded.category3 <> '' THEN excluded.category3 ELSE products.category3 END,
                price=CASE WHEN excluded.price > 0 THEN excluded.price ELSE products.price END,
                heat_level=excluded.heat_level,
                video_count=(
                    SELECT COUNT(*)
                    FROM video_products vp
                    JOIN videos v ON v.id = vp.video_id
                    WHERE vp.product_id = products.id
                      AND (excluded.country = '' OR v.country = excluded.country)
                ),
                account_coverage=(
                    SELECT COUNT(DISTINCT v.account_id)
                    FROM video_products vp
                    JOIN videos v ON v.id = vp.video_id
                    WHERE vp.product_id = products.id
                      AND (excluded.country = '' OR v.country = excluded.country)
                ),
                image_url=CASE WHEN excluded.image_url <> '' THEN excluded.image_url ELSE products.image_url END,
                seller_id=CASE WHEN excluded.seller_id <> '' THEN excluded.seller_id ELSE products.seller_id END,
                sku_count=CASE WHEN excluded.sku_count <> '' THEN excluded.sku_count ELSE products.sku_count END,
                product_url=CASE WHEN excluded.product_url <> '' THEN excluded.product_url ELSE products.product_url END,
                shop_name=CASE WHEN excluded.shop_name <> '' THEN excluded.shop_name ELSE products.shop_name END,
                rating=CASE WHEN excluded.rating <> '' THEN excluded.rating ELSE products.rating END,
                yesterday_sales=CASE WHEN excluded.yesterday_sales <> '' THEN excluded.yesterday_sales ELSE products.yesterday_sales END,
                info_status=CASE WHEN excluded.info_status <> '' THEN excluded.info_status ELSE products.info_status END,
                info_error=CASE WHEN excluded.info_error <> '' THEN excluded.info_error ELSE products.info_error END,
                country=COALESCE(NULLIF(excluded.country, ''), products.country),
                last_seen_at=excluded.last_seen_at,
                raw_json=excluded.raw_json,
                updated_at=excluded.updated_at
            """,
            (
                internal_product_id,
                name,
                categories[0] if len(categories) > 0 else "",
                categories[1] if len(categories) > 1 else "",
                categories[2] if len(categories) > 2 else "",
                as_float(value_by_key_fragments(detail, "price", "价格", "價格", default=0)),
                heat_level_from_views(total_views),
                0,
                0,
                0,
                image_url,
                seller_id,
                sku_count,
                product_url,
                shop_name,
                rating,
                yesterday_sales,
                info_status,
                info_error,
                video["country"],
                timestamp,
                timestamp,
                json_dumps(detail),
                timestamp,
                timestamp,
            ),
        )