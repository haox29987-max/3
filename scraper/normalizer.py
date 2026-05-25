import re
import uuid
from typing import Any, Dict, List, Iterable
from utils.text_clean import (
    json_dumps, value_by_key_fragments, parse_product_ids, clean_tiktok_handle,
    parse_video_id_from_url, split_legacy_summary, truthy, as_int, as_float,
    scoped_entity_id, normalize_country
)
from utils.time_format import timestamp_to_iso, timestamp_to_date, parse_date_text

def first_string_containing(data: Dict[str, Any], fragment: str) -> str:
    for value in data.values():
        if isinstance(value, str) and fragment in value:
            return value
    return ""

def iter_nested_dicts(value: Any) -> Iterable[Dict[str, Any]]:
    if isinstance(value, dict):
        yield value
        for child in value.values():
            yield from iter_nested_dicts(child)
    elif isinstance(value, list):
        for child in value:
            yield from iter_nested_dicts(child)

def find_author_payload(result: Dict[str, Any]) -> Dict[str, Any]:
    best: Dict[str, Any] = {}
    best_score = 0
    for candidate in iter_nested_dicts(result):
        keys = " ".join(str(key).lower() for key in candidate.keys())
        text = json_dumps(candidate).lower()
        score = 0
        for fragment in ("secuid", "uniqueid", "nickname", "signature", "follower"):
            if fragment in keys:
                score += 3
            elif fragment in text:
                score += 1
        for fragment in ("作者", "浣滆", "粉丝", "绮"):
            if fragment in keys:
                score += 2
        if "tiktok.com/@" in text:
            score += 1
        if score > best_score:
            best = candidate
            best_score = score
    return best

def looks_like_video_payload_list(value: Any) -> bool:
    if not isinstance(value, list) or not value or not all(isinstance(item, dict) for item in value):
        return False
    return any(
        "/video/" in json_dumps(item) or value_by_key_fragments(item, "video_id", "视频编号", default="")
        for item in value[:3]
    )

def find_video_payloads(result: Dict[str, Any]) -> List[Dict[str, Any]]:
    for key in ("videos", "videoList", "items", "视频列表"):
        value = result.get(key)
        if looks_like_video_payload_list(value):
            return value
    for value in result.values():
        if looks_like_video_payload_list(value):
            return value
    for candidate in iter_nested_dicts(result):
        for value in candidate.values():
            if looks_like_video_payload_list(value):
                return value
    return []

