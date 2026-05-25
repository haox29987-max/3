import json
import re
from typing import Any, List
from urllib.parse import unquote
from html import unescape

def json_dumps(value: Any) -> str:
    """对对象进行序列化，支持中文字符集无损序列化"""
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))

def json_loads(value: Any, default: Any = None) -> Any:
    """安全的 JSON 反序列化机制"""
    if value in (None, ""):
        return default
    try:
        return json.loads(value)
    except Exception:
        return default

def as_int(value: Any, default: int = 0) -> int:
    """安全将文本或浮点转换为整数，自带过滤逗号千分位"""
    try:
        if value in (None, ""):
            return default
        return int(float(str(value).replace(",", "").strip()))
    except Exception:
        return default

def as_float(value: Any, default: float = 0.0) -> float:
    """安全将文本转换为浮点数，自带过滤逗号千分位"""
    try:
        if value in (None, ""):
            return default
        return float(str(value).replace(",", "").strip())
    except Exception:
        return default

def truthy(value: Any) -> bool:
    """判断多国多语意环境下的布尔真值"""
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return int(value) != 0
    text = str(value or "").strip().lower()
    return text in {"1", "true", "yes", "y", "on", "是", "有"} or text.startswith("\u662f") or text.startswith("\u93c4")

def coalesce(*values: Any, default: Any = "") -> Any:
    """防空置合并首选返回"""
    for value in values:
        if value not in (None, ""):
            return value
    return default

def normalize_country(value: Any) -> str:
    """强校验并约束支持的国家代码，空或其他返回空文本"""
    country = str(value or "").strip().upper()
    return country if country in {"US", "MX"} else ""

def scoped_entity_id(raw_id: Any, country: str) -> str:
    """增加作用域前缀，防止多国家下相同商品/作者主键冲突"""
    text = str(raw_id or "").strip()
    if not text:
        return ""
    text = re.sub(r"^(US|MX):", "", text, flags=re.IGNORECASE)
    country_code = normalize_country(country)
    return f"{country_code}:{text}" if country_code else text

def unscoped_entity_id(value: Any) -> str:
    """剥离国家编码前缀，高保证返回无作用域原始 ID"""
    return re.sub(r"^(US|MX):", "", str(value or ""), flags=re.IGNORECASE)

def parse_handle_from_url(url: str) -> str:
    """精确在复杂的 TikTok 主页链接中提取作者账号"""
    text = unquote(str(url or "")).strip()
    match = re.search(r"(?:^|[./])@([A-Za-z0-9._-]+)", text, flags=re.IGNORECASE)
    if match:
        return match.group(1)
    return ""

def clean_tiktok_handle(value: Any) -> str:
    """无损清洗输入框中混合录入的 TikTok @账号 或完整链条"""
    text = unescape(unquote(str(value or ""))).strip()
    if not text:
        return ""
    text = text.strip().strip("\"'`，,;；")
    text = text.rstrip("/").split("?", 1)[0].split("#", 1)[0]
    handle = parse_handle_from_url(text)
    if not handle and text.startswith("@"):
        handle = text[1:]
    if not handle:
        handle = text
    handle = handle.strip().strip("@").strip()
    if handle.lower() in {"https:", "http:", "www.tiktok.com", "tiktok.com"}:
        return ""
    return handle if re.fullmatch(r"[A-Za-z0-9._-]{2,64}", handle) else ""

def parse_video_id_from_url(url: str) -> str:
    """从 TikTok 视频播放地址中精确截取 18-19 位数字视频主键"""
    match = re.search(r"/video/(\d+)", url or "")
    return match.group(1) if match else ""

def parse_product_ids(value: Any) -> List[str]:
    """多态输入解析并提取至少 5 位长度的纯数字商品 PID 数组"""
    ids: List[str] = []
    if isinstance(value, list):
        for item in value:
            if isinstance(item, dict):
                candidate = value_by_key_fragments(
                    item,
                    "product_id",
                    "productid",
                    "pid",
                    "商品编号",
                    "商品id",
                    "鍟嗗搧",
                    default="",
                )
                ids.extend(parse_product_ids(candidate))
            else:
                ids.extend(parse_product_ids(item))
    elif isinstance(value, str):
        ids.extend(re.findall(r"\d{5,}", value))
    elif value not in (None, ""):
        ids.extend(re.findall(r"\d{5,}", str(value)))

    deduped: List[str] = []
    for product_id in ids:
        if product_id not in deduped:
            deduped.append(product_id)
    return deduped

def split_legacy_summary(value: Any) -> List[str]:
    """清洗合并的字段清单"""
    text = str(value or "").strip()
    if not text:
        return []
    parts = re.split(r"\s*\|\s*|\s*,\s*|\s*幕\s*|\s*，\s*|\s*;\s*|\s*；\s*", text)
    return [part.strip() for part in parts if part.strip()]

def value_by_key_fragments(data: Any, *fragments: str, default: Any = "") -> Any:
    """支持乱码和模糊多键查找"""
    if not isinstance(data, dict):
        return default
    lowered = [fragment.lower() for fragment in fragments if fragment]
    for key, value in data.items():
        key_text = str(key).lower()
        if any(fragment in key_text for fragment in lowered) or any(key_text in fragment for fragment in lowered):
            return value
    return default