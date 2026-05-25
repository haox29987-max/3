import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export function PaginationJump({ currentPage, totalItems, pageSize = 10, onPageChange }: PaginationProps) {
  const [jumpVal, setJumpVal] = useState('');
  const totalPages = Math.ceil(totalItems / pageSize) || 1;

  useEffect(() => {
    setJumpVal('');
  }, [currentPage]);

  if (totalPages <= 1) {
    return (
      <div className="flex items-center justify-between px-6 py-4 bg-[#FAFAF8]/50 border-t border-[#E5E3D8] text-xs text-[#888888] font-medium">
        共 {totalItems} 条数据 · 已加载全部
      </div>
    );
  }

  const handleJump = () => {
    const pageNum = parseInt(jumpVal, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      onPageChange(pageNum);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 bg-[#FAFAF8]/50 border-t border-[#E5E3D8]">
      <div className="text-xs text-[#888888] font-medium">
        每页显示 {pageSize} 条 · 当前显示第 <span className="text-[#111111] font-semibold">{((currentPage - 1) * pageSize) + 1}</span> 至 <span className="text-[#111111] font-semibold">{Math.min(currentPage * pageSize, totalItems)}</span> 条 (共 <span className="text-[#111111] font-semibold">{totalItems}</span> 条)
      </div>
      
      <div className="flex items-center space-x-4">
        {/* Navigation Buttons */}
        <div className="flex items-center space-x-1 bg-white border border-[#E5E3D8] rounded-xl p-0.5 shadow-3xs">
          <button
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-[#F5F4F0] disabled:opacity-30 disabled:hover:bg-transparent text-[#444444] transition-colors cursor-pointer"
            title="上一页"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          
          <div className="text-xs font-semibold text-[#111111] px-3">
            页码 {currentPage} / {totalPages}
          </div>
          
          <button
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-[#F5F4F0] disabled:opacity-30 disabled:hover:bg-transparent text-[#444444] transition-colors cursor-pointer"
            title="下一页"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Jump To Group */}
        <div className="flex items-center space-x-1.5">
          <span className="text-xs text-[#666666]">跳转至</span>
          <input
            type="text"
            value={jumpVal}
            onChange={(e) => setJumpVal(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleJump();
            }}
            placeholder={currentPage.toString()}
            className="w-12 h-8 text-center text-xs font-semibold bg-white border border-[#E5E3D8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#475569] focus:border-[#475569] shadow-3xs"
          />
          <span className="text-xs text-[#666666]">页</span>
          <button
            onClick={handleJump}
            className="h-8 px-3 bg-white border border-[#E5E3D8] rounded-xl text-xs font-medium text-[#111111] hover:bg-[#F5F4F0] hover:border-[#111111]/30 transition-all shadow-3xs cursor-pointer active:scale-95"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}