def extract_product_details(video_payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    details = value_by_key_fragments(
        video_payload,
        "productdetails",
        "商品明细",
        "鍟嗗搧鏄庣粏",
        "明细",
        default=[],
    )
    if not isinstance(details, list):
        return []
    return [normalize_legacy_product_detail(detail) for detail in details if isinstance(detail, dict)]

def build_legacy_product_details(row: Dict[str, Any]) -> List[Dict[str, Any]]:
    product_ids = split_legacy_summary(row.get("带货商品编号"))
    if not product_ids:
        return []
    names = split_legacy_summary(row.get("商品名称汇总"))
    translated_names = split_legacy_summary(row.get("商品名称翻译汇总"))
    images = split_legacy_summary(row.get("商品图片链接汇总"))
    links = split_legacy_summary(row.get("商品链接汇总"))
    sellers = split_legacy_summary(row.get("卖家ID汇总"))
    sku_counts = split_legacy_summary(row.get("SKU数量汇总"))
    categories = split_legacy_summary(row.get("商品类目路径汇总")) or split_legacy_summary(row.get("商品类目汇总"))
    stores = split_legacy_summary(row.get("商品店铺汇总"))
    ratings = split_legacy_summary(row.get("商品评分汇总"))
    sales = split_legacy_summary(row.get("商品昨日销量汇总"))
    statuses = split_legacy_summary(row.get("商品信息抓取状态汇总"))
    errors = split_legacy_summary(row.get("商品信息抓取错误汇总"))
    details: List[Dict[str, Any]] = []
    for index, product_id in enumerate(product_ids):
        detail = {
            "商品编号": product_id,
            "商品名称": names[index] if index < len(names) else "",
            "商品名称翻译": translated_names[index] if index < len(translated_names) else "",
            "商品图片链接": images[index] if index < len(images) else "",
            "商品链接": links[index] if index < len(links) else "",
            "卖家ID": sellers[index] if index < len(sellers) else "",
            "SKU数量": sku_counts[index] if index < len(sku_counts) else "",
            "类目路径": categories[index] if index < len(categories) else (categories[0] if len(categories) == 1 else ""),
            "商品店铺": stores[index] if index < len(stores) else "",
            "商品评分": ratings[index] if index < len(ratings) else "",
            "商品昨日销量": sales[index] if index < len(sales) else "",
            "商品信息抓取状态": statuses[index] if index < len(statuses) else "",
            "商品信息抓取错误": errors[index] if index < len(errors) else "",
        }
        details.append(normalize_legacy_product_detail(detail))
    return details

def normalize_legacy_product_detail(detail: Dict[str, Any]) -> Dict[str, Any]:
    product_id = (
        detail.get("商品编号")
        or detail.get("product_id")
        or detail.get("productId")
        or detail.get("id")
        or ""
    )
    name = (
        detail.get("商品名称翻译")
        or detail.get("translated_name")
        or detail.get("name")
        or detail.get("title")
        or detail.get("商品名称")
        or ""
    )
    raw_name = detail.get("商品名称") or detail.get("title") or detail.get("name") or ""
    category_path = (
        detail.get("商品类目路径")
        or detail.get("类目路径")
        or detail.get("category_path")
        or detail.get("category")
        or detail.get("商品类目汇总")
        or ""
    )
    return {
        **detail,
        "product_id": product_id,
        "productid": product_id,
        "pid": product_id,
        "name": name,
        "title": name or raw_name,
        "raw_name": raw_name,
        "category": category_path,
        "category_path": category_path,
        "image_url": detail.get("商品图片链接") or detail.get("image_url") or "",
        "url": detail.get("商品链接") or detail.get("product_url") or detail.get("url") or "",
        "product_url": detail.get("商品链接") or detail.get("product_url") or detail.get("url") or "",
        "seller_id": detail.get("卖家ID") or detail.get("seller_id") or "",
        "sku_count": detail.get("SKU数量") or detail.get("sku_count") or "",
        "price": detail.get("商品价格") or detail.get("price") or 0,
        "shop_name": detail.get("商品店铺") or detail.get("shop_name") or detail.get("store") or "",
        "rating": detail.get("商品评分") or detail.get("rating") or "",
        "yesterday_sales": detail.get("商品昨日销量") or detail.get("yesterday_sales") or "",
        "info_status": detail.get("商品信息抓取状态") or detail.get("info_status") or "",
        "info_error": detail.get("商品信息抓取错误") or detail.get("info_error") or "",
    }

def adapt_legacy_scrape_result(result: Dict[str, Any], fallback_handle: str) -> Dict[str, Any]:
    if not isinstance(result, dict):
        return result
    author = result.get("作者信息")
    videos = result.get("视频列表")
    if not isinstance(author, dict) and not isinstance(videos, list):
        return result

    adapted_author: Dict[str, Any] = {}
    if isinstance(author, dict):
        adapted_author = {
            "uid": author.get("作者唯一编号", ""),
            "secUid": author.get("作者secUid", ""),
            "uniqueId": author.get("作者账号", fallback_handle),
            "username": author.get("作者账号", fallback_handle),
            "nickname": author.get("作者昵称", author.get("作者账号", fallback_handle)),
            "signature": author.get("作者签名", ""),
            "register": author.get("注册时间(编号推算)", ""),
            "homepage": author.get("作者主页链接", f"https://www.tiktok.com/@{fallback_handle}"),
            "followerCount": author.get("作者粉丝数", 0),
            "followingCount": author.get("作者关注数", 0),
            "heartCount": author.get("作者获赞数", 0),
            "videoCount": author.get("作者总视频数", 0),
        }

    adapted_videos: List[Dict[str, Any]] = []
    if isinstance(videos, list):
        for row in videos:
            if not isinstance(row, dict):
                continue
            raw_product_details = row.get("商品明细") if isinstance(row.get("商品明细"), list) else []
            product_details = [
                normalize_legacy_product_detail(detail)
                for detail in raw_product_details
                if isinstance(detail, dict)
            ]
            if not product_details:
                product_details = build_legacy_product_details(row)
            product_ids = parse_product_ids(row.get("带货商品编号", ""))
            for detail in product_details:
                product_ids.extend(parse_product_ids(detail))
            product_ids = list(dict.fromkeys(product_ids))
            adapted_videos.append(
                {
                    "video_id": row.get("视频编号", ""),
                    "url": row.get("视频链接", ""),
                    "title": row.get("视频文案", ""),
                    "cover": row.get("封面链接", ""),
                    "duration": row.get("时长秒", 0),
                    "publish": row.get("发布日期", ""),
                    "playcount": row.get("播放量", 0),
                    "digg": row.get("点赞量", 0),
                    "comment": row.get("评论数", 0),
                    "share": row.get("分享数", 0),
                    "collect": row.get("收藏数", 0),
                    "is_ad": row.get("是否投流", ""),
                    "aigc": row.get("是否AIGC", ""),
                    "quality": row.get("视频质量得分", 0),
                    "major": row.get("视频大类目", ""),
                    "minor": row.get("视频小类目", ""),
                    "attachedProductIds": product_ids,
                    "productids": product_ids,
                    "categories_summary": row.get("商品类目汇总", ""),
                    "category_paths": row.get("商品类目路径汇总", ""),
                    "product_name_summary": row.get("商品名称汇总", ""),
                    "product_name_translation_summary": row.get("商品名称翻译汇总", ""),
                    "product_images_summary": row.get("商品图片链接汇总", ""),
                    "product_links_summary": row.get("商品链接汇总", ""),
                    "seller_ids_summary": row.get("卖家ID汇总", ""),
                    "sku_counts_summary": row.get("SKU数量汇总", ""),
                    "shop_names_summary": row.get("商品店铺汇总", ""),
                    "ratings_summary": row.get("商品评分汇总", ""),
                    "yesterday_sales_summary": row.get("商品昨日销量汇总", ""),
                    "product_info_status_summary": row.get("商品信息抓取状态汇总", ""),
                    "product_info_error_summary": row.get("商品信息抓取错误汇总", ""),
                    "productDetails": product_details,
                    "raw": row,
                }
            )

    adapted = dict(result)
    adapted["author"] = adapted_author
    adapted["videos"] = adapted_videos
    adapted["legacy_error"] = result.get("错误信息", "")
    return adapted

def normalize_account(result: Dict[str, Any], fallback_handle: str, country: str) -> Dict[str, Any]:
    author = find_author_payload(result)
    homepage_url = (
        value_by_key_fragments(author, "homepage", "主页", "主頁", "涓婚", "富椤", default="")
        or first_string_containing(author, "tiktok.com/@")
        or f"https://www.tiktok.com/@{fallback_handle}"
    )
    username = (
        value_by_key_fragments(author, "username", "uniqueid", "账号", "賬號", "璐﹀彿", "处鍙", default="")
        or parse_handle_from_url(homepage_url)
        or fallback_handle
    )
    sec_uid = value_by_key_fragments(author, "secuid", "sec_uid", "卻ecuid", default="")
    account_id = value_by_key_fragments(author, "uid", "唯一", "缂栧彿", "编号", default="")
    if not account_id or str(account_id) == str(sec_uid):
        numeric_values = [
            str(value)
            for value in author.values()
            if isinstance(value, (str, int)) and re.fullmatch(r"\d{5,}", str(value))
        ]
        account_id = numeric_values[0] if numeric_values else username

    followers = as_int(
        value_by_key_fragments(author, "followers", "follower", "粉丝", "粉絲", "矇涓濇暟", default=0)
    )
    total_videos = as_int(
        value_by_key_fragments(author, "videocount", "总视频", "總視頻", "€昏", "video", default=0)
    )

    return {
        "id": scoped_entity_id(account_id or username, country),
        "source_id": str(account_id or username),
        "sec_uid": str(sec_uid or ""),
        "username": str(username or fallback_handle),
        "nickname": str(value_by_key_fragments(author, "nickname", "昵称", "暱稱", "樀绉", default=username) or username),
        "signature": str(value_by_key_fragments(author, "signature", "签名", "簡介", "简介", "鍚", default="") or ""),
        "estimated_register_time": str(
            value_by_key_fragments(author, "register", "注册", "註冊", "娉ㄥ唽", "推算", default="") or ""
        ),
        "followers": followers,
        "following_count": as_int(
            value_by_key_fragments(author, "following", "关注", "關注", "叧娉", default=0)
        ),
        "total_likes": as_int(
            value_by_key_fragments(author, "likes", "heart", "获赞", "獲讚", "幏璧", default=0)
        ),
        "total_videos": total_videos,
        "homepage_url": str(homepage_url or f"https://www.tiktok.com/@username"),
        "avatar": str(value_by_key_fragments(author, "avatar", default="") or ""),
        "has_showcase": False,
        "risk_level": "LOW",
        "country": normalize_country(country),
        "status": "ACTIVE",
        "raw_json": author,
    }

def normalize_video(video: Dict[str, Any], account_id: str, username: str, country: str) -> Dict[str, Any]:
    from services.video_service import video_lifecycle_for_publish_date
    video_url = (
        value_by_key_fragments(video, "url", "视频链接", "視頻鏈接", "閾炬帴", default="")
        or first_string_containing(video, "/video/")
    )
    video_id = (
        value_by_key_fragments(video, "video_id", "视频编号", "視頻編號", "瑙嗛缂栧彿", default="")
        or parse_video_id_from_url(video_url)
    )
    if not video_id:
        text = json_dumps(video)
        match = re.search(r"\b\d{10,}\b", text)
        video_id = match.group(0) if match else uuid.uuid4().hex

    product_ids = parse_product_ids(
        value_by_key_fragments(
            video,
            "attachedproductids",
            "productids",
            "pid",
            "商品编号",
            "甯﹁揣鍟嗗搧缂栧彿",
            default="",
        )
    )
    product_details = extract_product_details(video)
    for detail in product_details:
        product_ids.extend(parse_product_ids(detail))
    product_ids = list(dict.fromkeys(product_ids))

    title = str(
        value_by_key_fragments(video, "title", "desc", "视频文案", "視頻文案", "鏂囨", default="")
        or ""
    )
    hashtags = re.findall(r"#([\w\u4e00-\u9fff-]+)", title)
    lifecycle = video_lifecycle_for_publish_date(value_by_key_fragments(video, "publish", "create", default=""))

    return {
        "id": scoped_entity_id(video_id, country),
        "source_id": str(video_id),
        "account_id": account_id,
        "product_id": scoped_entity_id(product_ids[0], country) if product_ids else "",
        "title": title,
        "url": str(video_url or f"https://www.tiktok.com/@{username}/video/{video_id}"),
        "cover_url": str(
            value_by_key_fragments(video, "cover", "封面", "灏侀潰", default="")
            or ""
        ),
        "duration": as_int(
            value_by_key_fragments(video, "duration", "时长", "時長", "鏃堕暱", default=0)
        ),
        "publish_date": str(
            value_by_key_fragments(video, "publish", "发布日期", "發布日期", "create", "鍙戝竷", default="")
            or ""
        ),
        "play_count": as_int(
            value_by_key_fragments(video, "playcount", "播放", "播放量", "鎾", default=0)
        ),
        "digg_count": as_int(
            value_by_key_fragments(video, "digg", "点赞", "點讚", "鐐硅禐", default=0)
        ),
        "comment_count": as_int(
            value_by_key_fragments(video, "comment", "评论", "評論", "璇勮", default=0)
        ),
        "share_count": as_int(
            value_by_key_fragments(video, "share", "分享", "鍒嗕营", default=0)
        ),
        "collect_count": as_int(
            value_by_key_fragments(video, "collect", "收藏", "鏀惰棌", default=0)
        ),
        "is_ad": truthy(
            value_by_key_fragments(video, "isad", "is_ad", "投流", "广告", "廣告", "鎶曟祦", default=False)
        ),
        "quality_score": as_float(
            value_by_key_fragments(video, "vqscore", "quality", "质量", "質量", "璐ㄩ噺", default=0)
        ),
        "video_major_category": str(
            value_by_key_fragments(video, "major", "大类", "大類", "澶х类", default="")
            or ""
        ),
        "video_minor_category": str(
            value_by_key_fragments(video, "minor", "小类", "小類", "灏忕类", default="")
            or ""
        ),
        "attached_product_ids": product_ids,
        "product_categories_summary": str(
            value_by_key_fragments(video, "categories_summary", "商品类目汇总", "鍟嗗搧绫荤洰姹囨", default="")
            or ""
        ),
        "product_category_paths_summary": str(
            value_by_key_fragments(video, "category_paths", "完整类目", "类目路径", "鍟嗗搧绫荤洰璺", default="")
            or ""
        ),
        "product_details": product_details,
        "is_ai_generated": truthy(
            value_by_key_fragments(video, "aigc", "ai", "AIGC", "是否AIGC", default=False)
        ),
        "tags": hashtags,
        "video_age_day": lifecycle["video_age_day"],
        "video_lifecycle_type": lifecycle["video_lifecycle_type"],
        "country": normalize_country(country),
        "raw_json": video,
    }