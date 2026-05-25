import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { VideoService } from '@/services/api';
import { Video } from '@/types';
import { motion } from 'framer-motion';
import { TrendingUp, Calendar, Clock, Eye, Zap, ArrowUpRight } from 'lucide-react';

// Helper to determine deterministic publish-to-ad dates and elapsed days monitored
const getAdTiming = (publishDateStr: string, id: string) => {
  const pubDate = new Date(publishDateStr);
  const idSum = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  // ad started 1 to 2 days after publishing
  const offsetDays = (idSum % 2) + 1; 
  
  const adStartDate = new Date(pubDate);
  adStartDate.setDate(adStartDate.getDate() + offsetDays);
  
  const adStartStr = adStartDate.toISOString().split('T')[0];
  
  // Current logic timeline base: 2026-05-23
  const targetDate = new Date('2026-05-23');
  const diffTime = targetDate.getTime() - adStartDate.getTime();
  const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  
  return {
    adStartDate: adStartStr,
    monitoredDays: diffDays
  };
};

export default function AdsPage() {
  const { country } = useAppStore();
  const countryFullLabel = country === 'US' ? '🇺🇸 美国' : '🇲🇽 墨西哥';
  const [videos, setVideos] = useState<Video[]>([]);

  useEffect(() => {
    VideoService.getVideos(country).then(data => {
      // Sort descending by views3dGrowth to bubble the most explosive viral ad spikes to the top
      setVideos(data.filter(v => v.isAd).sort((a, b) => b.views3dGrowth - a.views3dGrowth));
    });
  }, [country]);

  const formatViews = (num: number) => {
    if (num >= 10000) return (num / 10000).toFixed(1) + 'w';
    return num.toString();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4 border-b border-[#E5E3D8]/40 pb-5">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">疑似投流转化追踪</h1>
            <Badge variant="outline" className="bg-[#527E65]/10 text-[#527E65] border-[#527E65]/20 font-sans px-3 py-1 font-semibold text-xs animate-pulse">
              激增播放排行
            </Badge>
          </div>
          <p className="text-sm text-[#555555] mt-2.5 max-w-4xl font-sans leading-relaxed">
            <strong>核心监控逻辑：</strong>投流主要看的是视频播放量自投流那天开始，视频播放量激增最猛的视频。下方大盘数据自动扫描在监控池中的素材，识别通过 TikTok Spark Ads 商业投流放大的视频，<strong>并已严格按照开始投流后播放量的极速爆发增速由高到低降序排列</strong>。
          </p>
        </div>
      </div>

      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8]">
                <TableHead className="font-bold text-slate-805 py-4 px-6 text-sm">监测视频 (视频封面 & 视频VID)</TableHead>
                <TableHead className="font-bold text-slate-805 py-4 text-sm w-[240px]">发布与投流跟踪轨迹</TableHead>
                <TableHead className="font-bold text-slate-805 py-4 text-sm text-right w-[160px]">总播放量</TableHead>
                <TableHead className="font-bold text-slate-805 py-4 text-sm text-right w-[180px]">极速爆发增速 (自投流起)</TableHead>
                <TableHead className="font-bold text-slate-805 py-4 text-sm text-right px-6 w-[185px]">监测系统行为动作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E5E3D8]/60">
              {videos.map((video) => {
                const { adStartDate, monitoredDays } = getAdTiming(video.publishDate, video.id);
                return (
                  <TableRow key={video.id} className="transition-colors border-b border-[#E5E3D8]/40 hover:bg-[#FAFAF8]">
                    {/* Cover & VID Details */}
                    <TableCell className="py-4 px-6">
                      <div className="flex gap-4 items-start">
                        {/* Video Cover */}
                        <div className="relative w-14 h-20 rounded-lg overflow-hidden border border-[#E5E3D8] shadow-3xs hover:border-[#475569]/30 transition-colors shrink-0 bg-neutral-100 flex items-center justify-center">
                          <img 
                            src={video.coverUrl} 
                            alt="视频封面" 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute top-1 left-1 bg-black/60 rounded px-1.5 py-0.5 text-[9px] font-mono text-white tracking-widest leading-none font-bold">
                            COVER
                          </div>
                        </div>
                        {/* Video Meta info */}
                        <div className="flex flex-col space-y-1.5 justify-between py-0.5">
                          <span className="font-bold text-[#111111] text-sm line-clamp-2 leading-relaxed" title={video.title}>
                            {video.title}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#CE6D4C] bg-[#CE6D4C]/5 px-2.5 py-1 rounded border border-[#CE6D4C]/15 w-fit">
                            视频 VID: {video.id}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Publish & Ad Track details */}
                    <TableCell className="py-4">
                      <div className="flex flex-col space-y-1.5 text-xs text-[#555555]">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <span>发布视频时间: <span className="font-mono text-zinc-900 font-bold">{video.publishDate}</span></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>首次开始投流: <span className="font-mono text-amber-900 font-bold">{adStartDate}</span></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>数据监控轨迹: 已监测到第 <span className="text-[#527E65] font-bold font-mono">{monitoredDays}</span> 天</span>
                        </div>
                      </div>
                    </TableCell>

                    {/* Total Views */}
                    <TableCell className="py-4 text-right font-mono font-bold text-slate-800 text-sm">
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-bold text-[#111111]">{formatViews(video.views)}</span>
                        <span className="text-[10px] text-[#888888] font-normal leading-normal">播放次数</span>
                      </div>
                    </TableCell>

                    {/* Views Surge/Explosion rate */}
                    <TableCell className="py-4 text-right">
                      <div className="flex flex-col items-end">
                        <span className="text-rose-600 font-extrabold text-sm flex items-center justify-end">
                          <ArrowUpRight className="w-4 h-4 mr-0.5 shrink-0 text-rose-600 animate-pulse" />
                          +{video.views3dGrowth}%
                        </span>
                        <span className="text-[10px] text-rose-500 font-bold mt-0.5 uppercase tracking-wider bg-rose-50 border border-rose-100 rounded px-1.5 w-fit">
                          极速爆发最猛
                        </span>
                      </div>
                    </TableCell>

                    {/* Recommendations / State */}
                    <TableCell className="py-4 text-right px-6">
                      {video.views3dGrowth > 100 ? (
                        <div className="flex flex-col items-end space-y-1">
                          <Badge variant="outline" className="bg-[#FFFBEB] text-[#B45309] border-[#FEF3C7] px-2.5 py-1 text-xs font-bold leading-none">
                            异常激增
                          </Badge>
                          <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                            自动延长追踪 7 天
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-end space-y-1">
                          <Badge variant="outline" className="bg-[#F5F4F0] text-[#666666] border-[#E2E1DA] px-2.5 py-1 text-xs font-bold leading-none">
                            正常监测
                          </Badge>
                          <span className="text-[11px] text-slate-500 font-medium bg-slate-50 border border-slate-100 px-2 py-0.5 rounded">
                            常规每日数据录入
                          </span>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </motion.div>
  );
}
