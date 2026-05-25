import threading
import importlib.util
import sys
import traceback
from typing import Any, List, Dict
from config import LEGACY_SCRAPER_PATH
from database import get_connection
from utils.time_format import now_iso
from utils.text_clean import json_dumps
from scraper.engine_builtin import scrape_profiles_builtin, extract_tiktok_author
from scraper.normalizer import adapt_legacy_scrape_result, find_author_payload
from services.account_service import store_scrape_result

_scraper_module: Any = None
_scraper_lock = threading.Lock()

def load_scraper_module() -> Any:
    """安全的动态加载 1.py 外部多线程抓取脚本"""
    global _scraper_module
    with _scraper_lock:
        if _scraper_module is not None:
            return _scraper_module
        if not LEGACY_SCRAPER_PATH.exists():
            raise RuntimeError(f"Scraper script not found: {LEGACY_SCRAPER_PATH}")
        spec = importlib.util.spec_from_file_location("legacy_tiktok_scraper", LEGACY_SCRAPER_PATH)
        if spec is None or spec.loader is None:
            raise RuntimeError("Failed to load scraper script")
        module = importlib.util.module_from_spec(spec)
        sys.modules["legacy_tiktok_scraper"] = module
        spec.loader.exec_module(module)
        _scraper_module = module
        return module

def update_job(job_id: str, **fields: Any) -> None:
    if not fields:
        return
    assignments = ", ".join(f"{key} = ?" for key in fields)
    values = list(fields.values())
    values.append(job_id)
    with get_connection() as conn:
        conn.execute(f"UPDATE crawl_jobs SET {assignments} WHERE id = ?", values)

def store_scrape_result_wrapper(result: Dict[str, Any], fallback_handle: str, country: str) -> int:
    from services.account_service import upsert_account, recalculate_account_ratios
    from services.video_service import upsert_video
    from services.product_service import upsert_products_from_video
    from scraper.normalizer import normalize_account, normalize_video, find_video_payloads

    result = adapt_legacy_scrape_result(result, fallback_handle)
    account = normalize_account(result, fallback_handle, country)
    with get_connection() as conn:
        upsert_account(conn, account)

        videos = find_video_payloads(result)
        stored_videos = 0
        for video_payload in videos:
            video = normalize_video(video_payload, account["id"], account["username"], country)
            upsert_video(conn, video)
            upsert_products_from_video(conn, video)
            stored_videos += 1
        recalculate_account_ratios(conn, account["id"])
    return stored_videos

def run_crawl_job(
    job_id: str,
    handles: List[str],
    video_limit: int,
    product_country: str,
    concurrency: int,
    include_raw: bool
) -> None:
    """异步大盘/达人多线程流任务控制器"""
    print(f"[crawl:{job_id}] started handles={len(handles)} limit={video_limit} country={product_country}", flush=True)
    update_job(job_id, status="running", started_at=now_iso())
    succeeded = 0
    failed = 0
    error_messages: List[str] = []
    try:
        if LEGACY_SCRAPER_PATH.exists():
            scraper = load_scraper_module()
            results = scraper.scrape_profiles(
                handles,
                video_limit=video_limit,
                include_raw=include_raw,
                verbose=False,
                concurrency=concurrency,
                fetch_product_info=True,
                product_country=product_country,
            )
        else:
            print(f"[crawl:{job_id}] legacy scraper missing, using builtin TikTok HTML parser", flush=True)
            results = scrape_profiles_builtin(
                handles,
                video_limit=video_limit,
                include_raw=include_raw,
                concurrency=concurrency,
            )
        
        for index, result in enumerate(results):
            fallback_handle = handles[index] if index < len(handles) else ""
            try:
                crawl_error = result.get("__crawl_error__") if isinstance(result, dict) else ""
                if crawl_error:
                    failed += 1
                    error_messages.append(f"{fallback_handle}: {crawl_error}")
                    continue
                
                if isinstance(result, dict) and result.get("错误信息"):
                    failed += 1
                    error_messages.append(f"{fallback_handle}: {result.get('错误信息')}")
                    continue

                stored_videos = store_scrape_result_wrapper(result, fallback_handle, product_country)
                if find_author_payload(result) and stored_videos == 0:
                    reason = result.get("post_list_error") if isinstance(result, dict) else ""
                    suffix = f"；视频列表接口错误：{reason}" if reason else ""
                    error_messages.append(f"{fallback_handle}: 账号资料已入库，但 TikTok 页面没有返回可解析的视频列表{suffix}")
                
                succeeded += 1
            except Exception as exc:
                failed += 1
                error_messages.append(f"{fallback_handle}: {type(exc).__name__}: {exc}")
        
        status = "failed" if succeeded == 0 and failed else "completed"
        update_job(
            job_id,
            status=status,
            succeeded=succeeded,
            failed=failed,
            error="\n".join(error_messages)[:4000],
            finished_at=now_iso(),
        )
        print(f"[crawl:{job_id}] {status} succeeded={succeeded} failed={failed}", flush=True)
    except Exception as exc:
        print(f"[crawl:{job_id}] failed {type(exc).__name__}: {exc}", flush=True)
        update_job(
            job_id,
            status="failed",
            failed=len(handles),
            error=f"{type(exc).__name__}: {exc}\n{traceback.format_exc()[-3000:]}",
            finished_at=now_iso(),
        )