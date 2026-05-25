import re
from typing import Any, Dict, List, Optional
from html import unescape
from urllib.parse import unquote
from concurrent.futures import ThreadPoolExecutor
from utils.text_clean import (
    load_json_script, find_values_by_key, clean_tiktok_handle, coalesce,
    iter_nested_dicts
)
from utils.time_format import timestamp_to_date, timestamp_to_iso

def fetch_tiktok_profile_html(handle: str) -> str:
    """带UA和Referer的高保真网页请求器"""
    url = f"https://www.tiktok.com/@{handle}"
    headers = {
        "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "en-US,en;q=0.9",
        "cache-control": "no-cache",
        "pragma": "no-cache",
        "referer": "https://www.tiktok.com/",
        "user-agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0.0.0 Safari/537.36"
        ),
    }
    try:
        from curl_cffi import requests as curl_requests
        response = curl_requests.get(url, headers=headers, timeout=25, impersonate="chrome124")
        status_code = getattr(response, "status_code", 0)
        if status_code >= 400:
            raise RuntimeError(f"TikTok returned HTTP {status_code}")
        return str(response.text or "")
    except Exception as first_error:
        try:
            import requests
            response = requests.get(url, headers=headers, timeout=25)
            if response.status_code >= 400:
                raise RuntimeError(f"TikTok returned HTTP {response.status_code}")
            return response.text
        except Exception as second_error:
            raise RuntimeError(f"无法请求 TikTok 主页: {first_error}; fallback: {second_error}") from second_error

def profile_user_matches(user: Dict[str, Any], handle: str) -> bool:
    unique_id = clean_tiktok_handle(coalesce(user.get("uniqueId"), user.get("unique_id"), user.get("username")))
    return bool(unique_id) and unique_id.lower() == handle.lower()

def normalize_tiktok_author_payload(user: Dict[str, Any], stats: Dict[str, Any], handle: str) -> Dict[str, Any]:
    unique_id = coalesce(user.get("uniqueId"), user.get("unique_id"), user.get("username"), default=handle)
    account_id = coalesce(user.get("id"), user.get("uid"), user.get("userId"), default=unique_id)
    return {
        "uid": account_id,
        "secUid": coalesce(user.get("secUid"), user.get("sec_uid")),
        "uniqueId": unique_id,
        "username": unique_id,
        "nickname": coalesce(user.get("nickname"), user.get("nickName"), default=unique_id),
        "signature": coalesce(user.get("signature"), user.get("bioLink", {}).get("link") if isinstance(user.get("bioLink"), dict) else ""),
        "createTime": timestamp_to_iso(user.get("createTime")),
        "register": timestamp_to_iso(user.get("createTime")),
        "followerCount": coalesce(stats.get("followerCount"), stats.get("followers"), default=0),
        "followingCount": coalesce(stats.get("followingCount"), stats.get("following"), default=0),
        "heartCount": coalesce(stats.get("heartCount"), stats.get("diggCount"), stats.get("likes"), default=0),
        "videoCount": coalesce(stats.get("videoCount"), stats.get("videos"), default=0),
        "homepage": f"https://www.tiktok.com/@{unique_id}",
        "avatar": coalesce(user.get("avatarLarger"), user.get("avatarMedium"), user.get("avatarThumb")),
    }

def extract_tiktok_author(data: Any, handle: str) -> Dict[str, Any]:
    for module in find_values_by_key(data, "UserModule"):
        if not isinstance(module, dict):
            continue
        users = module.get("users")
        stats_by_id = module.get("stats")
        if not isinstance(users, dict):
            continue
        for user in users.values():
            if isinstance(user, dict) and profile_user_matches(user, handle):
                stats = {}
                if isinstance(stats_by_id, dict):
                    stats = stats_by_id.get(str(user.get("id")), {}) or stats_by_id.get(str(user.get("uniqueId")), {}) or {}
                return normalize_tiktok_author_payload(user, stats if isinstance(stats, dict) else {}, handle)

    for candidate in iter_nested_dicts(data):
        user_info = candidate.get("userInfo")
        if isinstance(user_info, dict):
            user = user_info.get("user")
            stats = user_info.get("stats")
            if isinstance(user, dict) and profile_user_matches(user, handle):
                return normalize_tiktok_author_payload(user, stats if isinstance(stats, dict) else {}, handle)

        user = candidate.get("user")
        stats = candidate.get("stats")
        if isinstance(user, dict) and profile_user_matches(user, handle):
            return normalize_tiktok_author_payload(user, stats if isinstance(stats, dict) else {}, handle)

    return {}

