import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { motion } from 'framer-motion';
import { Archive, Clock, Database, DatabaseBackup, History } from 'lucide-react';

const snapshots = [
  { id: 'snp_1', date: '2026-05-21', size: '12.4 GB', accounts: 2541, videos: 45102, status: '已封存', duration: '永久保持' },
  { id: 'snp_2', date: '2026-05-20', size: '11.8 GB', accounts: 2480, videos: 40300, status: '已封存', duration: '永久保持' },
  { id: 'snp_3', date: '2026-05-19', size: '10.2 GB', accounts: 2310, videos: 38902, status: '已封存', duration: '永久保持' },
];

export default function RetentionPage() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start justify-between mb-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">数据快照与时间轴</h1>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl">
            对 TikTok 监控账号、产品 PID 及带货视频实施每天定时数据切片与封存，保证历史链路及流速穿透可逆。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-white border-[#E5E3D8] rounded-[16px] overflow-hidden shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] hover:border-[#475569]/40 hover:shadow-xs transition-all duration-200">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-[#888888] uppercase tracking-wider mb-1">已累计数据包大小</div>
              <div className="text-2xl font-bold text-[#111111] font-sans">145.8 <span className="text-xs text-[#888888] font-normal">GB</span></div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center border border-orange-100 shrink-0">
              <Database className="w-6 h-6 text-orange-600 animate-none" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white border-[#E5E3D8] rounded-[16px] overflow-hidden shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] hover:border-[#475569]/40 hover:shadow-xs transition-all duration-200">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-[#888888] uppercase tracking-wider mb-1">历史记录总天数</div>
              <div className="text-2xl font-bold text-[#111111] font-sans">342 <span className="text-xs text-[#888888] font-normal">天</span></div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center border border-indigo-100 shrink-0">
              <History className="w-6 h-6 text-indigo-600 animate-none" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-white border-[#E5E3D8] rounded-[16px] overflow-hidden shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] hover:border-[#475569]/40 hover:shadow-xs transition-all duration-200">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-[#888888] uppercase tracking-wider mb-1">每日定时快照</div>
              <div className="text-2xl font-bold text-emerald-700 font-sans">正常执行中</div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100 shrink-0">
              <Clock className="w-6 h-6 text-emerald-600 animate-none animate-spin-slow" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8]">
                <TableHead className="font-bold text-slate-800 py-4 px-6 text-sm">快照打包日期</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[150px]">数据包容量</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm text-right w-[180px]">留存 TikTok 账号总数</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm text-right w-[180px]">历史核发视频总数</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[160px]">过期清理策略</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm text-right px-6 w-[200px]">快照数据回滚操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E5E3D8]/60">
              {snapshots.map((snap) => (
                <TableRow key={snap.id} className="transition-colors hover:bg-[#FAFAF8] border-b border-[#E5E3D8]/40">
                  <TableCell className="py-5 px-6 font-bold text-slate-900 text-sm flex items-center">
                    <DatabaseBackup className="w-4.5 h-4.5 mr-2 text-slate-400 mt-0.5 shrink-0" />
                    <span>{snap.date}</span>
                  </TableCell>
                  <TableCell className="py-5 font-semibold text-slate-650 text-sm">{snap.size}</TableCell>
                  <TableCell className="py-5 text-right font-mono font-bold text-slate-700 text-sm">{snap.accounts.toLocaleString()}</TableCell>
                  <TableCell className="py-5 text-right font-mono font-bold text-slate-700 text-sm">{snap.videos.toLocaleString()}</TableCell>
                  <TableCell className="py-5">
                    <span className="text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-md text-xs font-bold shrink-0">{snap.duration}</span>
                  </TableCell>
                  <TableCell className="py-5 text-right px-6">
                    <button className="text-sm font-bold text-blue-600 hover:text-blue-800 cursor-pointer transition-colors">加载此快照</button>
                    <span className="text-[#EAE9E5] mx-2">|</span>
                    <button className="text-sm font-bold text-slate-500 hover:text-slate-800 cursor-pointer transition-colors">导出冷备份</button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </motion.div>
  );
}
