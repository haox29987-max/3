import React, { useEffect, useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Search, ExternalLink, Calendar, Heart, FileText, ChevronDown, ChevronUp, Copy, CheckCircle, TrendingUp, ArrowUp, ArrowDown, ArrowUpDown, UserPlus, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { AccountService, VideoService, ProductService } from '@/services/api';
import { Account, Video, Product } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { PaginationJump } from '@/components/ui/pagination-jump';
import { CustomSelect } from '@/components/ui/custom-select';
import { cn } from '@/lib/utils';

export default function AccountsPage() {
  const { country, activeCrawlJob, setActiveCrawlJob, setActiveCrawlJobId } = useAppStore();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('所有类目');
  const [selectedAiFilter, setSelectedAiFilter] = useState('ALL');
  const [selectedDateFilter, setSelectedDateFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  // 批量选择与删除关联状态
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // 页面分页
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // 排序控制
  const [sortField, setSortField] = useState<'followers' | 'baseTrend' | 'over10kCount' | 'over100kCount' | 'over1mCount' | 'adVideoRatio' | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);

  // 进度条自动隐藏核心逻辑：当检测到全局任务完成状态时，自动隐藏进度条
  useEffect(() => {
    if (activeCrawlJob && (activeCrawlJob.status === 'completed' || activeCrawlJob.status === 'failed')) {
      const timer = setTimeout(() => {
        setActiveCrawlJob(null);
        setActiveCrawlJobId(null);
      }, 4000); // 留存4秒向用户展示最终成功/失败数据，随后彻底自动淡出
      return () => clearTimeout(timer);
    }
  }, [activeCrawlJob, setActiveCrawlJob, setActiveCrawlJobId]);

  const handleSort = (field: 'followers' | 'baseTrend' | 'over10kCount' | 'over100kCount' | 'over1mCount' | 'adVideoRatio') => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const renderSortIcon = (field: 'followers' | 'baseTrend' | 'over10kCount' | 'over100kCount' | 'over1mCount' | 'adVideoRatio') => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0 animate-none" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-600 font-extrabold shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-600 font-extrabold shrink-0" />
    );
  };

  const fetchAllData = () => {
    Promise.all([
      AccountService.getAccounts(country),
      VideoService.getVideos(country),
      ProductService.getProducts(country)
    ]).then(([accountsData, videosData, productsData]) => {
      setAccounts(accountsData);
      setVideos(videosData);
      setProducts(productsData);
    });
  };

  useEffect(() => {
    fetchAllData();
    setSelectedIds([]);
  }, [country]);

  // 级联处理达人与视频聚合指标
  const processedAccounts = useMemo(() => {
    const today = new Date('2026-05-25T06:25:26Z').getTime();
    const isDateLimited = selectedDateFilter !== 'ALL';
    const limitDays = isDateLimited ? parseInt(selectedDateFilter, 10) : 0;
    const cutoffTime = today - (limitDays * 24 * 60 * 60 * 1000);

    return accounts.map(account => {
      const accountVideos = videos.filter(v => {
        if (v.accountId !== account.id) return false;
        if (!isDateLimited) return true;
        const vTime = new Date(v.publishDate || v.publishTime).getTime();
        return vTime >= cutoffTime;
      });
      
      const categoryCounts: Record<string, number> = {};
      accountVideos.forEach(v => {
        const cat = v.videoMajorCategory || v.productCategoriesSummary;
        if (cat) {
          categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
        }
      });
      
      let topCategory = '';
      let maxCount = 0;
      Object.entries(categoryCounts).forEach(([cat, count]) => {
        if (count > maxCount) {
          maxCount = count;
          topCategory = cat;
        }
      });
      
      if (!topCategory) {
        topCategory = '未分类';
      }

      const over10kCount = accountVideos.filter(v => {
        const pCount = v.playCount || v.views || 0;
        return pCount >= 10000 && pCount < 100000;
      }).length;

      const over100kCount = accountVideos.filter(v => {
        const pCount = v.playCount || v.views || 0;
        return pCount >= 100000 && pCount < 1000000;
      }).length;

      const over1mCount = accountVideos.filter(v => {
        const pCount = v.playCount || v.views || 0;
        return pCount >= 1000000;
      }).length;

      const totalGrowth = accountVideos.reduce((sum, v) => sum + (v.views3dGrowth || 0), 0);
      const baseTrend = accountVideos.length > 0 ? totalGrowth / accountVideos.length : 0;
      const isPositive = baseTrend >= 0;
      const formattedTrend = `${isPositive ? '+' : ''}${baseTrend.toFixed(1)}%`;

      const dates = new Set(accountVideos.map(v => v.publishDate).filter(Boolean));
      const dailyVideoCount = dates.size > 0 ? Number((accountVideos.length / dates.size).toFixed(1)) : 0;

      const totalVideosCount = accountVideos.length;
      const adVideoCount = accountVideos.filter(v => v.isAd).length;
      const adVideoRatio = totalVideosCount > 0 ? adVideoCount / totalVideosCount : 0;

      const promotedProductIds = Array.from(new Set(
        accountVideos.map(v => v.productId).filter(Boolean)
      ));
      const promotedProducts = products.filter(p => promotedProductIds.includes(p.id));
      let sCount = 0;
      let aCount = 0;
      let bCount = 0;
      let cCount = 0;

      promotedProducts.forEach(p => {
        let level: 'S' | 'A' | 'B' | 'C' = 'C';
        if (p.growthRate3d >= 150 && p.growthRate7d >= 180) {
          level = 'S';
        } else if (p.growthRate3d >= 80 && p.growthRate7d >= 100) {
          level = 'A';
        } else if (p.growthRate3d >= 40 && p.growthRate7d >= 50) {
          level = 'B';
        }
        
        if (level === 'S') sCount++;
        else if (level === 'A') aCount++;
        else if (level === 'B') bCount++;
        else cCount++;
      });

      return {
        ...account,
        calculatedCategory: topCategory,
        over10kCount,
        over100kCount,
        over1mCount,
        formattedTrend,
        isTrendPositive: isPositive,
        dailyVideoCount,
        baseTrend,
        adVideoRatio,
        adVideoCount,
        totalVideosCount,
        sCount,
        aCount,
        bCount,
        cCount
      };
    });
  }, [accounts, videos, products, selectedDateFilter]);

  const categoryFilters = useMemo(() => {
    const cats = new Set<string>();
    processedAccounts.forEach(a => {
      if (a.calculatedCategory) {
        cats.add(a.calculatedCategory);
      }
    });
    return ['所有类目', ...Array.from(cats)].map(c => ({ value: c, label: c }));
  }, [processedAccounts]);

  const aiRealFilters = [
    { value: 'ALL', label: '所有内容结构' },
    { value: 'AI', label: 'AI视频为主' },
    { value: 'REAL', label: '实拍视频为主' }
  ];

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return processedAccounts.filter(a => {
      const matchesSearch = !q ? true : (
        a.nickname.toLowerCase().includes(q) || 
        a.username.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.secUid.toLowerCase().includes(q) ||
        (a.signature && a.signature.toLowerCase().includes(q))
      );
      const matchesCategory = selectedCategory === '所有类目' || a.calculatedCategory === selectedCategory;
      const matchesAiFilter = selectedAiFilter === 'ALL' || (
        selectedAiFilter === 'AI' ? a.aiContentRatio >= 0.5 : a.realContentRatio >= 0.5
      );
      return matchesSearch && matchesCategory && matchesAiFilter;
    });
  }, [processedAccounts, search, selectedCategory, selectedAiFilter]);

  const sortedData = useMemo(() => {
    if (!sortField || !sortOrder) return filteredData;

    return [...filteredData].sort((a, b) => {
      let valA = a[sortField] ?? 0;
      let valB = b[sortField] ?? 0;

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortField, sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
    setExpandedId(null);
    setSelectedIds([]);
  }, [search, selectedCategory, selectedAiFilter, selectedDateFilter, sortField, sortOrder]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'm';
    if (num >= 10000) return (num / 10000).toFixed(1) + 'w';
    return num.toLocaleString('zh-CN');
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopyStatus(`${label}_${text}`);
    setTimeout(() => setCopyStatus(null), 1500);
  };

  // 多选与一键多选控制机制
  const handleSelectId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllCurrentPage = () => {
    const pageIds = paginatedData.map(item => item.id);
    const allSelected = pageIds.every(id => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  // 执行后端物理批量删除
  const handleConfirmBatchDelete = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch('http://127.0.0.1:18650/api/accounts/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_ids: selectedIds })
      });
      if (!response.ok) {
        throw new Error('批量物理清除失败');
      }
      setSelectedIds([]);
      setIsDeleteModalOpen(false);
      fetchAllData(); // 实时刷新无损展现
    } catch (error) {
      alert(error instanceof Error ? error.message : '删除出错');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">达人号池与动态库</h1>
          </div>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl font-sans">
            监控并追踪TikTok高阶带货达人的粉丝波动、注册属性、原创度、与视频发布活跃指标
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 w-full sm:w-auto">
          <AnimatePresence>
            {selectedIds.length > 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.95, x: 10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95, x: 10 }}
                type="button"
                onClick={() => setIsDeleteModalOpen(true)}
                className="px-4 py-2.5 bg-rose-50 text-rose-600 hover:bg-rose-100/80 border border-rose-200 rounded-xl text-sm font-bold shadow-3xs flex items-center gap-2 transition-all cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                批量物理删除 ({selectedIds.length})
              </motion.button>
            )}
          </AnimatePresence>
          <div className="w-full sm:w-44">
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categoryFilters}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-3xs text-sm font-semibold text-slate-700"
            />
          </div>
          <div className="w-full sm:w-44">
            <CustomSelect
              value={selectedAiFilter}
              onChange={setSelectedAiFilter}
              options={aiRealFilters}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-3xs text-sm font-semibold text-slate-700"
            />
          </div>
          <div className="w-full sm:w-44">
            <CustomSelect
              value={selectedDateFilter}
              onChange={setSelectedDateFilter}
              options={[
                { value: 'ALL', label: '所有带货时间' },
                { value: '3', label: '最近 3 天带货' },
                { value: '7', label: '最近 7 天带货' },
                { value: '15', label: '最近 15 天带货' },
                { value: '30', label: '最近 30 天带货' }
              ]}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-3xs text-sm font-semibold text-slate-700"
            />
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#666666]" />
            <Input 
              placeholder="搜索昵称、账号、ID 或 secUid..." 
              className="pl-9 w-full bg-white border-[#E5E5E5] focus-visible:ring-[#111111] rounded-xl h-[42px] text-sm shadow-3xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8]">
                  <TableHead className="py-4 px-6 text-sm w-[60px] text-center">
                    <input 
                      type="checkbox"
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                      checked={paginatedData.length > 0 && paginatedData.map(i => i.id).every(id => selectedIds.includes(id))}
                      onChange={handleSelectAllCurrentPage}
                    />
                  </TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 px-2 text-sm w-[240px]">达人昵称 / 账号</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm w-[160px] whitespace-nowrap">账号类目</TableHead>
                  <TableHead className="py-4 text-sm text-right w-[160px] pr-8">
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={() => handleSort('followers')}
                        className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group text-right"
                      >
                        粉丝总量
                        {renderSortIcon('followers')}
                      </button>
                    </div>
                  </TableHead>
                  <TableHead className="py-4 text-sm text-right w-[210px] pr-8 whitespace-nowrap">
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={() => handleSort('baseTrend')}
                        className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group whitespace-nowrap"
                      >
                        近期播放趋势比
                        {renderSortIcon('baseTrend')}
                      </button>
                    </div>
                  </TableHead>
                  <TableHead className="py-4 text-sm text-right w-[130px] pr-4 whitespace-nowrap">
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={() => handleSort('over10kCount')}
                        className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group text-right whitespace-nowrap"
                      >
                        万播 (1-10万)
                        {renderSortIcon('over10kCount')}
                      </button>
                    </div>
                  </TableHead>
                  <TableHead className="py-4 text-sm text-right w-[130px] pr-4 whitespace-nowrap">
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={() => handleSort('over100kCount')}
                        className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group text-right whitespace-nowrap"
                      >
                        十万播 (10-100万)
                        {renderSortIcon('over100kCount')}
                      </button>
                    </div>
                  </TableHead>
                  <TableHead className="py-4 text-sm text-right w-[130px] pr-4 whitespace-nowrap">
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={() => handleSort('over1mCount')}
                        className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group text-right whitespace-nowrap"
                      >
                        百万播 (100万+)
                        {renderSortIcon('over1mCount')}
                      </button>
                    </div>
                  </TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm text-center w-[110px] px-6">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#E5E3D8]/60">
                {paginatedData.map((account) => {
                  const isExpanded = expandedId === account.id;
                  const isChecked = selectedIds.includes(account.id);
                  return (
                    <React.Fragment key={account.id}>
                      <TableRow 
                        onClick={() => setExpandedId(isExpanded ? null : account.id)}
                        className={`cursor-pointer transition-colors ${isExpanded ? 'bg-[#FAFAF8]' : 'hover:bg-[#FAFAF8]'}`}
                      >
                        <TableCell className="py-5 px-6 text-center" onClick={(e) => handleSelectId(account.id, e)}>
                          <input 
                            type="checkbox"
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                            checked={isChecked}
                            onChange={() => {}} 
                          />
                        </TableCell>
                        <TableCell className="py-5 px-2">
                          <div className="flex items-center gap-3">
                            <img 
                              src={account.avatar} 
                              alt="avatar" 
                              className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200" 
                              referrerPolicy="no-referrer" 
                            />
                            <div className="flex flex-col max-w-[180px]">
                              <span className="font-bold text-slate-950 flex items-center text-base truncate">
                                {account.nickname}
                              </span>
                              <span className="text-sm text-slate-400 font-medium font-sans truncate">@{account.username}</span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-5 whitespace-nowrap">
                          <span className="inline-flex items-center px-3 py-1 bg-slate-100 hover:bg-slate-200/60 border border-[#E5E3D8] text-slate-800 font-bold rounded-xl text-xs transition-colors whitespace-nowrap">
                            {account.calculatedCategory}
                          </span>
                        </TableCell>

                        <TableCell className="py-5 text-right pr-8 font-sans font-extrabold text-slate-950">
                          <span className="text-base font-extrabold font-sans">
                            {formatNumber(account.followers)}
                          </span>
                        </TableCell>

                        <TableCell className="py-5 text-right pr-8 font-sans whitespace-nowrap">
                          <span className={cn(
                            "text-base font-extrabold flex items-center justify-end gap-1 font-sans whitespace-nowrap",
                            account.isTrendPositive ? "text-emerald-600" : "text-rose-600"
                          )}>
                            {account.isTrendPositive ? <ArrowUp className="w-3.5 h-3.5 shrink-0" /> : <ArrowDown className="w-3.5 h-3.5 shrink-0" />}
                            {account.formattedTrend}
                          </span>
                        </TableCell>

                        <TableCell className="py-5 text-right pr-4 font-sans font-semibold text-orange-600 whitespace-nowrap">
                          <span className="text-base font-extrabold font-sans whitespace-nowrap">
                            {account.over10kCount} <span className="text-slate-400 text-xs font-semibold font-sans">个</span>
                          </span>
                        </TableCell>

                        <TableCell className="py-5 text-right pr-4 font-sans font-semibold text-indigo-600 whitespace-nowrap">
                          <span className="text-base font-extrabold font-sans whitespace-nowrap">
                            {account.over100kCount} <span className="text-slate-400 text-xs font-semibold font-sans">个</span>
                          </span>
                        </TableCell>

                        <TableCell className="py-5 text-right pr-4 font-sans font-semibold text-emerald-600 whitespace-nowrap">
                          <span className="text-base font-extrabold font-sans whitespace-nowrap">
                            {account.over1mCount} <span className="text-slate-400 text-xs font-semibold font-sans">个</span>
                          </span>
                        </TableCell>

                        <TableCell className="py-5 text-center px-6" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center space-x-2">
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : account.id)}
                              className="p-2 hover:bg-slate-200/50 rounded-lg text-[#555555] transition-colors cursor-pointer"
                              title="展开详细属性"
                            >
                              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                            </button>
                            <a 
                              href={account.homepageUrl} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="p-2 hover:bg-slate-200/50 rounded-lg text-blue-600 transition-colors"
                              title="访问达人TikTok主页"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          </div>
                        </TableCell>
                      </TableRow>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <TableRow className="bg-[#FAFAF8]/80 hover:bg-[#FAFAF8]/80">
                            <TableCell colSpan={9} className="p-0 border-t border-[#E5DBC5]/60">
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="px-6 py-5.5 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-[#444444]">
                                  <div className="space-y-4.5 border-r border-[#E5DBC5]/40 pr-6">
                                    <div className="text-sm font-bold text-[#111111] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                                      达人核心身份 ID 信息
                                    </div>
                                    <div className="space-y-3">
                                      <div>
                                        <div className="text-xs text-[#666666] font-semibold">TikTok 账号 handle</div>
                                        <div className="font-sans text-xs font-bold text-slate-900 mt-1 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-[#E5E3D8] shadow-3xs">
                                          <span>@{account.username}</span>
                                          <button 
                                            onClick={() => handleCopy(account.username, 'handle')}
                                            className="text-slate-400 hover:text-slate-600 transition-colors p-0.5"
                                          >
                                            {copyStatus === `handle_${account.username}` ? (
                                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="w-3.5 h-3.5" />
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-[#666666] font-semibold">TikTok 用户 UID</div>
                                        <div className="font-sans text-xs text-slate-900 mt-1 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-[#E5E3D8] shadow-3xs">
                                          <span className="truncate mr-2">{account.id}</span>
                                          <button 
                                            onClick={() => handleCopy(account.id, 'id')}
                                            className="text-slate-400 hover:text-slate-600 transition-colors shrink-0 p-0.5"
                                          >
                                            {copyStatus === `id_${account.id}` ? (
                                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="w-3.5 h-3.5" />
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-[#666666] font-semibold">TikTok secUid 属性</div>
                                        <div className="font-sans text-xs text-slate-500 mt-1 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-[#E5E3D8] shadow-3xs">
                                          <span className="truncate mr-4" title={account.secUid}>{account.secUid}</span>
                                          <button 
                                            onClick={() => handleCopy(account.secUid, 'secuid')}
                                            className="text-slate-400 hover:text-slate-600 transition-colors shrink-0 p-0.5"
                                          >
                                            {copyStatus === `secuid_${account.secUid}` ? (
                                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                            ) : (
                                              <Copy className="w-3.5 h-3.5" />
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-[#666666] font-semibold">注册时间</div>
                                        <div className="font-sans text-xs font-bold text-slate-900 mt-1 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-[#E5E3D8] shadow-3xs">
                                          <span className="flex items-center gap-1.5 font-sans">
                                            <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                            {account.estimatedRegisterTime}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-4.5 md:border-r border-[#E5DBC5]/40 md:pr-6">
                                    <div className="text-sm font-bold text-[#111111] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                                      粉丝关注与全量统计指标
                                    </div>
                                    <div className="grid grid-cols-2 gap-3.5">
                                      <div className="bg-white p-3.5 rounded-xl border border-[#E5E3D8] shadow-3xs">
                                        <div className="text-xs font-semibold text-[#666666] flex items-center gap-1">
                                          <UserPlus className="w-3.5 h-3.5 text-slate-500" /> 关注数量
                                        </div>
                                        <div className="text-base font-bold text-[#111111] font-sans mt-1">
                                          {account.followingCount.toLocaleString('zh-CN')}
                                        </div>
                                      </div>
                                      <div className="bg-white p-3.5 rounded-xl border border-[#E5E3D8] shadow-3xs">
                                        <div className="text-xs font-semibold text-[#666666] flex items-center gap-1">
                                          <Heart className="w-3.5 h-3.5 text-rose-500" /> 获赞总量
                                        </div>
                                        <div className="text-base font-bold text-[#111111] font-sans mt-1">
                                          {account.totalLikes.toLocaleString('zh-CN')}
                                        </div>
                                      </div>
                                      <div className="bg-white p-3.5 rounded-xl border border-[#E5E3D8] shadow-3xs">
                                        <div className="text-xs font-semibold text-[#666666] flex items-center gap-1">
                                          <FileText className="w-3.5 h-3.5 text-slate-600" /> 发布视频总数
                                        </div>
                                        <div className="text-base font-bold text-[#111111] font-sans mt-1">
                                          {account.totalVideos}
                                        </div>
                                      </div>
                                      <div className="bg-white p-3.5 rounded-xl border border-[#E5E3D8] shadow-3xs">
                                        <div className="text-xs font-semibold text-[#666666] flex items-center gap-1">
                                          <FileText className="w-3.5 h-3.5 text-indigo-600" /> 单天发布视频条数
                                        </div>
                                        <div className="text-base font-bold text-[#111111] font-sans mt-1">
                                          {account.dailyVideoCount} 条
                                        </div>
                                      </div>
                                    </div>

                                    <div className="border-t border-[#E5DBC5]/40 pt-4 space-y-2.5">
                                      <div className="text-xs font-bold text-[#111111] uppercase tracking-wider flex items-center gap-1.5">
                                        <TrendingUp className="w-3.5 h-3.5 text-[#CE6D4C]" />
                                        带货商品爆款等级分布 (S/A/B/C)
                                      </div>
                                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                                        <div className="bg-[#CE6D4C]/10 border border-[#CE6D4C]/20 rounded-xl p-2 flex flex-col items-center shadow-3xs">
                                          <span className="font-extrabold text-[#CE6D4C] text-sm font-sans mb-1">S 级</span>
                                          <span className="font-semibold text-slate-850 font-sans">{account.sCount} 个</span>
                                        </div>
                                        <div className="bg-amber-100/40 border border-amber-200/50 rounded-xl p-2 flex flex-col items-center shadow-3xs">
                                          <span className="font-extrabold text-amber-600 text-sm font-sans mb-1">A 级</span>
                                          <span className="font-semibold text-slate-850 font-sans">{account.aCount} 个</span>
                                        </div>
                                        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-2 flex flex-col items-center shadow-3xs">
                                          <span className="font-extrabold text-[#5B63E2] text-sm font-sans mb-1">B 级</span>
                                          <span className="font-semibold text-slate-850 font-sans">{account.bCount} 个</span>
                                        </div>
                                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2 flex flex-col items-center shadow-3xs">
                                          <span className="font-extrabold text-emerald-600 text-sm font-sans mb-1">C 级</span>
                                          <span className="font-semibold text-slate-850 font-sans">{account.cCount} 个</span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="space-y-4">
                                    <div>
                                      <div className="text-sm font-bold text-[#111111] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                        TikTok 个人置顶简介及签名
                                      </div>
                                      <div className="bg-white p-3.5 rounded-xl border border-[#E5E3D8] min-h-[105px] flex flex-col justify-between shadow-3xs">
                                        <p className="text-xs text-slate-700 leading-relaxed font-semibold italic">
                                          {account.signature ? `"${account.signature}"` : '未设置个人简介'}
                                        </p>
                                        <div className="flex items-center justify-between border-t border-[#F5F5F3] pt-2 text-xs text-slate-400 font-medium font-sans">
                                          <span>更新时间</span>
                                          <span className="font-sans font-bold">{new Date(account.lastUpdated).toLocaleDateString()}</span>
                                        </div>
                                      </div>
                                    </div>

                                    <div>
                                      <div className="text-sm font-bold text-[#111111] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                                        内容结构与投流占比
                                      </div>
                                      <div className="bg-white p-3.5 rounded-xl border border-[#E5E3D8] shadow-3xs space-y-3.5">
                                        <div>
                                          <div className="flex justify-between text-xs mb-2 font-bold font-sans">
                                            <span className="text-[#CE6D4C] flex items-center gap-1">
                                              <span className="w-2 h-2 rounded-full bg-[#CE6D4C]"></span>
                                              AI {(account.aiContentRatio * 100).toFixed(0)}%
                                            </span>
                                            <span className="text-[#527E65] flex items-center gap-1">
                                              <span className="w-2 h-2 rounded-full bg-[#527E65]"></span>
                                              实拍 {(account.realContentRatio * 100).toFixed(0)}%
                                            </span>
                                          </div>
                                          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-3xs">
                                            <div className="h-full bg-[#CE6D4C] transition-all duration-500" style={{ width: `${account.aiContentRatio * 100}%` }}></div>
                                            <div className="h-full bg-[#527E65] transition-all duration-500" style={{ width: `${account.realContentRatio * 100}%` }}></div>
                                          </div>
                                        </div>

                                        <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
                                          <span className="text-xs text-[#666666] font-semibold flex items-center gap-1">
                                            <TrendingUp className="w-3.5 h-3.5 text-blue-500" /> 投流广告视频占比
                                          </span>
                                          <span className="text-xs font-bold font-sans text-[#CE6D4C] flex items-center gap-1">
                                            <span>投流: <span className="font-extrabold font-sans text-sm">{(account as any).adVideoCount}</span> 条</span>
                                            <span className="text-slate-300">|</span>
                                            <span>总数: <span className="font-extrabold font-sans text-sm">{(account as any).totalVideosCount}</span> 条</span>
                                            <span className="text-slate-400 font-normal">({((account.adVideoRatio ?? 0) * 100).toFixed(1)}%)</span>
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            </TableCell>
                          </TableRow>
                        )}
                      </AnimatePresence>
                    </React.Fragment>
                  );
                })}
                {filteredData.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="py-20 text-center text-[#888888] font-medium">
                      没有找到契合特征条件的账户，请尝试替换关键词搜索
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <PaginationJump 
            currentPage={currentPage}
            totalItems={filteredData.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
          />
        </CardContent>
      </Card>

      {/* 全局主题一致的二次确认弹窗 */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-[#1e1e1a]/40 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative w-full max-w-md bg-[#FAF9F5] rounded-2xl border border-[#E5E3D8] shadow-xl overflow-hidden z-10 p-6 flex flex-col"
            >
              <div className="flex items-start gap-4">
                <div className="p-2 bg-rose-50 rounded-xl border border-rose-100 shrink-0">
                  <AlertTriangle className="w-6 h-6 text-rose-600" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <h3 className="text-base font-bold text-[#111111] tracking-tight">确认进行物理深度删除？</h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">
                    系统即将从数据库中删除选中的 <span className="text-rose-600 font-extrabold">{selectedIds.length}</span> 个账号。此操作不仅会移除账号，还会同步清理其关联的全部短视频、历史快照、商品挂载点等，数据不可恢复。
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E5E3D8]/60 pt-4 mt-6">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 bg-white hover:bg-[#F5F4F0] border border-[#E5E3D8] text-slate-600 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-3xs"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmBatchDelete}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      正在擦除...
                    </>
                  ) : (
                    '确认深度擦除'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}