def tiktok_item_to_video_payload(item: Dict[str, Any], handle: str) -> Dict[str, Any]:
    from utils.text_clean import parse_product_ids
    item_id = str(coalesce(item.get("id"), item.get("itemId"), item.get("aweme_id"), default=""))
    stats = item.get("stats") if isinstance(item.get("stats"), dict) else {}
    stats_v2 = item.get("statsV2") if isinstance(item.get("statsV2"), dict) else {}
    video = item.get("video") if isinstance(item.get("video"), dict) else {}
    cover = coalesce(
        video.get("cover"),
        video.get("originCover"),
        video.get("dynamicCover"),
        item.get("cover"),
    )
    product_details: List[Dict[str, Any]] = []
    for key in ("anchors", "products", "productDetails"):
        value = item.get(key)
        if isinstance(value, list):
            product_details.extend(detail for detail in value if isinstance(detail, dict))
        elif isinstance(value, dict):
            product_details.append(value)
    product_ids: List[str] = []
    for detail in product_details:
        product_ids.extend(parse_product_ids(detail))
    product_ids = list(dict.fromkeys(product_ids))
    return {
        "video_id": item_id,
        "url": f"https://www.tiktok.com/@{handle}/video/{item_id}" if item_id else "",
        "title": coalesce(item.get("desc"), item.get("title")),
        "cover": cover,
        "duration": coalesce(video.get("duration"), item.get("duration"), default=0),
        "publish": timestamp_to_date(coalesce(item.get("createTime"), item.get("create_time"))),
        "playcount": coalesce(stats.get("playCount"), stats_v2.get("playCount"), default=0),
        "digg": coalesce(stats.get("diggCount"), stats_v2.get("diggCount"), default=0),
        "comment": coalesce(stats.get("commentCount"), stats_v2.get("commentCount"), default=0),
        "share": coalesce(stats.get("shareCount"), stats_v2.get("shareCount"), default=0),
        "collect": coalesce(stats.get("collectCount"), stats_v2.get("collectCount"), default=0),
        "attachedProductIds": product_ids,
        "productDetails": product_details,
        "raw": item,
    }

def looks_like_tiktok_item(value: Any) -> bool:
    if not isinstance(value, dict):
        return False
    has_id = value.get("id") or value.get("itemId") or value.get("aweme_id")
    return bool(has_id and ("desc" in value or "stats" in value or "video" in value))

def extract_tiktok_items(data: Any, handle: str, limit: int) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    seen: set[str] = set()

    def add_item(item: Any) -> None:
        if not looks_like_tiktok_item(item):
            return
        payload = tiktok_item_to_video_payload(item, handle)
        item_id = payload["video_id"]
        if item_id and item_id not in seen:
            seen.add(item_id)
            items.append(payload)

    for module in find_values_by_key(data, "ItemModule"):
        if isinstance(module, dict):
            for item in module.values():
                add_item(item)

    for key in ("itemList", "items", "list"):
        for value in find_values_by_key(data, key):
            if isinstance(value, list):
                for item in value:
                    add_item(item)
            elif isinstance(value, dict):
                for item in value.values():
                    add_item(item)

    for candidate in iter_nested_dicts(data):
        add_item(candidate)

    return items[:limit]

def extract_tiktok_items_from_html(html: str, handle: str, limit: int) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    seen: set[str] = set()
    for match in re.finditer(rf"/@{re.escape(handle)}/video/(\d+)", html, flags=re.IGNORECASE):
        video_id = match.group(1)
        if video_id in seen:
            continue
        seen.add(video_id)
        items.append(
            {
                "video_id": video_id,
                "url": f"https://www.tiktok.com/@{handle}/video/{video_id}",
                "title": "",
                "publish": "",
                "playcount": 0,
                "digg": 0,
                "comment": 0,
                "share": 0,
                "collect": 0,
                "attachedProductIds": [],
                "productDetails": [],
                "raw": {"source": "html_video_link"},
            }
        )
        if len(items) >= limit:
            break
    return items

