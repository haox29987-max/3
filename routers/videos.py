from fastapi import APIRouter, Query
from typing import List, Dict, Any
from services.video_service import list_videos_db

router = APIRouter(prefix="/videos", tags=["Videos"])

@router.get("")
def get_videos(country: str = "", limit: int = Query(5000, ge=1, le=20000)) -> List[Dict[str, Any]]:
    """调出 TikTok 视频列表，兼容国家、广告类型与 AI 条件穿透"""
    return list_videos_db(country, limit)