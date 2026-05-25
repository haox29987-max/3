import React, { useEffect, useMemo } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, Users, PlaySquare, TrendingUp, Tags, AlertTriangle, Archive, FileText, Settings, Menu, RotateCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { CrawlService } from '@/services/api';

const navItems = [
  { icon: LayoutDashboard, label: '概览大盘', path: '/' },
  { icon: Users, label: '达人与账号', path: '/accounts' },
  { icon: Package, label: 'PID商品集', path: '/products' },
  { icon: PlaySquare, label: '视频监测', path: '/videos' },
  { icon: TrendingUp, label: '投流分析', path: '/ads' },
  { icon: Tags, label: '类目标签', path: '/categories' },
  { icon: AlertTriangle, label: '异常告警', path: '/alerts' },
  { icon: Archive, label: '数据快照', path: '/retention' },
  { icon: FileText, label: '自动报告', path: '/reports' },
  { icon: Settings, label: '系统维护', path: '/settings' },
];

export default function DashboardLayout() {
  const location = useLocation();
  const {
    isSidebarOpen,
    toggleSidebar,
    country,
    setCountry,
    activeCrawlJobId,
    activeCrawlJob,
    setActiveCrawlJob,
  } = useAppStore();

  useEffect(() => {
    if (!activeCrawlJobId) return;

    let cancelled = false;
    let terminal = false;
    let lastJob = activeCrawlJob;

    const loadJob = async () => {
      try {
        const job = await CrawlService.getJob(activeCrawlJobId);
        if (cancelled) return;
        lastJob = job;
        setActiveCrawlJob(job);
        terminal = job.status === 'completed' || job.status === 'failed';
      } catch (error) {
        if (!cancelled) {
          setActiveCrawlJob(lastJob ? {
            ...lastJob,
            status: 'failed',
            error: error instanceof Error ? error.message : String(error),
          } : null);
        }
        terminal = true;
      }
    };

    loadJob();
    const timer = window.setInterval(() => {
      if (terminal) {
        window.clearInterval(timer);
        return;
      }
      loadJob();
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeCrawlJobId, setActiveCrawlJob]);

  const crawlProgressPercent = useMemo(() => {
    if (!activeCrawlJob) return 0;
    const total = activeCrawlJob.totalAccounts || activeCrawlJob.handles.length || 1;
    const done = activeCrawlJob.succeeded + activeCrawlJob.failed;
    return Math.min(100, Math.round((done / total) * 100));
  }, [activeCrawlJob]);

  const showCrawlProgress = activeCrawlJob && activeCrawlJob.productCountry === country;
  const done = activeCrawlJob ? activeCrawlJob.succeeded + activeCrawlJob.failed : 0;
  const total = activeCrawlJob ? activeCrawlJob.totalAccounts || activeCrawlJob.handles.length || 1 : 1;

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex font-sans">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 bg-[#F3F2EE] border-r border-[#E5E3D8] transition-all duration-300 ease-in-out flex flex-col",
          isSidebarOpen ? "w-64" : "w-16"
        )}
      >
        <div className="h-16 flex items-center px-4 shrink-0 border-b border-transparent">
          <button onClick={toggleSidebar} className="p-1.5 rounded-md hover:bg-[#EAE9E4] text-[#888888] hover:text-[#111111] transition-colors">
            <Menu className="w-5 h-5" />
          </button>
          {isSidebarOpen && <span className="ml-3 font-sans text-lg font-bold text-[#111111] tracking-tight whitespace-nowrap">DataHub</span>}
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center px-3 py-2.5 rounded-xl transition-all group",
                  isActive
                    ? "bg-[#EAE9E4] text-[#111111] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                    : "text-[#666666] hover:bg-[#EAE9E4]/60 hover:text-[#111111]"
                )}
                title={!isSidebarOpen ? item.label : undefined}
              >
                <Icon className={cn("w-[18px] h-[18px] shrink-0", isActive ? "text-[#111111]" : "text-[#888888] group-hover:text-[#111111]")} />
                {isSidebarOpen && <span className="ml-3 text-[14px]">{item.label}</span>}
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main
        className={cn(
          "flex-1 transition-all duration-300 ease-in-out min-w-0 flex flex-col bg-[#FAF9F6]",
          isSidebarOpen ? "ml-64" : "ml-16"
        )}
      >
        {/* Top Header Bar for Global Context */}
        <header className="h-16 px-8 border-b border-[#E5E3D8]/60 bg-white/60 backdrop-blur-md flex items-center justify-between sticky top-0 z-40 shadow-3xs">
          <div className="flex items-center space-x-2 min-w-0">
            <span className="text-xs font-bold text-slate-400 font-sans tracking-wide uppercase">当前视角:</span>
            <span className="px-3 py-1 text-xs font-bold font-sans bg-[#F5F4F0] text-[#111111] border border-[#E5E3D8] rounded-full shadow-3xs flex items-center gap-1.5 animate-none">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {country === 'US' ? '🇺🇸 美国 (US)' : '🇲🇽 墨西哥 (MX)'}
            </span>
            {showCrawlProgress && (
              <div className="hidden md:flex items-center gap-2 min-w-[280px] max-w-[420px] px-3 py-1.5 bg-white border border-[#E5E3D8] rounded-xl shadow-3xs">
                <RotateCw className={cn("w-3.5 h-3.5 text-[#475569] shrink-0", activeCrawlJob.status === 'running' && "animate-spin")} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#111111] whitespace-nowrap">抓取 {activeCrawlJob.productCountry}</span>
                    <span className="text-xs font-mono text-slate-500">{done}/{total}</span>
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={cn(
                          "h-full transition-all",
                          activeCrawlJob.status === 'failed' ? "bg-rose-500" :
                          activeCrawlJob.status === 'completed' ? "bg-emerald-500" :
                          "bg-[#475569]"
                        )}
                        style={{ width: `${crawlProgressPercent}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-600">{crawlProgressPercent}%</span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {activeCrawlJob.handles.join(', ')}
                    {activeCrawlJob.error ? ` | ${activeCrawlJob.error}` : ''}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-[#666666]">分析区域</span>
            <div className="flex items-center bg-[#F3F2EE] border border-[#E5E3D8] rounded-xl p-0.5 shadow-3xs">
              <button
                onClick={() => setCountry('US')}
                className={cn(
                  "px-3 py-1 text-xs font-bold rounded-lg transition-all",
                  country === 'US'
                    ? "bg-white text-[#111111] shadow-3xs border border-[#E5E3D8]/10"
                    : "text-[#888888] hover:text-[#111111]"
                )}
              >
                🇺🇸 美国
              </button>
              <button
                onClick={() => setCountry('MX')}
                className={cn(
                  "px-3 py-1 text-xs font-bold rounded-lg transition-all",
                  country === 'MX'
                    ? "bg-white text-[#111111] shadow-3xs border border-[#E5E3D8]/10"
                    : "text-[#888888] hover:text-[#111111]"
                )}
              >
                🇲🇽 墨西哥
              </button>
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