def fetch_tiktok_post_items(author: Dict[str, Any], handle: str, limit: int) -> List[Dict[str, Any]]:
    sec_uid = str(author.get("secUid") or author.get("sec_uid") or "")
    user_id = str(author.get("uid") or author.get("id") or "")
    if not sec_uid:
        return []

    params = {
        "aid": "1988",
        "app_language": "en",
        "app_name": "tiktok_web",
        "browser_language": "en-US",
        "browser_name": "Mozilla",
        "browser_online": "true",
        "browser_platform": "Win32",
        "browser_version": "5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "channel": "tiktok_web",
        "cookie_enabled": "true",
        "count": str(min(max(limit, 1), 35)),
        "cursor": "0",
        "device_platform": "web_pc",
        "focus_state": "true",
        "from_page": "user",
        "history_len": "2",
        "is_fullscreen": "false",
        "is_page_visible": "true",
        "language": "en",
        "os": "windows",
        "referer": "",
        "region": "US",
        "screen_height": "1080",
        "screen_width": "1920",
        "secUid": sec_uid,
        "tz_name": "America/New_York",
        "webcast_language": "en",
    }
    if user_id:
        params["userId"] = user_id

    headers = {
        "accept": "application/json, text/plain, */*",
        "accept-language": "en-US,en;q=0.9",
        "referer": f"https://www.tiktok.com/@{handle}",
        "user-agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0.0.0 Safari/537.36"
        ),
    }
    url = "https://www.tiktok.com/api/post/item_list/"
    try:
        from curl_cffi import requests as curl_requests
        response = curl_requests.get(url, params=params, headers=headers, timeout=18, impersonate="chrome124")
        if getattr(response, "status_code", 0) >= 400:
            raise RuntimeError(f"post list HTTP {response.status_code}")
        payload = response.json()
    except Exception as first_error:
        try:
            import requests
            response = requests.get(url, params=params, headers=headers, timeout=18)
            if response.status_code >= 400:
                raise RuntimeError(f"post list HTTP {response.status_code}")
            payload = response.json()
        except Exception as second_error:
            raise RuntimeError(f"视频列表接口不可用: {first_error}; fallback: {second_error}") from second_error

    raw_items = payload.get("itemList") or payload.get("item_list") or payload.get("items") or []
    if not isinstance(raw_items, list):
        return []
    return [tiktok_item_to_video_payload(item, handle) for item in raw_items if isinstance(item, dict)][:limit]

def scrape_profile_builtin(handle: str, video_limit: int, include_raw: bool = False) -> Dict[str, Any]:
    html = fetch_tiktok_profile_html(handle)
    if not html or "tiktok" not in html.lower():
        raise RuntimeError("TikTok 主页响应为空或不是有效页面")

    data_sources = [
        data
        for data in (
            load_json_script(html, "SIGI_STATE"),
            load_json_script(html, "__UNIVERSAL_DATA_FOR_REHYDRATION__"),
            load_json_script(html, "__NEXT_DATA__"),
        )
        if data is not None
    ]
    if not data_sources:
        raise RuntimeError("TikTok 页面没有返回可解析的数据，可能被登录或风控页面拦截")

    author: Dict[str, Any] = {}
    videos: List[Dict[str, Any]] = []
    seen_videos: set[str] = set()
    for data in data_sources:
        if not author:
            author = extract_tiktok_author(data, handle)
        for video in extract_tiktok_items(data, handle, video_limit):
            video_id = video["video_id"]
            if video_id and video_id not in seen_videos:
                seen_videos.add(video_id)
                videos.append(video)
    if not videos:
        for video in extract_tiktok_items_from_html(html, handle, video_limit):
            video_id = video["video_id"]
            if video_id and video_id not in seen_videos:
                seen_videos.add(video_id)
                videos.append(video)
    post_list_error = ""
    if not videos and author:
        try:
            for video in fetch_tiktok_post_items(author, handle, video_limit):
                video_id = video["video_id"]
                if video_id and video_id not in seen_videos:
                    seen_videos.add(video_id)
                    videos.append(video)
        except Exception as exc:
            post_list_error = str(exc)

    if not author:
        raise RuntimeError("TikTok 页面已返回，但未找到账号资料，请检查账号是否存在或是否被限制访问")

    result: Dict[str, Any] = {
        "author": author,
        "videos": videos[:video_limit],
        "source": "builtin_tiktok_html",
    }
    if post_list_error:
        result["post_list_error"] = post_list_error
    if include_raw:
        result["raw_html_size"] = len(html)
    return result

def scrape_profiles_builtin(
    handles: List[str],
    video_limit: int,
    include_raw: bool,
    concurrency: int,
) -> List[Dict[str, Any]]:
    max_workers = max(1, min(concurrency, len(handles)))

    def scrape_one(handle: str) -> Dict[str, Any]:
        try:
            return scrape_profile_builtin(handle, video_limit, include_raw)
        except Exception as exc:
            return {
                "__crawl_error__": f"{type(exc).__name__}: {exc}",
                "__handle__": handle,
            }

    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        return list(executor.map(scrape_one, handles))