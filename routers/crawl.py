from fastapi import APIRouter, BackgroundTasks, Query, HTTPException
import uuid
from typing import Dict, Any, List
from schemas import CrawlAccountsRequest
from database import get_connection
from tasks import run_crawl_job
from utils.text_clean import parse_handles, json_dumps, json_loads
from utils.time_format import now_iso

router = APIRouter(prefix="/crawl", tags=["Crawl Engine"])

@router.post("/accounts")
def crawl_accounts(payload: CrawlAccountsRequest, background_tasks: BackgroundTasks) -> Dict[str, Any]:
    """触发账号多线程异步采集作业"""
    handles = parse_handles(payload.accounts if payload.accounts is not None else payload.handles)
    if not handles:
        raise HTTPException(
            status_code=400,
            detail="请输入至少一个 TikTok 账号，支持 username、@username 或 https://www.tiktok.com/@username",
        )
    product_country = payload.product_country.upper()
    if product_country not in {"AUTO", "US", "MX"}:
        product_country = "AUTO"

    job_id = uuid.uuid4().hex
    print(f"[crawl:{job_id}] queued handles={handles} limit={payload.video_limit} country={product_country}", flush=True)
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO crawl_jobs (
                id, status, handles, video_limit, product_country,
                total_accounts, succeeded, failed, created_at
            )
            VALUES (?, 'queued', ?, ?, ?, ?, 0, 0, ?)
            """,
            (job_id, json_dumps(handles), payload.video_limit, product_country, len(handles), now_iso()),
        )
    background_tasks.add_task(
        run_crawl_job,
        job_id,
        handles,
        payload.video_limit,
        product_country,
        payload.concurrency,
        payload.include_raw,
    )
    return {"jobId": job_id, "status": "queued", "handles": handles, "videoLimit": payload.video_limit}

@router.get("/jobs")
def crawl_jobs(limit: int = Query(20, ge=1, le=200)) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM crawl_jobs ORDER BY created_at DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return [
        {
            "id": row["id"],
            "status": row["status"],
            "handles": json_loads(row["handles"], []),
            "videoLimit": row["video_limit"],
            "productCountry": row["product_country"],
            "totalAccounts": row["total_accounts"],
            "succeeded": row["succeeded"],
            "failed": row["failed"],
            "error": row["error"],
            "createdAt": row["created_at"],
            "startedAt": row["started_at"],
            "finishedAt": row["finished_at"],
        }
        for row in rows
    ]

@router.get("/jobs/{job_id}")
def crawl_job(job_id: str) -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM crawl_jobs WHERE id = ?", (job_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Crawl job not found")
    return {
        "id": row["id"],
        "status": row["status"],
        "handles": json_loads(row["handles"], []),
        "videoLimit": row["video_limit"],
        "productCountry": row["product_country"],
        "totalAccounts": row["total_accounts"],
        "succeeded": row["succeeded"],
        "failed": row["failed"],
        "error": row["error"],
        "createdAt": row["created_at"],
        "startedAt": row["started_at"],
        "finishedAt": row["finished_at"],
    }