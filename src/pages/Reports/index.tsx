import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { FileText, Download, TrendingUp, Presentation, CheckCircle, EyeOff } from 'lucide-react';

const mockReports: Array<{ id: string; date: string; type: string; status: string; size: string }> = [];

export default function ReportsPage() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start justify-between mb-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">自动化数据报表</h1>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl">
            系统按设定的监控频次与多维流量算法，自动打包并输出爆款商品、疑向投流、及极度风控对象报表
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" className="text-[#111111] border-[#E5E5E5] hover:bg-[#FAF9F6] h-[42px] px-5 rounded-xl font-bold text-sm">
            <Presentation className="w-4.5 h-4.5 mr-2 text-indigo-500 animate-none" />
            生成全新战报
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card className="bg-white border-[#E5E3D8] rounded-[16px] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)]">
          <CardContent className="p-6">
            <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-rose-500" /> 报表预设配置模块
            </h3>
            <div className="space-y-2 mt-4 text-sm text-[#444444]">
              <div className="flex items-center justify-between p-3 hover:bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]/40 hover:border-slate-300/60 transition-colors">
                <span className="font-semibold text-slate-800">今日爆款视频 TOP 50 (每日自动产出)</span>
                <span className="text-emerald-700 font-extrabold flex items-center text-xs gap-1 bg-emerald-50 px-2.5 py-1 border border-emerald-100 rounded-md">
                  <CheckCircle className="w-3.5 h-3.5" /> 已开启
                </span>
              </div>
              <div className="flex items-center justify-between p-3 hover:bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]/40 hover:border-slate-300/60 transition-colors">
                <span className="font-semibold text-slate-800">增长最快商品 PID 汇总 (跨周期智能匹配)</span>
                <span className="text-emerald-700 font-extrabold flex items-center text-xs gap-1 bg-emerald-50 px-2.5 py-1 border border-emerald-100 rounded-md">
                  <CheckCircle className="w-3.5 h-3.5" /> 已开启
                </span>
              </div>
              <div className="flex items-center justify-between p-3 hover:bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]/40 hover:border-slate-300/60 transition-colors">
                <span className="font-semibold text-slate-800">投流与自然流结构变化分析报告</span>
                <span className="text-emerald-700 font-extrabold flex items-center text-xs gap-1 bg-emerald-50 px-2.5 py-1 border border-emerald-100 rounded-md">
                  <CheckCircle className="w-3.5 h-3.5" /> 已开启
                </span>
              </div>
              <div className="flex items-center justify-between p-3 hover:bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]/40 hover:border-slate-300/60 transition-colors">
                <span className="font-medium text-slate-500">风控与异常衰减对象实时警戒清单</span>
                <span className="text-slate-400 font-extrabold flex items-center text-xs gap-1 bg-slate-50 px-2.5 py-1 border border-slate-200/50 rounded-md">
                  <EyeOff className="w-3.5 h-3.5" /> 暂未开启
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F5F4F0]/40 border-b border-[#E5E3D8]">
                <TableHead className="font-bold text-slate-800 py-4 px-6 text-sm">报表核发日期</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[220px]">报表类型名称</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm w-[150px]">自动生成状态</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm text-right w-[140px]">文件大小体积</TableHead>
                <TableHead className="font-bold text-slate-800 py-4 text-sm text-right px-6 w-[280px]">数据操作功能区</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-[#E5E3D8]/60">
              {mockReports.map((report) => (
                <TableRow key={report.id} className="transition-colors hover:bg-[#FAFAF8] border-b border-[#E5E3D8]/40">
                  <TableCell className="py-5 px-6 font-bold text-slate-900 text-sm flex items-center">
                    <FileText className="w-4.5 h-4.5 mr-2 text-slate-400 mt-0.5 shrink-0" />
                    <span>{report.date}</span>
                  </TableCell>
                  <TableCell className="py-5 font-semibold text-slate-700 text-sm">{report.type}</TableCell>
                  <TableCell className="py-5">
                    <span className="text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-md text-xs font-bold shrink-0">系统自动托管</span>
                  </TableCell>
                  <TableCell className="py-5 text-right font-mono font-bold text-slate-600 text-sm">{report.size}</TableCell>
                  <TableCell className="py-5 text-right px-6">
                    <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800 hover:bg-blue-50/50 font-bold h-9 rounded-lg">
                      <FileText className="w-4 h-4 mr-1 shrink-0" />
                      PDF导出
                    </Button>
                    <Button variant="ghost" size="sm" className="text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50/50 font-bold h-9 rounded-lg ml-2">
                      <Download className="w-4 h-4 mr-1 shrink-0" />
                      Excel下载
                    </Button>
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
