import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { AlertTriangle, TrendingDown, EyeOff, ActivitySquare } from 'lucide-react';

const mockAlerts: Array<{ id: string; time: string; type: string; target: string; desc: string; severity: string }> = [];

export default function AlertsPage() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start justify-between mb-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">异常监控与风控告警</h1>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl">
            实时侦测异常黑盒限流、非人道狂热投流及严重二剪盗版导致的达人与视频风控标记
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-rose-50/50 border-rose-200/80 rounded-[16px] shadow-[0_2px_12px_-4px_rgba(244,63,94,0.06)]">
          <CardContent className="p-6">
            <div className="flex items-center justify-between text-rose-800 font-bold mb-4 text-base">
              <span className="flex items-center"><AlertTriangle className="w-5 h-5 mr-2 text-rose-600 animate-pulse" />需立即处理阻断</span>
              <span className="text-3xl font-bold font-sans">3</span>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-amber-50/50 border-amber-200/80 rounded-[16px] shadow-[0_2px_12px_-4px_rgba(245,158,11,0.06)]">
          <CardContent className="p-6">
            <div className="flex items-center justify-between text-amber-800 font-bold mb-4 text-base">
              <span className="flex items-center"><ActivitySquare className="w-5 h-5 mr-2 text-amber-600" />投流异动频次</span>
              <span className="text-3xl font-bold font-sans">128</span>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-50 border-[#E5E3D8] rounded-[16px] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.03)]">
          <CardContent className="p-6">
            <div className="flex items-center justify-between text-slate-700 font-bold mb-4 text-base">
              <span className="flex items-center"><TrendingDown className="w-5 h-5 mr-2 text-slate-500" />疑似黑盒限流</span>
              <span className="text-3xl font-bold font-sans">45</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8]">
                <TableHead className="font-bold text-slate-800 py-4 px-6 text-sm w-[130px]">发生时间</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[130px]">严重等级</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[160px]">告警类型</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[220px]">监控对象</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm">具体细节分析</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm text-right px-6 w-[120px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E5E3D8]/60">
              {mockAlerts.map((alert) => (
                <TableRow key={alert.id} className="transition-colors hover:bg-[#FAFAF8] border-b border-[#E5E3D8]/40">
                  <TableCell className="py-5 px-6 font-mono text-sm font-bold text-slate-600">{alert.time}</TableCell>
                  <TableCell className="py-5">
                    {alert.severity === 'HIGH' && <Badge variant="outline" className="text-rose-700 bg-rose-50 border-rose-200 px-2.5 py-1 text-xs font-bold shrink-0">高风险阻断</Badge>}
                    {alert.severity === 'MEDIUM' && <Badge variant="outline" className="text-amber-700 bg-amber-50 border-amber-200 px-2.5 py-1 text-xs font-bold shrink-0">中频异动</Badge>}
                    {alert.severity === 'LOW' && <Badge variant="outline" className="text-slate-600 bg-slate-50 border-slate-200 px-2.5 py-1 text-xs font-bold shrink-0">观察记录</Badge>}
                  </TableCell>
                  <TableCell className="py-5 font-bold text-slate-900 text-sm">{alert.type}</TableCell>
                  <TableCell className="py-5 font-bold text-slate-600 text-sm font-mono">{alert.target}</TableCell>
                  <TableCell className="py-5 text-sm text-slate-600 font-medium leading-relaxed">{alert.desc}</TableCell>
                  <TableCell className="py-5 text-right px-6">
                    <button className="text-sm font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer">去处理</button>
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
