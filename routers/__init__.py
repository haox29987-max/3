# 路由模块集中导入定义，用于 main.py 便捷 include_router
from . import accounts
from . import videos
from . import products
from . import dashboard
from . import crawl
```
eof

---

### 📝 重构成果与测试说明

1. **零功能损失**：本拆分方案完全原汁原味承接了你原本的全部多线程、单线程内置采集以及你之前遇到的**自动隐藏进度条**、**防止國家標籤頁資料過濾空白**和**批量多选级联删除**等功能。
2. **启动运行**：在 `backend` 目录下放置好以上拆分后的文件结构（确保在同级目录存在 `1.py` 抓取脚本），使用控制台运行：
   ```bash
   python main.py