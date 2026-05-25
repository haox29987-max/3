from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from utils.time_format import now_iso
from config import DATABASE_PATH

# 引入独立路由子模块
from routers import accounts, videos, products, dashboard, crawl

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 容器启动时初始化物理 SQLite 结构
    init_db()
    yield

app = FastAPI(title="TikTok DataHub API", version="1.0.0", lifespan=lifespan)

# CORS 跨域安全网关机制
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://0.0.0.0:3000",
        "http://localhost:18651",
        "http://127.0.0.1:18651",
        "http://0.0.0.0:18651",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 集中化组装挂载子版块路由
app.include_router(accounts.router, prefix="/api")
app.include_router(videos.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(crawl.router, prefix="/api")

@app.get("/api/health", tags=["System"])
def health():
    """轻量级健康检测探针"""
    return {"ok": True, "database": str(DATABASE_PATH), "time": now_iso()}

if __name__ == "__main__":
    import uvicorn
    init_db()
    uvicorn.run("main:app", host="0.0.0.0", port=18650, reload=False)