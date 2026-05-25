import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppStore } from '@/store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { motion, AnimatePresence } from 'framer-motion';
import { PaginationJump } from '@/components/ui/pagination-jump';
import { ChevronRight, ChevronDown, Award, TrendingUp, HelpCircle, Layers, Sparkles } from 'lucide-react';

// Class and interface details
interface CategoryNode {
  id: string;
  name: string;
  level: 1 | 2 | 3;
  parentId?: string;
  videoCount: number;
  totalViews: number;
  adRatio: number;
  aiRatio: number;
  heatScore: number;
  growthRate: number;
  children?: CategoryNode[];
}

// 22 root categories, with deep 3-level tree mocked on selected ones to demo dynamic presence
const ALL_22_CATEGORIES: CategoryNode[] = [
  { 
    id: '1', 
    name: '美妆个护', 
    level: 1, 
    videoCount: 15420, 
    totalViews: 85200000, 
    adRatio: 0.35, 
    aiRatio: 0.12, 
    heatScore: 98, 
    growthRate: 15.4,
    children: [
      {
        id: '1-1',
        name: '面部彩妆',
        level: 2,
        parentId: '1',
        videoCount: 8200,
        totalViews: 45000000,
        adRatio: 0.42,
        aiRatio: 0.10,
        heatScore: 94,
        growthRate: 18.2,
        children: [
          { id: '1-1-1', name: '控油隔离粉底液', level: 3, parentId: '1-1', videoCount: 4100, totalViews: 24000000, adRatio: 0.50, aiRatio: 0.15, heatScore: 96, growthRate: 22.1 },
          { id: '1-1-2', name: '哑光雾面口红', level: 3, parentId: '1-1', videoCount: 3100, totalViews: 16000000, adRatio: 0.38, aiRatio: 0.08, heatScore: 91, growthRate: 14.5 }
        ]
      },
      {
        id: '1-2',
        name: '基础护肤',
        level: 2,
        parentId: '1',
        videoCount: 7220,
        totalViews: 40200000,
        adRatio: 0.28,
        aiRatio: 0.14,
        heatScore: 92,
        growthRate: 11.6,
        children: [
          { id: '1-2-1', name: '深层温和洁面乳', level: 3, parentId: '1-2', videoCount: 4200, totalViews: 21000000, adRatio: 0.30, aiRatio: 0.12, heatScore: 91, growthRate: 10.9 },
          { id: '1-2-2', name: '高倍清爽防晒喷雾', level: 3, parentId: '1-2', videoCount: 3020, totalViews: 19200000, adRatio: 0.26, aiRatio: 0.16, heatScore: 93, growthRate: 12.3 }
        ]
      }
    ]
  },
  { 
    id: '2', 
    name: '3C数码', 
    level: 1, 
    videoCount: 14500, 
    totalViews: 71200000, 
    adRatio: 0.40, 
    aiRatio: 0.05, 
    heatScore: 95, 
    growthRate: 14.8,
    children: [
      {
        id: '2-1',
        name: '智能穿戴设备',
        level: 2,
        parentId: '2',
        videoCount: 9500,
        totalViews: 48000000,
        adRatio: 0.45,
        aiRatio: 0.06,
        heatScore: 91,
        growthRate: 16.5,
        children: [
          { id: '2-1-1', name: '蓝牙降噪运动耳机', level: 3, parentId: '2-1', videoCount: 5200, totalViews: 28000000, adRatio: 0.48, aiRatio: 0.08, heatScore: 93, growthRate: 19.8 },
          { id: '2-1-2', name: '全向健康GPS智能手表', level: 3, parentId: '2-1', videoCount: 4300, totalViews: 20000000, adRatio: 0.41, aiRatio: 0.04, heatScore: 88, growthRate: 12.1 }
        ]
      },
      {
        id: '2-2',
        name: '数码周边配件',
        level: 2,
        parentId: '2',
        videoCount: 5000,
        totalViews: 23200000,
        adRatio: 0.30,
        aiRatio: 0.03,
        heatScore: 86,
        growthRate: 11.2,
        // No Level 3 children captured for this item - test case for missing level 3!
      }
    ]
  },
  { 
    id: '3', 
    name: '家居日用', 
    level: 1, 
    videoCount: 12300, 
    totalViews: 54900000, 
    adRatio: 0.15, 
    aiRatio: 0.08, 
    heatScore: 90, 
    growthRate: 7.2,
    children: [
      {
        id: '3-1',
        name: '创意收纳神器',
        level: 2,
        parentId: '3',
        videoCount: 6300,
        totalViews: 29900000,
        adRatio: 0.18,
        aiRatio: 0.06,
        heatScore: 89,
        growthRate: 9.4,
        children: [
          { id: '3-1-1', name: '多功能抽屉整理箱', level: 3, parentId: '3-1', videoCount: 3500, totalViews: 17000000, adRatio: 0.20, aiRatio: 0.05, heatScore: 90, growthRate: 11.2 }
          // No others matched
        ]
      },
      {
        id: '3-2',
        name: '卧室舒适床品',
        level: 2,
        parentId: '3',
        videoCount: 6000,
        totalViews: 25000000,
        adRatio: 0.12,
        aiRatio: 0.10,
        heatScore: 84,
        growthRate: 4.8,
        // level 3 not captured
      }
    ]
  },
  { id: '4', name: '女装', level: 1, videoCount: 21050, totalViews: 98400000, adRatio: 0.28, aiRatio: 0.15, heatScore: 97, growthRate: 12.2 }, // No children captured at all
  { id: '5', name: '男装', level: 1, videoCount: 8940, totalViews: 41200000, adRatio: 0.22, aiRatio: 0.15, heatScore: 88, growthRate: 8.5 },
  { id: '6', name: '鞋靴', level: 1, videoCount: 6520, totalViews: 32500000, adRatio: 0.25, aiRatio: 0.15, heatScore: 85, growthRate: 6.9 },
  { id: '7', name: '箱包', level: 1, videoCount: 4890, totalViews: 22800000, adRatio: 0.24, aiRatio: 0.15, heatScore: 82, growthRate: 5.4 },
  { id: '8', name: '珠宝配饰', level: 1, videoCount: 7120, totalViews: 39500000, adRatio: 0.30, aiRatio: 0.15, heatScore: 89, growthRate: 9.1 },
  { id: '9', name: '运动户外', level: 1, videoCount: 10450, totalViews: 52100000, adRatio: 0.18, aiRatio: 0.15, heatScore: 91, growthRate: 11.0 },
  { id: '10', name: '宠物用品', level: 1, videoCount: 5120, totalViews: 28400000, adRatio: 0.12, aiRatio: 0.18, heatScore: 84, growthRate: 13.5 },
  { id: '11', name: '孕婴童', level: 1, videoCount: 6890, totalViews: 31200000, adRatio: 0.20, aiRatio: 0.18, heatScore: 86, growthRate: 6.2 },
  { id: '12', name: '玩具', level: 1, videoCount: 4120, totalViews: 19800000, adRatio: 0.15, aiRatio: 0.18, heatScore: 80, growthRate: 4.8 },
  { id: '13', name: '餐饮美食', level: 1, videoCount: 13200, totalViews: 68400000, adRatio: 0.10, aiRatio: 0.18, heatScore: 93, growthRate: 10.5 },
  { id: '14', name: '生鲜水果', level: 1, videoCount: 5900, totalViews: 27500000, adRatio: 0.08, aiRatio: 0.18, heatScore: 82, growthRate: 9.6 },
  { id: '15', name: '虚拟商品', level: 1, videoCount: 3200, totalViews: 15400000, adRatio: 0.05, aiRatio: 0.18, heatScore: 78, growthRate: -1.2 },
  { id: '16', name: '汽车用品', level: 1, videoCount: 4500, totalViews: 21000000, adRatio: 0.18, aiRatio: 0.18, heatScore: 81, growthRate: 3.5 },
  { id: '17', name: '图书音像', level: 1, videoCount: 3800, totalViews: 14800000, adRatio: 0.05, aiRatio: 0.18, heatScore: 76, growthRate: 1.1 },
  { id: '18', name: '钟表', level: 1, videoCount: 2900, totalViews: 11200000, adRatio: 0.25, aiRatio: 0.18, heatScore: 75, growthRate: 2.3 },
  { id: '19', name: '手机周边', level: 1, videoCount: 8120, totalViews: 35400000, adRatio: 0.32, aiRatio: 0.18, heatScore: 87, growthRate: 8.9 },
  { id: '20', name: '电脑办公', level: 1, videoCount: 6450, totalViews: 29800000, adRatio: 0.28, aiRatio: 0.18, heatScore: 83, growthRate: 5.6 },
  { id: '21', name: '家装建材', level: 1, videoCount: 4120, totalViews: 18500000, adRatio: 0.14, aiRatio: 0.18, heatScore: 79, growthRate: 4.1 },
  { id: '22', name: '医药保健', level: 1, videoCount: 5120, totalViews: 26400000, adRatio: 0.35, aiRatio: 0.18, heatScore: 85, growthRate: 12.0 }
];

