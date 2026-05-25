from pydantic import BaseModel, Field
from typing import Any, List

class CrawlAccountsRequest(BaseModel):
    """请求异步账号多线程抓取的规格验证类"""
    accounts: Any = Field(default=None, description="输入账号文本、单账号或多个账号组成的数组")
    handles: Any = Field(default=None, description="同 accounts，别名属性")
    video_limit: int = Field(default=50, ge=1, le=500)
    product_country: str = Field(default="AUTO")
    concurrency: int = Field(default=5, ge=1, le=20)
    include_raw: bool = False

class BatchDeleteAccountsRequest(BaseModel):
    """批量物理删除账号的规格类"""
    account_ids: List[str] = Field(..., description="需要物理深度擦除的作者主键账号 ID 数组")