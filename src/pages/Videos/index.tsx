import React, { useEffect, useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { VideoService, AccountService } from '@/services/api';
import { Video, Account } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, ExternalLink, Eye, Heart, MessageSquare, Share2, Bookmark, Video as VideoIcon, 
  ArrowUp, ArrowDown, ArrowUpDown
} from 'lucide-react';
import { PaginationJump } from '@/components/ui/pagination-jump';
import { Input } from '@/components/ui/input';
import { CustomSelect } from '@/components/ui/custom-select';
import { DateRangePicker } from '@/components/ui/date-range-picker';

export default function VideosPage() {
  const { country } = useAppStore();
  const [videos, setVideos] = useState<Video[]>([]);
  const [accounts, setAccounts] = useState<Record<string, Account>>({});
  const [search, setSearch] = useState('');
  const [selectedAdFilter, setSelectedAdFilter] = useState('ALL'); 
  const [selectedCategory, setSelectedCategory] = useState('所有大类');
  const [selectedAiFilter, setSelectedAiFilter] = useState('ALL'); 
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<string>('30');

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [sortField, setSortField] = useState<'playCount' | 'diggCount' | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);

  const handleSort = (field: 'playCount' | 'diggCount') => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const renderSortIcon = (field: 'playCount' | 'diggCount') => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0 animate-none" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-indigo-600 font-extrabold shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-indigo-600 font-extrabold shrink-0" />
    );
  };

  useEffect(() => {
    Promise.all([
      VideoService.getVideos(country),
      AccountService.getAccounts(country)
    ]).then(([videosData, accountsData]) => {
      setVideos(videosData);
      const accMap: Record<string, Account> = {};
      accountsData.forEach(acc => {
        accMap[acc.id] = acc;
      });
      setAccounts(accMap);
    });
  }, [country]);

  const categoryOptions = useMemo(() => {
    const cats = new Set<string>();
    videos.forEach(v => {
      if (v.videoMajorCategory) cats.add(v.videoMajorCategory);
    });
    return ['所有大类', ...Array.from(cats)].map(c => ({ value: c, label: c }));
  }, [videos]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'm';
    if (num >= 10000) return (num / 10000).toFixed(1) + 'w';
    return num.toLocaleString('zh-CN');
  };

  const activeDaysLimit = useMemo(() => {
    if (dateRange === '7') return 7;
    if (dateRange === '14') return 14;
    if (dateRange === '30') return 30;
    if (dateRange.startsWith('custom:')) {
      const parts = dateRange.split(':')[1].split(',');
      if (parts.length === 2 && parts[0] && parts[1]) {
        const start = new Date(parts[0]).getTime();
        const end = new Date(parts[1]).getTime();
        return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      }
    }
    return 30;
  }, [dateRange]);

  const filteredData = useMemo(() => {
    const query = search.trim().toLowerCase();
    
    let customStartDate: Date | null = null;
    let customEndDate: Date | null = null;
    if (dateRange.startsWith('custom:')) {
      const parts = dateRange.split(':')[1].split(',');
      if (parts.length === 2 && parts[0] && parts[1]) {
        customStartDate = new Date(parts[0]);
        customEndDate = new Date(parts[1]);
        customEndDate.setHours(23, 59, 59, 999);
      }
    }

    return videos.filter(v => {
      const matchesSearch = 
        v.id.toLowerCase().includes(query) || 
        v.title.toLowerCase().includes(query) || 
        (v.attachedProductIds && v.attachedProductIds.some(pid => pid.toLowerCase().includes(query)));

      const matchesAd = 
        selectedAdFilter === 'ALL' || 
        (selectedAdFilter === 'AD' && v.isAd) || 
        (selectedAdFilter === 'ORGANIC' && !v.isAd);

      const matchesCategory = 
        selectedCategory === '所有大类' || 
        v.videoMajorCategory === selectedCategory;

      const matchesAi = 
        selectedAiFilter === 'ALL' || 
        (selectedAiFilter === 'AI' && v.isAiGenerated) || 
        (selectedAiFilter === 'REAL' && !v.isAiGenerated);

      // 防空核心逻辑：对无效/空置的发布日期提供降级放行策略，避免 NaN 导致数据全部被滤除
      let matchesDate = true;
      const rawDateStr = v.publishDate || v.publishTime;
      if (rawDateStr) {
        const vDate = new Date(rawDateStr);
        if (!isNaN(vDate.getTime())) {
          if (customStartDate && customEndDate) {
            matchesDate = vDate >= customStartDate && vDate <= customEndDate;
          } else {
            const diffTime = Date.now() - vDate.getTime();
            const diffDays = diffTime / (1000 * 60 * 60 * 24);
            matchesDate = diffDays <= activeDaysLimit;
          }
        }
      }

      return matchesSearch && matchesAd && matchesCategory && matchesAi && matchesDate;
    });
  }, [videos, search, selectedAdFilter, selectedCategory, selectedAiFilter, dateRange, activeDaysLimit]);

  useEffect(() => {
    setCurrentPage(1);
    setExpandedId(null);
  }, [search, selectedAdFilter, selectedCategory, selectedAiFilter, sortField, sortOrder, dateRange]);

  const sortedData = useMemo(() => {
    if (!sortField || !sortOrder) return filteredData;

    return [...filteredData].sort((a, b) => {
      const valA = a[sortField] ?? a[sortField === 'playCount' ? 'views' : 'likes'] ?? 0;
      const valB = b[sortField] ?? b[sortField === 'playCount' ? 'views' : 'likes'] ?? 0;

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortField, sortOrder]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col gap-5 pb-5 border-b border-[#E5E3D8]/60 mb-6">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">视频流量状态与分析库</h1>
          </div>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl font-sans">
            挂载全量 19 类参数对 TikTok 带货短视频实施精细穿透，保障漏斗各环节转化可溯源、可调优。
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full">
          <div className="w-full sm:w-[210px] shrink-0">
            <DateRangePicker
              value={dateRange}
              onChange={setDateRange}
              labelPrefix="日期范围"
              className="w-full"
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl pl-10 pr-3 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-sm text-sm font-semibold text-[#111111]"
            />
          </div>

          <div className="w-full sm:w-[150px] shrink-0">
            <CustomSelect
              value={selectedAdFilter}
              onChange={setSelectedAdFilter}
              options={[
                { value: 'ALL', label: '所有流量' },
                { value: 'AD', label: '商业投流广告' },
                { value: 'ORGANIC', label: '未投流自然流量' }
              ]}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-sm text-sm"
            />
          </div>

          <div className="w-full sm:w-[150px] shrink-0">
            <CustomSelect
              value={selectedAiFilter}
              onChange={setSelectedAiFilter}
              options={[
                { value: 'ALL', label: '所有视频类型' },
                { value: 'AI', label: 'AI视频' },
                { value: 'REAL', label: '实拍视频' }
              ]}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-sm text-sm"
            />
          </div>

          <div className="w-full sm:w-[160px] shrink-0">
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categoryOptions}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-sm text-sm"
            />
          </div>

          <div className="relative w-full sm:flex-1 sm:min-w-[280px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#666666]" />
            <Input 
              placeholder="搜索视频 ID、文案、商品 PID..." 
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
                  <TableHead className="font-bold text-slate-800 py-4 px-6 text-sm w-[380px]">视频封面 / 核心文案</TableHead>
                  <TableHead className="py-4 text-sm text-right w-[150px] pr-4">
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleSort('playCount'); }}
                        className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group text-right"
                      >
                        播放量
                        {renderSortIcon('playCount')}
                      </button>
                    </div>
                  </TableHead>
                  <TableHead className="py-4 text-sm text-right w-[140px] pr-4">
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleSort('diggCount'); }}
                        className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group text-right"
                      >
                        点赞量
                        {renderSortIcon('diggCount')}
                      </button>
                    </div>
                  </TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm w-[120px] text-center">投流模式</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm w-[180px] text-left pl-4">作者信息</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm text-center px-6 w-[150px]">视频跳转</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#E5E3D8]/60">
                {paginatedData.map((video) => {
                  const isExpanded = expandedId === video.id;
                  return (
                    <React.Fragment key={video.id}>
                      <TableRow 
                        onClick={() => setExpandedId(isExpanded ? null : video.id)}
                        className={`cursor-pointer transition-colors border-b border-[#E5E3D8]/40 ${isExpanded ? 'bg-[#FAFAF8]' : 'hover:bg-[#FAFAF8]'}`}
                      >
                        <TableCell className="py-5 px-6">
                          <div className="flex gap-3">
                            <div className="relative w-16 h-22 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                              <img 
                                src={video.coverUrl} 
                                alt="cover" 
                                className="w-full h-full object-cover" 
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="flex flex-col justify-between max-w-[280px]">
                              <div>
                                <p className="font-bold text-slate-950 text-base line-clamp-2 leading-relaxed">
                                  {video.title}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                <span className="text-xs font-bold text-slate-400 font-sans">ID: {video.id}</span>
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-5 text-right">
                          <div className="flex flex-col items-end">
                            <span className="font-bold text-slate-950 font-sans text-lg">
                              {video.playCount.toLocaleString('zh-CN')}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="py-5 text-right">
                          <div className="flex flex-col items-end">
                            <span className="font-bold text-rose-600 font-sans text-base">
                              {video.diggCount.toLocaleString('zh-CN')}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="py-5 text-center">
                          <span className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-bold border ${
                            video.isAd 
                              ? 'text-indigo-600 bg-indigo-50 border-indigo-100' 
                              : 'text-emerald-600 bg-emerald-50 border-emerald-100'
                          }`}>
                            {video.isAd ? '📢 广告投流' : '🌱 自然流量'}
                          </span>
                        </TableCell>

                        <TableCell className="py-5 text-left pl-4" onClick={(e) => e.stopPropagation()}>
                          {(() => {
                            const author = accounts[video.accountId] || {
                              nickname: 'TikTok 带货达人',
                              username: video.accountId || 'tiktok_creator',
                              homepageUrl: `https://tiktok.com/@creator_${video.accountId}`
                            };
                            const authorAvatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${author.username}`;
                            return (
                              <a 
                                href={author.homepageUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 group/author hover:opacity-90 max-w-[170px]"
                              >
                                <img 
                                  src={authorAvatar} 
                                  alt={author.nickname} 
                                  className="w-10 h-10 rounded-full border border-[#E5E3D8] bg-white shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="flex flex-col min-w-0">
                                  <span className="text-xs font-bold text-[#111111] group-hover/author:text-indigo-600 truncate transition-colors leading-tight">
                                    {author.nickname}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-400 truncate leading-none mt-0.5">
                                    @{author.username}
                                  </span>
                                </div>
                              </a>
                            );
                          })()}
                        </TableCell>

                        <TableCell className="py-5 text-center px-6" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center">
                            <a
                              href={video.url}
                              target="_blank"
                              rel="noreferrer"
                              className="px-4 py-2 bg-white/70 hover:bg-indigo-50 border border-[#E5E5E5] hover:border-indigo-200/80 text-slate-800 hover:text-indigo-600 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-3xs hover:shadow-2xs hover:-translate-y-0.5 transform duration-155"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-slate-500 hover:text-indigo-500" />
                              直达播放
                            </a>
                          </div>
                        </TableCell>
                      </TableRow>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <TableRow className="bg-[#FAFAF8]/90 hover:bg-[#FAFAF8]/90">
                            <TableCell colSpan={6} className="p-0 border-t border-[#E5DBC5]/60">
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25 }}
                                className="overflow-hidden"
                              >
                                <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-[#444444]">
                                  <div className="bg-white rounded-xl border border-[#E5E3D8] p-4.5 space-y-4 shadow-3xs">
                                    <h4 className="text-sm font-bold text-[#111111] border-b border-rose-100 pb-2.5 flex items-center gap-1.5 leading-none">
                                      <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
                                      一、社群互动消费数据汇总
                                    </h4>
                                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold flex items-center gap-1"><Eye className="w-3.5 h-3.5 text-slate-500" /> 播放量</span>
                                        <div className="font-extrabold text-slate-950 font-sans text-base mt-1.5">{video.playCount.toLocaleString()}</div>
                                      </div>
                                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-500" /> 点赞量</span>
                                        <div className="font-extrabold text-slate-950 font-sans text-base mt-1.5">{video.diggCount.toLocaleString()}</div>
                                      </div>
                                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5 text-blue-500" /> 评论数</span>
                                        <div className="font-extrabold text-slate-950 font-sans text-base mt-1.5">{video.commentCount.toLocaleString()}</div>
                                      </div>
                                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold flex items-center gap-1"><Share2 className="w-3.5 h-3.5 text-indigo-500" /> 分享数</span>
                                        <div className="font-extrabold text-slate-950 font-sans text-base mt-1.5">{video.shareCount.toLocaleString()}</div>
                                      </div>
                                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 col-span-2">
                                        <span className="text-xs text-slate-500 font-bold flex items-center gap-1"><Bookmark className="w-3.5 h-3.5 text-amber-500" /> 收藏数</span>
                                        <div className="font-extrabold text-slate-950 font-sans text-base mt-1.5">{video.collectCount.toLocaleString()}</div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-white rounded-xl border border-[#E5E3D8] p-4.5 space-y-4 shadow-3xs">
                                    <h4 className="text-sm font-bold text-[#111111] border-b border-blue-100 pb-2.5 flex items-center gap-1.5 leading-none">
                                      <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0"></span>
                                      二、投流属性与级次映射
                                    </h4>
                                    <div className="space-y-3 text-xs font-semibold">
                                      <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold">是否投流</span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${video.isAd ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'}`}>
                                          {video.isAd ? '是 (投流推广)' : '否 (自然流量)'}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold">制作类型</span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${video.isAiGenerated ? 'bg-orange-50 text-orange-700 border border-orange-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                                          {video.isAiGenerated ? '🤖 AI 视频' : '📸 实拍视频'}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold">视频大类目</span>
                                        <span className="text-slate-900 font-bold">{video.videoMajorCategory}</span>
                                      </div>
                                      <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                                        <span className="text-xs text-slate-500 font-bold">视频小类目</span>
                                        <span className="text-slate-500 font-semibold">{video.videoMinorCategory}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="bg-white rounded-xl border border-[#E5E3D8] p-4.5 space-y-4 shadow-3xs">
                                    <h4 className="text-sm font-bold text-[#111111] border-b border-emerald-100 pb-2.5 flex items-center gap-1.5 leading-none">
                                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                                      三、带货商品体系关联明细
                                    </h4>
                                    <div className="space-y-3.5 text-xs leading-relaxed">
                                      <div>
                                        <div className="text-xs text-slate-500 font-bold mb-1">关联商品大类/路径汇总</div>
                                        <div className="bg-slate-50 p-2 border border-slate-200/60 rounded-lg font-bold text-slate-800 text-xs leading-relaxed">
                                          {video.productCategoryPathsSummary || '未归类品类体系'}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                
                                <div className="border-t border-[#E5E3D8] py-3.5 px-6 flex justify-between items-center text-xs text-slate-500 bg-[#FAFAFA] font-medium font-sans">
                                  <span>发布日期: <span className="font-sans font-bold text-slate-700">{video.publishDate || '未知'}</span></span>
                                  <span>视频时长: <span className="font-sans font-bold text-[#CE6D4C]">{video.duration}</span>秒 (格式化：<span className="font-sans font-bold text-[#CE6D4C]">{formatDuration(video.duration)}</span>)</span>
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
                    <TableCell colSpan={6} className="py-24 text-center text-[#888888] font-medium">
                      没有找到匹配特征的 TikTok 短视频，请尝试替换关键词或过滤标签重试。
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
    </motion.div>
  );
}