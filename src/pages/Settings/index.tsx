import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { Trash2, Shield, UserX, Database, RefreshCcw, CheckCircle } from 'lucide-react';

export default function SettingsPage() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start justify-between mb-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">去重规则与数据清理</h1>
          <p className="text-sm text-[#666666] mt-2 max-w-4xl">
            配置秒级去重规避冗余脏数据注入，同时调度智能沉睡淘汰算法，合理维护高密监控资产池。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        <Card className="bg-white border-[#E5E3D8] rounded-[16px] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)]">
          <CardHeader className="p-6 pb-4">
            <CardTitle className="text-[#111111] text-lg font-bold flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-500" />
              智能数据去重规则
            </CardTitle>
            <CardDescription className="text-[#555555] text-sm mt-1">系统默认根据以下规则在入库时合并重复数据结构</CardDescription>
          </CardHeader>
          <CardContent className="p-6 p-t-2 space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]/40 hover:border-slate-350 transition-colors">
              <span className="text-[#111111] font-bold text-base">secUid 严格匹配校验</span>
              <span className="bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-bold rounded-md border border-emerald-100 flex items-center gap-1.5 shadow-3xs">
                <CheckCircle className="w-3.5 h-3.5" /> 核心校验 (已开启)
              </span>
            </div>
            
            <div className="flex items-center justify-between p-3.5 bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]/40 hover:border-slate-350 transition-colors">
              <span className="text-[#111111] font-bold text-base">应用级 Author ID 提取对比</span>
              <span className="bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-bold rounded-md border border-emerald-100 flex items-center gap-1.5 shadow-3xs">
                <CheckCircle className="w-3.5 h-3.5" /> 辅助校验 (已开启)
              </span>
            </div>
            
            <div className="flex items-center justify-between p-3.5 bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]/40 hover:border-slate-350 transition-colors">
              <span className="text-[#111111] font-bold text-base">账号主页 URL 重定向规范化处理</span>
              <span className="bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-bold rounded-md border border-emerald-100 flex items-center gap-1.5 shadow-3xs">
                <CheckCircle className="w-3.5 h-3.5" /> 弱校验 (已开启)
              </span>
            </div>
            
            <div className="mt-6 pt-5 border-t border-[#EAE9E5] text-sm text-slate-650 leading-relaxed font-medium">
              系统已完全拦截来自采集端的冗余脏数据注入。每日可节省约 <span className="text-indigo-600 font-extrabold font-mono text-base bg-indigo-50/50 px-1.5 py-0.5 rounded-md border border-indigo-100/30">15%</span> 的无用样本存储开销，确保链路全量状态畅通。
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-[#E5E3D8] rounded-[16px] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)]">
          <CardHeader className="p-6 pb-4">
            <CardTitle className="text-rose-600 text-lg font-bold flex items-center gap-2">
              <UserX className="w-5 h-5" />
              沉睡账号淘汰系统
            </CardTitle>
            <CardDescription className="text-[#555555] text-sm mt-1">对连续断更或长周期无抓取价值的账号进行释放清理</CardDescription>
          </CardHeader>
          <CardContent className="p-6 p-t-2 space-y-4">
            <div className="p-5 bg-[#FAFAF8] rounded-xl border border-[#E5E3D8]">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#111111] text-base">「10 天以上未更新发布」账号库</span>
                <span className="text-3xl font-extrabold text-[#CE6D4C] font-mono">428 <span className="text-xs font-bold text-[#666666]">个</span></span>
              </div>
              <p className="text-sm text-[#555555] leading-relaxed mt-1">这些池内账号已经触发低价值流失风险告警，建议手动清理释放容量。</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3 justify-end mt-4 pt-2">
              <Button variant="outline" className="text-slate-700 border-[#E5E5E3] hover:bg-slate-50 h-[42px] px-4 rounded-xl font-bold text-sm">
                <RefreshCcw className="w-4.5 h-4.5 mr-2 text-slate-500 animate-none" /> 挂起至观察组
              </Button>
              <Button variant="destructive" className="bg-rose-500 hover:bg-rose-600 h-[42px] px-4 rounded-xl font-bold text-sm">
                <Trash2 className="w-4.5 h-4.5 mr-2" /> 安全批量抹除 (仅前端展示)
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>
    </motion.div>
  );
}
