from fastapi import APIRouter
from typing import List, Dict, Any
from services.product_service import list_products_db, list_categories_db

router = APIRouter(tags=["Products"])

@router.get("/products")
def get_products(country: str = "") -> List[Dict[str, Any]]:
    """调出带货 PID 商品大集"""
    return list_products_db(country)

@router.get("/categories")
def get_categories(country: str = "") -> List[Dict[str, Any]]:
    """根据类目与短视频关联进行多维度类目穿透与 AI/AD 占比输出"""
    return list_categories_db(country)