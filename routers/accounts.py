from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from services.account_service import list_accounts_db, batch_delete_accounts_db
from schemas import BatchDeleteAccountsRequest

router = APIRouter(prefix="/accounts", tags=["Accounts"])

@router.get("")
def get_accounts(country: str = "") -> List[Dict[str, Any]]:
    """拉取账号列表，完美兼顾多国家标签页展示，避免因 AUTO 模式空国家而出现的假数据丢失现象"""
    return list_accounts_db(country)

@router.post("/batch-delete")
def batch_delete_accounts(payload: BatchDeleteAccountsRequest) -> Dict[str, Any]:
    """批量物理擦除，保障级联擦除无损落库"""
    deleted = batch_delete_accounts_db(payload.account_ids)
    return {"ok": True, "deleted_count": deleted}