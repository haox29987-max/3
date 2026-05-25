from datetime import datetime, date, timedelta
from typing import Optional, Any

def now_iso() -> str:
    """获取当前时区的 ISO 标准时间文本"""
    return datetime.now().astimezone().isoformat(timespec="seconds")

def today_str() -> str:
    """获取当前年月日标准文本"""
    return datetime.now().date().isoformat()

def timestamp_to_date(value: Any) -> str:
    """将时间戳转换成标准 YYYY-MM-DD 格式"""
    try:
        number = float(str(value))
    except Exception:
        return ""
    if number > 10_000_000_000:
        number = number / 1000
    try:
        return datetime.fromtimestamp(number).date().isoformat()
    except Exception:
        return ""

def timestamp_to_iso(value: Any) -> str:
    """将时间戳转换为 ISO 标准时间"""
    try:
        number = float(str(value))
    except Exception:
        return ""
    if number > 10_000_000_000:
        number = number / 1000
    try:
        return datetime.fromtimestamp(number).date().isoformat()
    except Exception:
        return ""

def parse_date_text(value: Any) -> Optional[date]:
    """尝试将多元字符串日期安全拆解为标准的 Date 实例对象，失败则放行返回 None"""
    text = str(value or "").strip()
    if not text:
        return None
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00")).date()
    except Exception:
        pass
    try:
        return datetime.strptime(text[:10], "%Y-%m-%d").date()
    except Exception:
        return None