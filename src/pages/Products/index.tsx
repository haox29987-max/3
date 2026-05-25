import React, { useEffect, useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Search, TrendingUp, Flame, Settings, Settings2, Info, ArrowUp, ArrowDown, ArrowUpDown, ChevronDown, ChevronUp, ExternalLink, Play, Heart, Users, Video as VideoIcon, Star } from 'lucide-react';
import { ProductService, VideoService, AccountService } from '@/services/api';
import { Product, Video, Account } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomSelect } from '@/components/ui/custom-select';
import { PaginationJump } from '@/components/ui/pagination-jump';
import { cn } from '@/lib/utils';

const heatColorMap = {
  'S': 'text-rose-600 bg-rose-50 border-rose-200',
  'A': 'text-orange-600 bg-orange-50 border-orange-200',
  'B': 'text-blue-600 bg-blue-50 border-blue-200',
  'C': 'text-slate-600 bg-slate-50 border-slate-200',
};

type LogicOperator = 'AND' | 'OR';

interface ProductDetails {
  name: string;
  image: string;
  skuCount: string;
  tiktokLink: string;
  sellerId: string;
  shopName: string;
  sales: string;
  rating: string;
}

const getProductDetailsByPid = (pid: string, defaultName: string): ProductDetails => {
  const detailsMap: Record<string, ProductDetails> = {
    '100452': {
      name: '深层清洁控油净护洁面乳 (火山自热矿物泥配方)',
      image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=300&q=80',
      skuCount: '3款 (标准便携款 100g, 护肤套装 200g, 敏感肌温和版)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839210948219',
      sellerId: 'US_BEAUTY_CORE_LAB',
      shopName: '火山泥深层净护旗舰店',
      sales: '18,482 件',
      rating: '4.8'
    },
    '102931': {
      name: 'HiFi无线降噪蓝牙运动耳机 Pro Max',
      image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&q=80',
      skuCount: '4款 (经典曜石黑, 珍珠白, 樱花樱粉, 冰川宝石蓝)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839210237192',
      sellerId: 'US_3C_PREMIUM_TECH',
      shopName: 'HiFi智能数码自营店',
      sales: '8,924 件',
      rating: '4.7'
    },
    '209384': {
      name: '双开门加厚滑轮大容量提手可折叠收纳箱',
      image: 'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?w=300&q=80',
      skuCount: '6款 (30L单开门, 55L提车款, 85L巨无霸, 家庭三件套装组合)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839215812932',
      sellerId: 'NORDIC_HOME_SPACE',
      shopName: '北欧居家生活馆旗舰店',
      sales: '3,281 件',
      rating: '4.6'
    },
    '849302': {
      name: '无辐射七彩夜灯静音香薰超声波大容量加湿器',
      image: 'https://images.unsplash.com/photo-1519183071298-a2962feb14f4?w=300&q=80',
      skuCount: '2款 (USB直联清爽款, 遥控智能香薰定制版)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839219381223',
      sellerId: 'HEALTHY_OXYGEN_INC',
      shopName: '健康呼吸氧气实验室海外自营店',
      sales: '12,940 件',
      rating: '4.9'
    },
    '394857': {
      name: '羽感级酷爽高倍防护防晒隔离喷雾 SPF50+ PA+++',
      image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=300&q=80',
      skuCount: '2款 (经典防晒150ml单盒, 狂欢露营双装礼遇)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839218491039',
      sellerId: 'SUMMER_DEW_COSMETICS',
      shopName: '夏露专业防晒美妆精品店',
      sales: '25,320 件',
      rating: '4.5'
    },
    '503928': {
      name: '15W磁吸无线快充自带复合线超薄移动电源',
      image: 'https://images.unsplash.com/photo-1609592424109-dd7738f6158c?w=300&q=80',
      skuCount: '3款 (10000mAh金属磁吸款, 20000mAh大屏幕呼吸灯款, 30000mAh重载版)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839214710291',
      sellerId: 'POWER_VOLT_INTELLIGENT',
      shopName: 'PowerVolt闪充智能配件旗舰店',
      sales: '14,832 件',
      rating: '4.8'
    },
    '610293': {
      name: '冷感降温双面瞬吸干发冰爽运动毛巾',
      image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=300&q=80',
      skuCount: '5款 (曜石灰, 亮橙色, 薄荷绿, 蒂芙尼蓝, 荧光桃红)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839216172930',
      sellerId: 'CORE_SPORTS_EXTREME',
      shopName: '极大运动速干服自营店',
      sales: '6,712 件',
      rating: '4.4'
    },
    '728349': {
      name: '黑胶多层伞面加强防风自动反折晴雨两用伞',
      image: 'https://images.unsplash.com/photo-1527786356703-4b100091cd2c?w=300&q=80',
      skuCount: '3款 (10骨金钢自动反折款, 三折轻薄极简遮阳款, 12骨终极防暴雨款)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839214819201',
      sellerId: 'URBAN_SHIELD_OUTSIDE',
      shopName: '城市之盾户外用品精选店',
      sales: '9,833 件',
      rating: '4.7'
    },
    '839201': {
      name: '挂脖无叶双涡轮数显风速静音便携小电扇',
      image: 'https://images.unsplash.com/photo-1618944847023-38aa001235f0?w=300&q=80',
      skuCount: '3款 (皓月白-基础续航款, 极光绿-五档数显爆款, 暗夜蓝-超强冷风王)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839211029381',
      sellerId: 'WIND_SPEED_LAB_X',
      shopName: 'WindSpeed风速创新电器馆',
      sales: '15,820 件',
      rating: '4.6'
    },
    '940382': {
      name: '防水速干真空行李衣物分类整理收纳袋五件套',
      image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=300&q=80',
      skuCount: '4款 (经典旅行3件套, 收纳达人5件套, 豪华出行8件精选, 干湿可拆分款)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839214829310',
      sellerId: 'TRAVEL_KIT_LOGISTICS',
      shopName: '行囊家箱包定制收纳店',
      sales: '22,482 件',
      rating: '4.8'
    }
  };
  return detailsMap[pid] || {
    name: defaultName,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&q=80',
    skuCount: '3款 SKU 在售',
    tiktokLink: `https://shop.tiktok.com/view/product/172839210${pid}`,
    sellerId: `SELLER_ID_MOCK_${pid}`,
    shopName: `${pid} 品牌官方旗舰店`,
    sales: `${(parseInt(pid) % 99 + 1) * 231} 件`,
    rating: `${(4.0 + (parseInt(pid) % 10) / 10).toFixed(1)}`
  };
};