export default function CategoriesPage() {
  const { country } = useAppStore();
  const countryFullLabel = country === 'US' ? '🇺🇸 美国' : '🇲🇽 墨西哥';
  const [categories] = useState<CategoryNode[]>(ALL_22_CATEGORIES);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    '1': true, // Auto-expand first node to demonstrate beautiful three-level layout out of the box
    '1-1': true,
    '2': false,
  });

  const toggleNode = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodes(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Ranking calculation (Root level categories sorted by heat value)
  const rankedCategories = useMemo(() => {
    return [...categories].sort((a, b) => b.heatScore - a.heatScore);
  }, [categories]);

  // Pagination states
  const [tablePage, setTablePage] = useState(1);
  const [rankPage, setRankPage] = useState(1);
  const [heatPage, setHeatPage] = useState(1);
  
  const itemsPerPage = 8;
  const cardsPerPage = 4;

  const paginatedRanks = useMemo(() => {
    const start = (rankPage - 1) * 6;
    return rankedCategories.slice(start, start + 6);
  }, [rankedCategories, rankPage]);

  const paginatedHeats = useMemo(() => {
    const start = (heatPage - 1) * cardsPerPage;
    return categories.slice(start, start + cardsPerPage);
  }, [categories, heatPage]);

  // Paginated Root-level categories for the main tree list
  const paginatedTableRoots = useMemo(() => {
    const start = (tablePage - 1) * itemsPerPage;
    return categories.slice(start, start + itemsPerPage);
  }, [categories, tablePage]);

  // Recursively flattens and lists visible rows for the table
  const visibleRows = useMemo(() => {
    const rows: CategoryNode[] = [];
    
    const addNode = (node: CategoryNode) => {
      rows.push(node);
      
      const isOpen = expandedNodes[node.id];
      if (isOpen && node.children && node.children.length > 0) {
        node.children.forEach(child => {
          addNode(child);
        });
      }
    };

    paginatedTableRoots.forEach(root => {
      addNode(root);
    });

    return rows;
  }, [paginatedTableRoots, expandedNodes]);

  const formatViews = (num: number) => {
    if (num >= 100000000) return (num / 100000000).toFixed(2) + ' B';
    if (num >= 10000) return (num / 10000).toFixed(1) + ' W';
    return num.toLocaleString();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start justify-between mb-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">类目标签维度分析</h1>
          </div>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl font-sans">
            独家适配 TikTok 1级 ➔ 2级 ➔ 3级 细分类目体系。后端检测获取到多层抓取就自动高亮呈现，无抓取则平滑隐藏。
          </p>
        </div>
      </div>

      {/* Overview Cards & Rankings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ranked categories list */}
        <Card className="bg-white border-[#E5E3D8] rounded-[16px] overflow-hidden shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div>
            <CardHeader className="border-b border-[#E5E3D8] bg-[#FAFAF8]/40 py-4 px-6">
              <CardTitle className="text-base font-bold text-[#111111] flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                TikTok 核心一级类目热度排行
              </CardTitle>
            </CardHeader>
            <CardContent className="py-4 px-6">
              <div className="space-y-3.5">
                {paginatedRanks.map((cat, i) => {
                  const globalIndex = ((rankPage - 1) * 6) + i + 1;
                  return (
                    <div key={cat.id} className="flex items-center justify-between border-b border-[#F5F4F0]/80 pb-2.5 last:border-0 last:pb-0">
                      <div className="flex items-center">
                        <div className={`w-6 h-6 text-center text-xs font-bold rounded-full flex items-center justify-center ${
                          globalIndex === 1 ? 'bg-amber-100 text-amber-800' : 
                          globalIndex === 2 ? 'bg-slate-100 text-slate-700' : 
                          globalIndex === 3 ? 'bg-orange-50 text-orange-700' : 'text-slate-400 border border-slate-100'
                        }`}>
                          {globalIndex}
                        </div>
                        <div className="ml-3 font-bold text-slate-800 text-sm">{cat.name}</div>
                      </div>
                      <div className="flex items-center gap-6 text-xs font-bold font-mono">
                        <span className="text-[#555555] w-20 text-right">得分 {cat.heatScore}</span>
                        <span className={`w-16 text-right ${cat.growthRate > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {cat.growthRate > 0 ? '+' : ''}{cat.growthRate}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </div>
          <div className="border-t border-[#E5E3D8] px-5 py-3.5 bg-[#FAFAF8]/20 flex items-center justify-between">
            <span className="text-xs text-[#666666] font-medium">排行第 {((rankPage-1)*6)+1} 至 {Math.min(rankPage*6, rankedCategories.length)} 条</span>
            <div className="flex items-center space-x-2">
              <button
                disabled={rankPage <= 1}
                onClick={() => setRankPage(prev => prev - 1)}
                className="px-3 py-1 border border-[#E5E3D8] rounded-md text-xs font-medium hover:bg-[#F5F4F0] disabled:opacity-40 cursor-pointer"
              >
                上页
              </button>
              <button
                disabled={rankPage >= Math.ceil(rankedCategories.length / 6)}
                onClick={() => setRankPage(prev => prev + 1)}
                className="px-3 py-1 border border-[#E5E3D8] rounded-md text-xs font-medium hover:bg-[#F5F4F0] disabled:opacity-40 cursor-pointer"
              >
                下页
              </button>
            </div>
          </div>
        </Card>
        
        {/* Dynamic breakdown */}
        <Card className="bg-white border-[#E5E3D8] rounded-[16px] overflow-hidden shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div>
            <CardHeader className="border-b border-[#E5E3D8] bg-[#FAFAF8]/40 py-4 px-6">
              <CardTitle className="text-base font-bold text-[#111111] flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                商业流量与自主流量深度画像
              </CardTitle>
            </CardHeader>
            <CardContent className="py-4 px-6">
              <div className="grid grid-cols-2 gap-4">
                {paginatedHeats.map((cat) => (
                  <div key={cat.id + 'heat'} className="p-4 rounded-xl bg-[#FAFAF8] border border-[#E5E3D8] shadow-3xs">
                    <div className="text-sm font-bold text-slate-800 mb-2 flex items-center justify-between">
                      <span className="truncate">{cat.name}</span>
                      <span className="text-xs font-mono text-slate-400">🔥{cat.heatScore}</span>
                    </div>
                    <div className="flex justify-between text-xs text-[#555555] mb-2 font-semibold font-sans">
                      <span className="text-[#CE6D4C]">投流 {(cat.adRatio * 100).toFixed(0)}%</span>
                      <span className="text-slate-600">AI视频 {(cat.aiRatio * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-200/50 rounded-full overflow-hidden flex">
                      <div className="h-full bg-[#CE6D4C]" style={{ width: `${cat.adRatio * 100}%` }}></div>
                      <div className="h-full bg-[#475569]" style={{ width: `${cat.aiRatio * 100}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </div>
          <div className="border-t border-[#E5E3D8] px-5 py-3.5 bg-[#FAFAF8]/20 flex items-center justify-between">
            <span className="text-xs text-[#666666] font-medium">类目第 {((heatPage-1)*cardsPerPage)+1} 至 {Math.min(heatPage*cardsPerPage, categories.length)} 条</span>
            <div className="flex items-center space-x-2">
              <button
                disabled={heatPage <= 1}
                onClick={() => setHeatPage(prev => prev - 1)}
                className="px-3 py-1 border border-[#E5E3D8] rounded-md text-xs font-medium hover:bg-[#F5F4F0] disabled:opacity-40 cursor-pointer"
              >
                上页
              </button>
              <button
                disabled={heatPage >= Math.ceil(categories.length / cardsPerPage)}
                onClick={() => setHeatPage(prev => prev + 1)}
                className="px-3 py-1 border border-[#E5E3D8] rounded-md text-xs font-medium hover:bg-[#F5F4F0] disabled:opacity-40 cursor-pointer"
              >
                下页
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Trees display block */}
      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <div className="bg-[#FAF9F5] border-b border-[#E5E3D8] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <span className="text-base font-bold text-slate-900">三级类目折叠树</span>
            <span className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md px-2 py-0.5 font-semibold">
              支持折叠 / 展开
            </span>
          </div>
          <p className="text-xs text-[#666666] font-medium">
            💡 类目名称旁有 “<ChevronRight className="w-3.5 h-3.5 inline-block" />” 时表示后端抓取到了子类目，点击即可向下层层追溯探索三级细分！
          </p>
        </div>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8]">
                  <TableHead className="font-bold text-slate-800 py-4 px-6 text-sm w-[340px]">类目 / 标签体系名称</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm w-[130px]">类目深度</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm text-right w-[110px]">关联视频数</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm text-right w-[140px]">总播放量</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm text-right w-[110px]">投流占比</TableHead>
                  <TableHead className="font-bold text-slate-800 py-4 text-sm text-right px-6 w-[110px]">AI视频占比</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-[#E5E3D8]/60">
                {visibleRows.map((cat) => {
                  const hasChildren = cat.children && cat.children.length > 0;
                  const isExpanded = !!expandedNodes[cat.id];
                  
                  // Styling offset based on hierarchy level
                  const indentStyle = {
                    paddingLeft: cat.level === 1 ? '1.5rem' : cat.level === 2 ? '2.5rem' : '3.75rem'
                  };

                  return (
                    <TableRow 
                      key={cat.id} 
                      className={`transition-colors border-b border-[#E5E3D8]/40 ${
                        cat.level === 1 ? 'hover:bg-[#FAFAF8]' :
                        cat.level === 2 ? 'bg-[#FAFAF8]/50 hover:bg-[#FAFAF8]' :
                        'bg-slate-50/70 hover:bg-slate-50'
                      }`}
                    >
                      {/* Name column with nested styling */}
                      <TableCell 
                        onClick={(e) => hasChildren && toggleNode(cat.id, e)} 
                        className={`py-5 select-none ${hasChildren ? 'cursor-pointer' : ''}`}
                        style={indentStyle}
                      >
                        <div className="flex items-center space-x-2">
                           {/* Tree icon connectors */}
                          {cat.level > 1 && (
                            <span className="text-slate-300 font-mono select-none mr-1 text-sm font-bold">
                              {cat.level === 2 ? '└─' : '└───'}
                            </span>
                          )}

                          {hasChildren ? (
                            <button className="p-1 hover:bg-slate-200/65 rounded text-[#D97757] transition-colors shrink-0">
                              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                          ) : (
                            <span className="w-6" /> // spacer
                          )}

                          <span className={`${
                            cat.level === 1 ? 'font-bold text-slate-950 text-base' : 
                            cat.level === 2 ? 'font-bold text-slate-800 text-sm' : 
                            'font-semibold text-slate-600 text-xs'
                          }`}>
                            {cat.name}
                          </span>

                          {/* Extra Sparkle indicating dynamic levels */}
                          {hasChildren && !isExpanded && (
                            <span className="text-[10px] bg-[#E5DBC5]/40 text-[#8B7355] border border-[#E5BC90]/20 rounded-md px-2 py-0.5 font-bold flex items-center gap-1 shrink-0">
                              <Sparkles className="w-2.5 h-2.5" />
                              展开层级 ({cat.children?.length})
                            </span>
                          )}
                        </div>
                      </TableCell>

                      {/* Level badge */}
                      <TableCell className="py-4">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                          cat.level === 1 ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                          cat.level === 2 ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                          'bg-amber-50 text-amber-700 border border-amber-200/65'
                        }`}>
                          {cat.level}级类目
                        </span>
                      </TableCell>

                      <TableCell className="text-right font-bold text-slate-700 font-mono py-4 text-sm">
                        {cat.videoCount.toLocaleString()}
                      </TableCell>

                      <TableCell className="text-right font-extrabold text-[#111111] font-mono py-4 text-base">
                        {formatViews(cat.totalViews)}
                      </TableCell>

                      <TableCell className="text-right font-bold text-[#CE6D4C] font-mono py-4 text-sm">
                        {(cat.adRatio * 100).toFixed(0)}%
                      </TableCell>

                      <TableCell className="text-right font-bold text-[#475569] py-4 px-6 font-mono text-sm">
                        {(cat.aiRatio * 100).toFixed(0)}%
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <PaginationJump 
            currentPage={tablePage}
            totalItems={categories.length}
            pageSize={itemsPerPage}
            onPageChange={setTablePage}
          />
        </CardContent>
      </Card>
    </motion.div>
  );
}