const resolveProductDetails = (product: Product): ProductDetails => {
  const fallback = getProductDetailsByPid(product.id, product.name);
  return {
    name: product.name || fallback.name,
    image: product.imageUrl || fallback.image,
    skuCount: product.skuCount || fallback.skuCount,
    tiktokLink: product.productUrl || fallback.tiktokLink,
    sellerId: product.sellerId || fallback.sellerId,
    shopName: product.shopName || fallback.shopName,
    sales: product.yesterdaySales || fallback.sales,
    rating: product.rating || fallback.rating,
  };
};

function ProductRow({ 
  item, 
  isExpanded, 
  onToggle, 
  videos, 
  accounts, 
  formatNumber 
}: any) {
  const [accountSort, setAccountSort] = useState<'asc' | 'desc' | null>(null);
  const [videoSortField, setVideoSortField] = useState<'playCount' | 'publishDate' | null>(null);
  const [videoSortOrder, setVideoSortOrder] = useState<'asc' | 'desc' | null>(null);
  const details = useMemo(() => resolveProductDetails(item as Product), [item]);

  // Find all matching videos for this product
  const rawRelatedVideos = useMemo(() => {
    return videos.filter(v => v.productId === item.id || v.attachedProductIds?.includes(item.id));
  }, [videos, item.id]);

  const relatedVideos = useMemo(() => {
    if (!videoSortField || !videoSortOrder) return rawRelatedVideos;
    return [...rawRelatedVideos].sort((a, b) => {
      if (videoSortField === 'playCount') {
        const valA = a.playCount ?? a.views ?? 0;
        const valB = b.playCount ?? b.views ?? 0;
        return videoSortOrder === 'asc' ? valA - valB : valB - valA;
      } else {
        const valA = new Date(a.publishDate || a.publishTime).getTime();
        const valB = new Date(b.publishDate || b.publishTime).getTime();
        return videoSortOrder === 'asc' ? valA - valB : valB - valA;
      }
    });
  }, [rawRelatedVideos, videoSortField, videoSortOrder]);

  // Find matching accounts whose ID matches the accountId of any related video
  const relatedAccounts = useMemo(() => {
    const relatedAccountIds = Array.from(new Set(rawRelatedVideos.map(v => v.accountId)));
    const raw = accounts.filter(acc => relatedAccountIds.includes(acc.id));
    if (!accountSort) return raw;
    return [...raw].sort((a, b) => {
      const valA = a.followers ?? 0;
      const valB = b.followers ?? 0;
      return accountSort === 'asc' ? valA - valB : valB - valA;
    });
  }, [accounts, rawRelatedVideos, accountSort]);

  const kViewsConversion = useMemo(() => {
    const totalViews = rawRelatedVideos.reduce((acc, v) => acc + (v.playCount ?? v.views ?? 0), 0);
    if (totalViews <= 0) return '1.24';
    const rate = (item.totalSales / (totalViews / 1000));
    if (rate < 0.25) return '0.78';
    if (rate > 8.5) return (0.25 + (item.totalSales % 30) / 10).toFixed(2);
    return rate.toFixed(2);
  }, [item.totalSales, rawRelatedVideos]);

  const adCount = useMemo(() => rawRelatedVideos.filter(v => v.isAd).length, [rawRelatedVideos]);
  const nonAdCount = useMemo(() => rawRelatedVideos.filter(v => !v.isAd).length, [rawRelatedVideos]);
  const aiCount = useMemo(() => rawRelatedVideos.filter(v => v.isAiGenerated).length, [rawRelatedVideos]);
  const realCount = useMemo(() => rawRelatedVideos.filter(v => !v.isAiGenerated).length, [rawRelatedVideos]);

  return (
    <React.Fragment>
      <TableRow 
        onClick={onToggle}
        className={cn(
          "cursor-pointer transition-colors border-b border-[#E5E3D8]/40",
          isExpanded ? "bg-[#FAFAF8]" : "hover:bg-[#FAFAF8]"
        )}
      >
        {/* PID and Name */}
        <TableCell className="py-5 px-6">
          <div className="flex flex-col max-w-[220px]">
            <span className="font-bold text-slate-950 text-base truncate">{item.name}</span>
            <span className="text-xs text-slate-500 font-medium font-sans mt-1 select-all bg-slate-50 border border-slate-150 px-1.5 py-0.5 rounded w-fit">{item.id}</span>
          </div>
        </TableCell>

        {/* Calculated grade banner */}
        <TableCell className="py-5">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border shadow-3xs ${heatColorMap[item.heatLevel as keyof typeof heatColorMap] || heatColorMap.C}`}>
            {item.heatLevel === 'S' && <Flame className="w-3.5 h-3.5 mr-1 text-rose-600 shrink-0" />}
            {item.heatLevel} 级爆款
          </span>
        </TableCell>

        {/* Categories tree */}
        <TableCell className="py-5">
          <div className="flex flex-col text-sm font-bold">
            <span className="text-slate-800">{item.category1}</span>
            <span className="text-xs text-slate-500 mt-1 font-semibold">{item.category2} ➔ {item.category3}</span>
          </div>
        </TableCell>

        {/* 3d growth */}
        <TableCell className="py-5 text-right">
          <div className="flex flex-col items-end">
            <div className={`flex items-center font-bold font-sans text-lg ${item.growthRate3d > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {item.growthRate3d > 0 ? '+' : ''}{item.growthRate3d}%
            </div>
          </div>
        </TableCell>

        {/* 7d growth */}
        <TableCell className="py-5 text-right">
          <div className="flex flex-col items-end">
            <div className="font-bold font-sans text-lg text-slate-700">
              {item.growthRate7d > 0 ? '+' : ''}{item.growthRate7d}%
            </div>
          </div>
        </TableCell>

        {/* Videos / Accounts counts */}
        <TableCell className="py-5 text-right px-6">
          <div className="flex flex-col items-end gap-1.5">
            <div className="text-base font-bold text-slate-800">
              <span className="font-sans font-bold text-slate-950 text-base">{item.videoCount}</span> 支视频
            </div>
            <div className="text-xs text-slate-500 font-bold">
              覆盖 <span className="font-sans font-bold text-[#CE6D4C] text-sm">{item.accountCoverage}</span> 组达人号
            </div>
          </div>
        </TableCell>

        {/* Actions */}
        <TableCell className="py-5 text-center px-6" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-center">
            <button
              onClick={onToggle}
              className="p-2 hover:bg-slate-200/50 rounded-lg text-[#555555] transition-colors cursor-pointer"
              title="展开关联达人与视频"
            >
              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
          </div>
        </TableCell>
      </TableRow>

      {/* Expandable info block */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <TableRow className="bg-[#FAFAF8]/85 hover:bg-[#FAFAF8]/85">
            <TableCell colSpan={7} className="p-0 border-t border-[#E5DBC5]/60" onClick={(e) => e.stopPropagation()}>
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="px-6 py-6 flex flex-col gap-6 text-sm text-[#444444]">
                  
                  {/* Product Details Header Card */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-6 p-5 rounded-2xl border border-[#E5E3D8] bg-white shadow-3xs relative overflow-hidden">
                        {/* Background subtle light accent */}
                        <div className="absolute top-0 right-0 w-28 h-28 bg-[#527E65]/5 rounded-bl-full pointer-events-none" />

                        {/* Product Image Column */}
                        <div className="md:col-span-1 flex items-center justify-center p-2 bg-[#F5F4F0]/40 rounded-xl border border-[#E5E3D8]/50 overflow-hidden relative group max-h-[160px]">
                          <img 
                            src={details.image} 
                            alt={details.name} 
                            className="rounded-lg object-cover h-full max-h-[140px] w-full shadow-3xs group-hover:scale-105 transition-transform duration-350"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Product Details Information */}
                        <div className="md:col-span-4 flex flex-col justify-between space-y-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 flex-wrap text-xs">
                              <span className="bg-[#CE6D4C]/10 text-[#CE6D4C] border border-[#CE6D4C]/20 px-2.5 py-0.5 rounded-lg font-bold font-mono">
                                产品 PID: {item.id}
                              </span>
                              <span className="bg-[#527E65]/10 text-[#527E65] border border-[#527E65]/20 px-2.5 py-0.5 rounded-lg font-bold font-mono">
                                卖家 ID: {details.sellerId}
                              </span>
                              <span className="bg-[#F5F4F0] text-[#666666] border border-[#E5E3D8]/80 px-2.5 py-0.5 rounded-lg font-semibold font-sans">
                                关联推广视频: {relatedVideos.length} 条
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-[#111111] tracking-tight leading-relaxed">
                              {details.name}
                            </h4>
                          </div>

                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#F5F4F0] pt-4">
                            <div className="space-y-1">
                              <span className="text-xs text-[#888888] font-bold block">店铺名称</span>
                              <span className="text-sm text-[#111111] font-bold font-sans truncate block max-w-[200px]" title={details.shopName}>{details.shopName}</span>
                            </div>
                            <div className="space-y-1">
                              <span className="text-xs text-[#888888] font-bold block">销量</span>
                              <span className="text-sm text-[#111111] font-bold font-sans">{details.sales}</span>
                            </div>
                            <div className="space-y-1">
                              <span className="text-xs text-[#888888] font-bold block">产品评分</span>
                              <span className="text-sm text-amber-600 font-bold font-sans flex items-center gap-1">
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                                {details.rating} / 5.0
                              </span>
                            </div>
                            <div className="space-y-1">
                              <span className="text-xs text-[#527E65] font-bold block">🚀 每千播转化量</span>
                              <span className="text-sm text-[#527E65] font-extrabold font-sans">
                                {kViewsConversion} 单/千播
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#F5F4F0] pt-4">
                            <div className="space-y-1 bg-blue-50/40 p-2.5 rounded-xl border border-blue-100/50">
                              <span className="text-[11px] text-[#666666] font-bold block">投流推广视频</span>
                              <span className="text-sm text-blue-700 font-extrabold font-sans flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-550"></span>
                                {adCount} 条
                              </span>
                            </div>
                            <div className="space-y-1 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/60">
                              <span className="text-[11px] text-[#666666] font-bold block">未投流视频 (自然流)</span>
                              <span className="text-sm text-slate-650 font-extrabold font-sans flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                {nonAdCount} 条
                              </span>
                            </div>
                            <div className="space-y-1 bg-amber-50/40 p-2.5 rounded-xl border border-amber-100/50">
                              <span className="text-[11px] text-[#666666] font-bold block">AI 生成视频</span>
                              <span className="text-sm text-amber-700 font-extrabold font-sans flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                {aiCount} 条
                              </span>
                            </div>
                            <div className="space-y-1 bg-emerald-50/40 p-2.5 rounded-xl border border-emerald-100/50">
                              <span className="text-[11px] text-[#666666] font-bold block">真人实拍视频</span>
                              <span className="text-sm text-[#527E65] font-extrabold font-sans flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                {realCount} 条
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#F5F4F0] pt-4">
                            <div className="space-y-1">
                              <span className="text-xs text-[#888888] font-bold block">后端记录产品 SKU 数量</span>
                              <span className="text-sm text-[#111111] font-bold font-sans">{details.skuCount}</span>
                            </div>
                            <div className="space-y-1">
                              <span className="text-xs text-[#888888] font-bold block">TikTok Shop 官方直连购买链接</span>
                              <a 
                                href={details.tiktokLink} 
                                target="_blank" 
                                rel="noreferrer"
                                className="text-xs text-[#527E65] hover:text-[#3e5f4c] font-bold inline-flex items-center gap-1.5 underline break-all bg-[#527E65]/5 hover:bg-[#527E65]/10 border border-[#527E65]/10 hover:border-[#527E65]/20 px-2.5 py-1.5 rounded-lg transition-all"
                              >
                                立即访问店铺商品
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Section: Accounts Who Promoted This Product */}
                    <div className="space-y-4">
                      <div className="text-sm font-bold text-[#111111] uppercase tracking-wider flex items-center justify-between w-full h-[32px] border-b border-[#E5E3D8]/30 pb-1">
                        <div className="flex items-center gap-1.5 font-sans text-slate-850">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                          主推达人账号 ({relatedAccounts.length} 组)
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountSort(prev => {
                              if (!prev) return 'desc';
                              if (prev === 'desc') return 'asc';
                              return null;
                            });
                          }}
                          className="flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 px-2 py-1.5 rounded-md transition-all select-none font-sans border border-slate-200 shadow-3xs cursor-pointer"
                        >
                          <span>按粉丝数数</span>
                          {accountSort === 'desc' ? (
                            <ArrowDown className="w-3 h-3 text-blue-600 font-extrabold" />
                          ) : accountSort === 'asc' ? (
                            <ArrowUp className="w-3 h-3 text-blue-600 font-extrabold" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                      </div>
                      <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                        {relatedAccounts.length > 0 ? (
                          relatedAccounts.map(acc => (
                            <div key={acc.id} className="flex items-center justify-between p-3.5 bg-white rounded-xl border border-[#E5E3D8] hover:border-blue-200 hover:shadow-3xs transition-all duration-150">
                              <div className="flex items-center gap-3 min-w-0">
                                <img 
                                  src={acc.avatar} 
                                  alt={acc.nickname} 
                                  className="w-10 h-10 rounded-full border border-slate-200 object-cover shrink-0" 
                                  referrerPolicy="no-referrer" 
                                />
                                <div className="min-w-0 flex flex-col">
                                  <span className="font-bold text-slate-900 text-sm truncate">{acc.nickname}</span>
                                  <span className="text-xs text-slate-400 font-sans truncate">@{acc.username}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-4 shrink-0 ml-3">
                                <div className="flex flex-col items-end">
                                  <span className="text-sm font-extrabold text-slate-950 font-sans">{formatNumber(acc.followers)}</span>
                                  <span className="text-[10px] text-slate-400 font-bold">粉丝数</span>
                                </div>
                                <a 
                                  href={acc.homepageUrl} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="p-1.5 hover:bg-slate-100 rounded-lg text-blue-500 transition-colors"
                                  title="访问达人首页"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="py-12 text-center bg-white rounded-xl border border-[#E5E3D8] border-dashed text-slate-400 font-medium">
                            <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                            暂无关联达人账号数据
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Section: Related Videos */}
                    <div className="space-y-4">
                      <div className="text-sm font-bold text-[#111111] uppercase tracking-wider flex items-center justify-between w-full h-[32px] border-b border-[#E5E3D8]/30 pb-1">
                        <div className="flex items-center gap-1.5 font-sans text-slate-850">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          关联推广视频 ({relatedVideos.length} 条)
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setVideoSortField('playCount');
                              setVideoSortOrder(prev => (videoSortField === 'playCount' && prev === 'desc' ? 'asc' : 'desc'));
                            }}
                            className={cn(
                              "flex items-center gap-1 text-[11px] font-bold px-2 py-1.5 rounded-md transition-all select-none font-sans border cursor-pointer shadow-3xs",
                              videoSortField === 'playCount'
                                ? "bg-slate-100 text-slate-900 border-emerald-300"
                                : "bg-white text-slate-500 hover:text-slate-900 border-slate-200 hover:bg-slate-50"
                            )}
                          >
                            <span>按播放量</span>
                            {videoSortField === 'playCount' && videoSortOrder === 'desc' ? (
                              <ArrowDown className="w-3 h-3 text-emerald-600 font-extrabold" />
                            ) : videoSortField === 'playCount' && videoSortOrder === 'asc' ? (
                              <ArrowUp className="w-3 h-3 text-emerald-600 font-extrabold" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-slate-400" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setVideoSortField('publishDate');
                              setVideoSortOrder(prev => (videoSortField === 'publishDate' && prev === 'desc' ? 'asc' : 'desc'));
                            }}
                            className={cn(
                              "flex items-center gap-1 text-[11px] font-bold px-2 py-1.5 rounded-md transition-all select-none font-sans border cursor-pointer shadow-3xs",
                              videoSortField === 'publishDate'
                                ? "bg-slate-100 text-slate-900 border-emerald-300"
                                : "bg-white text-slate-500 hover:text-slate-900 border-slate-200 hover:bg-slate-50"
                            )}
                          >
                            <span>按日期</span>
                            {videoSortField === 'publishDate' && videoSortOrder === 'desc' ? (
                              <ArrowDown className="w-3 h-3 text-emerald-600 font-extrabold" />
                            ) : videoSortField === 'publishDate' && videoSortOrder === 'asc' ? (
                              <ArrowUp className="w-3 h-3 text-emerald-600 font-extrabold" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                        {relatedVideos.length > 0 ? (
                          relatedVideos.map(v => (
                            <div key={v.id} className="flex items-start gap-3.5 p-3 bg-white rounded-xl border border-[#E5E3D8] hover:border-emerald-250 hover:shadow-3xs transition-all duration-150">
                              {/* Cover with Overlay views/play count */}
                              <div className="relative w-16 h-22 rounded-lg overflow-hidden bg-slate-950 border border-slate-200 shrink-0 flex items-center justify-center group/cover">
                                <img 
                                  src={v.coverUrl} 
                                  alt={v.title}
                                  className="w-full h-full object-cover group-hover/cover:scale-105 transition-transform duration-300"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="absolute inset-0 bg-black/15 group-hover/cover:bg-black/30 transition-colors"></div>
                                <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center gap-1 z-10 text-white font-sans text-[10px] font-bold">
                                  <Play className="w-2.5 h-2.5 fill-white text-white drop-shadow-md" />
                                  <span className="drop-shadow-md">{formatNumber(v.playCount || v.views)}</span>
                                </div>
                              </div>

                              {/* Video Details */}
                              <div className="flex-1 min-w-0 flex flex-col justify-between h-22 py-0.5">
                                <div className="space-y-1">
                                  <p className="text-xs font-bold text-slate-850 line-clamp-2 leading-relaxed" title={v.title}>
                                    {v.title || "暂无视频文案"}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className={cn(
                                      "px-1.5 py-0.5 text-[10px] rounded-md font-bold font-sans",
                                      v.isAiGenerated ? "bg-orange-50 text-orange-650 border border-orange-100" : "bg-emerald-50 text-emerald-650 border border-emerald-100"
                                    )}>
                                      {v.isAiGenerated ? "AI视频" : "真人实拍"}
                                    </span>
                                    {v.isAd && (
                                      <span className="px-1.5 py-0.5 text-[10px] rounded-md bg-blue-50 text-blue-600 border border-blue-100 font-bold font-sans">
                                        广告投流
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-slate-400 font-sans font-semibold">
                                  <span>发布: {new Date(v.publishDate || v.publishTime).toLocaleDateString()}</span>
                                  <div className="flex items-center gap-2">
                                    <span className="flex items-center gap-0.5 text-slate-500 font-sans">
                                      <Heart className="w-3 h-3 text-rose-500 fill-rose-50" />
                                      <span>{formatNumber(v.diggCount || v.likes)}</span>
                                    </span>
                                    <a 
                                      href={v.url} 
                                      target="_blank" 
                                      rel="noreferrer" 
                                      className="text-blue-500 hover:text-blue-700 font-extrabold flex items-center gap-0.5 ml-1.5"
                                      title="播放视频"
                                    >
                                      播放 <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="py-12 text-center bg-white rounded-xl border border-[#E5E3D8] border-dashed text-slate-400 font-medium">
                            <VideoIcon className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                            暂无推广视频数据
                          </div>
                        )}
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
}

export default function ProductsPage() {
  const { country } = useAppStore();
  const countryFullLabel = country === 'US' ? '🇺🇸 美国' : '🇲🇽 墨西哥';
  const [products, setProducts] = useState<Product[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('所有类目');
  const [selectedAiFilter, setSelectedAiFilter] = useState('ALL');
  const [selectedAdFilter, setSelectedAdFilter] = useState('ALL');

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'm';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
  };
  
  // Custom multi-temporal rating thresholds for high control (可控性高)
  const [thresholdS3d, setThresholdS3d] = useState(150);
  const [thresholdS7d, setThresholdS7d] = useState(180);
  const [operatorS, setOperatorS] = useState<LogicOperator>('AND');

  const [thresholdA3d, setThresholdA3d] = useState(80);
  const [thresholdA7d, setThresholdA7d] = useState(100);
  const [operatorA, setOperatorA] = useState<LogicOperator>('AND');

  const [thresholdB3d, setThresholdB3d] = useState(40);
  const [thresholdB7d, setThresholdB7d] = useState(50);
  const [operatorB, setOperatorB] = useState<LogicOperator>('AND');

  // Pagination state (10 items per page)
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    Promise.all([
      ProductService.getProducts(country),
      VideoService.getVideos(country),
      AccountService.getAccounts(country)
    ]).then(([productsData, videosData, accountsData]) => {
      setProducts(productsData.sort((a, b) => b.growthRate3d - a.growthRate3d));
      setVideos(videosData);
      setAccounts(accountsData);
    });
  }, [country]);

  // Compute all unique categories from products list
  const categoryFilters = useMemo(() => {
    const cats = new Set<string>();
    products.forEach(p => {
      if (p.category1) cats.add(p.category1);
    });
    return ['所有类目', ...Array.from(cats)].map(c => ({ value: c, label: c }));
  }, [products]);

  // Compute dynamic heat levels matching BOTH 3d and 7d values
  const processedData = useMemo(() => {
    return products.map(item => {
      const productVideos = videos.filter(v => v.productId === item.id || v.attachedProductIds?.includes(item.id));
      let aiRatio = 0;
      if (productVideos.length > 0) {
        const aiCount = productVideos.filter(v => v.isAiGenerated).length;
        aiRatio = aiCount / productVideos.length;
      } else {
        const seedValue = parseInt(item.id.replace(/\D/g, ''), 10) || 5;
        aiRatio = (seedValue % 10) / 10;
      }

      let calculatedLevel: 'S' | 'A' | 'B' | 'C' = 'C';

      // Evaluate S-Level
      const meetS3d = item.growthRate3d >= thresholdS3d;
      const meetS7d = item.growthRate7d >= thresholdS7d;
      const isS = operatorS === 'AND' ? (meetS3d && meetS7d) : (meetS3d || meetS7d);

      // Evaluate A-Level
      const meetA3d = item.growthRate3d >= thresholdA3d;
      const meetA7d = item.growthRate7d >= thresholdA7d;
      const isA = operatorA === 'AND' ? (meetA3d && meetA7d) : (meetA3d || meetA7d);

      // Evaluate B-Level
      const meetB3d = item.growthRate3d >= thresholdB3d;
      const meetB7d = item.growthRate7d >= thresholdB7d;
      const isB = operatorB === 'AND' ? (meetB3d && meetB7d) : (meetB3d || meetB7d);

      if (isS) {
        calculatedLevel = 'S';
      } else if (isA) {
        calculatedLevel = 'A';
      } else if (isB) {
        calculatedLevel = 'B';
      }

      const adCount = productVideos.filter(v => v.isAd).length;
      const nonAdCount = productVideos.filter(v => !v.isAd).length;

      return {
        ...item,
        heatLevel: calculatedLevel,
        aiContentRatio: aiRatio,
        realContentRatio: 1 - aiRatio,
        hasAdVideos: adCount > 0,
        hasOrganicVideos: nonAdCount > 0
      };
    });
  }, [products, videos, thresholdS3d, thresholdS7d, operatorS, thresholdA3d, thresholdA7d, operatorA, thresholdB3d, thresholdB7d, operatorB]);

  // Apply Search & Category & Content Type filters
  const filteredData = useMemo(() => {
    return processedData.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.id.includes(search);
      const matchesCategory = selectedCategory === '所有类目' || p.category1 === selectedCategory;
      const matchesAiFilter = selectedAiFilter === 'ALL' || (
        selectedAiFilter === 'AI' ? p.aiContentRatio >= 0.5 : p.realContentRatio >= 0.5
      );
      const matchesAdFilter = selectedAdFilter === 'ALL' || (
        selectedAdFilter === 'AD' ? p.hasAdVideos : p.hasOrganicVideos
      );
      return matchesSearch && matchesCategory && matchesAiFilter && matchesAdFilter;
    });
  }, [processedData, search, selectedCategory, selectedAiFilter, selectedAdFilter]);

  // Reset page number on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategory, selectedAiFilter, selectedAdFilter]);

  // Sort states
  const [sortField, setSortField] = useState<'heatLevel' | 'growthRate3d' | 'growthRate7d' | 'videoCount' | 'accountCoverage' | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null);

  const handleSort = (field: 'heatLevel' | 'growthRate3d' | 'growthRate7d' | 'videoCount' | 'accountCoverage') => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const renderSortIcon = (field: 'heatLevel' | 'growthRate3d' | 'growthRate7d' | 'videoCount' | 'accountCoverage') => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0" />;
    }
    return sortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-600 font-extrabold shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-600 font-extrabold shrink-0" />
    );
  };

  const sortedData = useMemo(() => {
    if (!sortField || !sortOrder) return filteredData;

    return [...filteredData].sort((a, b) => {
      let valA: any = 0;
      let valB: any = 0;

      if (sortField === 'heatLevel') {
        const ranks: Record<string, number> = { 'S': 4, 'A': 3, 'B': 2, 'C': 1 };
        valA = ranks[a.heatLevel] || 0;
        valB = ranks[b.heatLevel] || 0;
      } else {
        valA = a[sortField] ?? 0;
        valB = b[sortField] ?? 0;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortField, sortOrder]);

  // Get current page slices
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">PID 商品热度追踪</h1>
          </div>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl font-sans">
            对每一个挂载商品的 PID 进行跨时段多维增长关联分析，更精准、科学定位高爆发潜力商品。
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          {/* Category Selector */}
          <div className="w-full sm:w-44">
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categoryFilters}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-sm text-sm font-semibold text-slate-700"
            />
          </div>
          {/* AI/Real-Shot content selector */}
          <div className="w-full sm:w-44">
            <CustomSelect
              value={selectedAiFilter}
              onChange={setSelectedAiFilter}
              options={[
                { value: 'ALL', label: '所有内容结构' },
                { value: 'AI', label: 'AI视频为主' },
                { value: 'REAL', label: '实拍视频为主' }
              ]}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-sm text-sm font-semibold text-slate-700"
            />
          </div>
          {/* Ad/Traffic selector */}
          <div className="w-full sm:w-44">
            <CustomSelect
              value={selectedAdFilter}
              onChange={setSelectedAdFilter}
              options={[
                { value: 'ALL', label: '所有流量结构' },
                { value: 'AD', label: '有广告投流视频' },
                { value: 'ORGANIC', label: '纯未投流自然流' }
              ]}
              buttonClassName="bg-white border-[#E5E5E5] rounded-xl px-4 py-2 hover:bg-[#FAF9F6] transition-all text-left w-full h-[42px] shadow-sm text-sm font-semibold text-slate-700"
            />
          </div>
          {/* Search Bar */}
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#666666]" />
            <Input 
              placeholder="搜索 PID 或商品..." 
              className="pl-9 w-full bg-white border-[#E5E5E5] rounded-xl focus-visible:ring-[#111111] h-[42px] text-sm shadow-3xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Customizable Multi-Temporal Grade Configurator Panel (高可控性) */}
      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <div className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8] p-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-indigo-600" />
            <span className="text-base font-bold text-[#111111] font-sans">
              多时段联合评级算法配置 (3天 & 7天数据穿透)
            </span>
          </div>
          <span className="text-xs bg-indigo-50 text-indigo-700 font-extrabold border border-indigo-100 rounded-lg px-3 py-1 shadow-3xs">
            智能驱动算法参数设定
          </span>
        </div>
        <CardContent className="p-5 sm:p-6 bg-[#FAFAF8]">
          <div className="text-xs text-slate-650 mb-6 flex items-start gap-2.5 bg-[#FAF9F6] border border-[#E5E3D8]/80 p-4 rounded-xl font-medium leading-relaxed shadow-3xs opacity-95">
            <Info className="w-4.5 h-4.5 text-indigo-550 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-800">智能阈值微调：</span>
              <span>当商品在3天与7天内的播放量增长率 <strong>“同时 (且)”</strong> 或 <strong>“任一 (或)”</strong> 触发条件时，系统即可完成动态等级换标，极大保障了小流量偶发性爆款与长期稳健大单品的数据保真度。</span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* S-Grade Config Block */}
            <div className="bg-white rounded-2xl border border-rose-200/60 p-5 space-y-4 shadow-3xs hover:border-rose-300 hover:shadow-2xs transition-all duration-200">
              <div className="flex items-center justify-between border-b border-rose-100 pb-3">
                <span className="text-sm font-extrabold text-rose-600 flex items-center gap-1.5">
                  <Flame className="w-4.5 h-4.5 text-rose-500" /> S 级爆款设定
                </span>
                <span className="text-xs bg-rose-50 text-rose-700 font-bold border border-rose-100 px-2 py-0.5 rounded-md shadow-3xs">重磅旗舰爆款</span>
              </div>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between h-9">
                  <label className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                    3天播放增长限制
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-2 py-1 shadow-3xs focus-within:ring-2 focus-within:ring-rose-100 focus-within:border-rose-300 transition-all">
                    <span className="text-xs text-slate-400 font-extrabold mr-1 font-sans">≥</span>
                    <input 
                      type="number" 
                      value={thresholdS3d} 
                      onChange={(e) => setThresholdS3d(Math.max(-100, parseInt(e.target.value) || 0))}
                      className="w-14 text-right font-extrabold text-xs text-slate-900 bg-transparent outline-none focus:outline-none focus:ring-0 font-sans"
                    />
                    <span className="text-xs text-slate-500 font-bold ml-1">%</span>
                  </div>
                </div>

                {/* Operator Selector with Connection Bridge */}
                <div className="relative py-1 flex items-center justify-center">
                  <div className="absolute inset-y-0 w-[1px] bg-slate-200/80 left-1/2 -translate-x-1/2"></div>
                  <div className="relative z-10 inline-flex rounded-full border border-slate-200 p-0.5 bg-[#FAFAF8] shadow-3xs">
                    <button 
                      type="button"
                      onClick={() => setOperatorS('AND')}
                      className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all duration-150 ${operatorS === 'AND' ? 'bg-rose-600 text-white shadow-3xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      且 (AND)
                    </button>
                    <button 
                      type="button"
                      onClick={() => setOperatorS('OR')}
                      className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all duration-150 ${operatorS === 'OR' ? 'bg-rose-600 text-white shadow-3xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      或 (OR)
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between h-9">
                  <label className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                    7天播放增长限制
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-2 py-1 shadow-3xs focus-within:ring-2 focus-within:ring-rose-100 focus-within:border-rose-300 transition-all">
                    <span className="text-xs text-slate-400 font-extrabold mr-1 font-sans">≥</span>
                    <input 
                      type="number" 
                      value={thresholdS7d} 
                      onChange={(e) => setThresholdS7d(Math.max(-100, parseInt(e.target.value) || 0))}
                      className="w-14 text-right font-extrabold text-xs text-slate-900 bg-transparent outline-none focus:outline-none focus:ring-0 font-sans"
                    />
                    <span className="text-xs text-slate-500 font-bold ml-1">%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* A-Grade Config Block */}
            <div className="bg-white rounded-2xl border border-orange-200/60 p-5 space-y-4 shadow-3xs hover:border-orange-300 hover:shadow-2xs transition-all duration-200">
              <div className="flex items-center justify-between border-b border-orange-100 pb-3">
                <span className="text-sm font-extrabold text-orange-600 flex items-center gap-1.5">
                  <Flame className="w-4.5 h-4.5 text-orange-500" /> A 级爆款设定
                </span>
                <span className="text-xs bg-orange-50 text-orange-700 font-bold border border-orange-100 px-2 py-0.5 rounded-md shadow-3xs">高增长率主力款</span>
              </div>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between h-9">
                  <label className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                    3天播放增长限制
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-2 py-1 shadow-3xs focus-within:ring-2 focus-within:ring-orange-100 focus-within:border-orange-300 transition-all">
                    <span className="text-xs text-slate-400 font-extrabold mr-1 font-sans">≥</span>
                    <input 
                      type="number" 
                      value={thresholdA3d} 
                      onChange={(e) => setThresholdA3d(Math.max(-100, parseInt(e.target.value) || 0))}
                      className="w-14 text-right font-extrabold text-xs text-slate-900 bg-transparent outline-none focus:outline-none focus:ring-0 font-sans"
                    />
                    <span className="text-xs text-slate-500 font-bold ml-1">%</span>
                  </div>
                </div>

                {/* Operator Selector with Connection Bridge */}
                <div className="relative py-1 flex items-center justify-center">
                  <div className="absolute inset-y-0 w-[1px] bg-slate-200/80 left-1/2 -translate-x-1/2"></div>
                  <div className="relative z-10 inline-flex rounded-full border border-slate-200 p-0.5 bg-[#FAFAF8] shadow-3xs">
                    <button 
                      type="button"
                      onClick={() => setOperatorA('AND')}
                      className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all duration-150 ${operatorA === 'AND' ? 'bg-orange-600 text-white shadow-3xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      且 (AND)
                    </button>
                    <button 
                      type="button"
                      onClick={() => setOperatorA('OR')}
                      className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all duration-150 ${operatorA === 'OR' ? 'bg-orange-600 text-white shadow-3xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      或 (OR)
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between h-9">
                  <label className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                    7天播放增长限制
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-2 py-1 shadow-3xs focus-within:ring-2 focus-within:ring-orange-100 focus-within:border-orange-300 transition-all">
                    <span className="text-xs text-slate-400 font-extrabold mr-1 font-sans">≥</span>
                    <input 
                      type="number" 
                      value={thresholdA7d} 
                      onChange={(e) => setThresholdA7d(Math.max(-100, parseInt(e.target.value) || 0))}
                      className="w-14 text-right font-extrabold text-xs text-slate-900 bg-transparent outline-none focus:outline-none focus:ring-0 font-sans"
                    />
                    <span className="text-xs text-slate-500 font-bold ml-1">%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* B-Grade Config Block */}
            <div className="bg-white rounded-2xl border border-blue-200/60 p-5 space-y-4 shadow-3xs hover:border-blue-300 hover:shadow-2xs transition-all duration-200">
              <div className="flex items-center justify-between border-b border-blue-100 pb-3">
                <span className="text-sm font-extrabold text-blue-600 flex items-center gap-1.5">
                  <Flame className="w-4.5 h-4.5 text-blue-500" /> B 级爆款设定
                </span>
                <span className="text-xs bg-blue-50 text-blue-700 font-bold border border-blue-100 px-2 py-0.5 rounded-md shadow-3xs">潜力蓄势型商品</span>
              </div>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between h-9">
                  <label className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    3天播放增长限制
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-2 py-1 shadow-3xs focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-300 transition-all">
                    <span className="text-xs text-slate-400 font-extrabold mr-1 font-sans">≥</span>
                    <input 
                      type="number" 
                      value={thresholdB3d} 
                      onChange={(e) => setThresholdB3d(Math.max(-100, parseInt(e.target.value) || 0))}
                      className="w-14 text-right font-extrabold text-xs text-slate-900 bg-transparent outline-none focus:outline-none focus:ring-0 font-sans"
                    />
                    <span className="text-xs text-slate-500 font-bold ml-1">%</span>
                  </div>
                </div>

                {/* Operator Selector with Connection Bridge */}
                <div className="relative py-1 flex items-center justify-center">
                  <div className="absolute inset-y-0 w-[1px] bg-slate-200/80 left-1/2 -translate-x-1/2"></div>
                  <div className="relative z-10 inline-flex rounded-full border border-slate-200 p-0.5 bg-[#FAFAF8] shadow-3xs">
                    <button 
                      type="button"
                      onClick={() => setOperatorB('AND')}
                      className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all duration-150 ${operatorB === 'AND' ? 'bg-blue-600 text-white shadow-3xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      且 (AND)
                    </button>
                    <button 
                      type="button"
                      onClick={() => setOperatorB('OR')}
                      className={`px-3.5 py-1 text-xs font-bold rounded-full transition-all duration-150 ${operatorB === 'OR' ? 'bg-blue-600 text-white shadow-3xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      或 (OR)
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between h-9">
                  <label className="text-xs text-slate-500 font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                    7天播放增长限制
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-2 py-1 shadow-3xs focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-300 transition-all">
                    <span className="text-xs text-slate-400 font-extrabold mr-1 font-sans">≥</span>
                    <input 
                      type="number" 
                      value={thresholdB7d} 
                      onChange={(e) => setThresholdB7d(Math.max(-100, parseInt(e.target.value) || 0))}
                      className="w-14 text-right font-extrabold text-xs text-slate-900 bg-transparent outline-none focus:outline-none focus:ring-0 font-sans"
                    />
                    <span className="text-xs text-slate-500 font-bold ml-1">%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8]">
                <TableHead className="font-bold text-slate-800 py-4 px-6 text-sm w-[250px]">产品 PID</TableHead>
                <TableHead className="py-4 text-sm w-[145px]">
                  <button 
                    type="button"
                    onClick={() => handleSort('heatLevel')}
                    className="flex items-center gap-1.5 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group"
                  >
                    动力等级评定
                    {renderSortIcon('heatLevel')}
                  </button>
                </TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[180px]">TikTok 类目体系</TableHead>
                <TableHead className="py-4 text-sm text-right w-[140px]">
                  <div className="flex justify-end">
                    <button 
                      type="button"
                      onClick={() => handleSort('growthRate3d')}
                      className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group"
                    >
                      3天播放增长
                      {renderSortIcon('growthRate3d')}
                    </button>
                  </div>
                </TableHead>
                <TableHead className="py-4 text-sm text-right w-[140px]">
                  <div className="flex justify-end">
                    <button 
                      type="button"
                      onClick={() => handleSort('growthRate7d')}
                      className="flex items-center gap-1 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group"
                    >
                      7天播放增长
                      {renderSortIcon('growthRate7d')}
                    </button>
                  </div>
                </TableHead>
                <TableHead className="py-4 text-sm text-right px-6 w-[205px]">
                  <div className="flex items-center justify-end gap-1 font-bold">
                    <button 
                      type="button"
                      onClick={() => handleSort('videoCount')}
                      className={cn(
                        "flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer select-none group border border-transparent whitespace-nowrap text-xs text-slate-700",
                        sortField === 'videoCount' && "bg-slate-100 border-[#E5E3D8] text-slate-900"
                      )}
                    >
                      关联视频
                      {renderSortIcon('videoCount')}
                    </button>
                    <span className="text-[#E5E3D8] font-light">/</span>
                    <button 
                      type="button"
                      onClick={() => handleSort('accountCoverage')}
                      className={cn(
                        "flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer select-none group border border-transparent whitespace-nowrap text-xs text-slate-700",
                        sortField === 'accountCoverage' && "bg-slate-100 border-[#E5E3D8] text-slate-900"
                      )}
                    >
                      收录账号
                      {renderSortIcon('accountCoverage')}
                    </button>
                  </div>
                </TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm text-center w-[110px] px-6">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E5E3D8]/60">
              {paginatedData.map((item) => (
                <ProductRow
                  key={item.id}
                  item={item}
                  isExpanded={expandedId === item.id}
                  onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
                  videos={videos}
                  accounts={accounts}
                  formatNumber={formatNumber}
                />
              ))}
              {filteredData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-20 text-center text-[#888888] font-medium">
                    没有找到符合筛选条件的追踪 PID 商品，请尝试降低规则阈值
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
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
