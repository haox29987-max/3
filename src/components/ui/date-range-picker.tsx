import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { DayPicker, DateRange } from 'react-day-picker';
import 'react-day-picker/dist/style.css';

interface DateRangePickerProps {
  value: string; // We can keep '7', '14', '30' or 'custom:DATE,DATE'
  onChange: (value: string) => void;
  className?: string;
  buttonClassName?: string;
  labelPrefix?: string;
}

export function DateRangePicker({ value, onChange, className, buttonClassName, labelPrefix }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showCustomRange, setShowCustomRange] = useState(false);
  
  // Custom range state
  const [range, setRange] = useState<DateRange | undefined>();
  
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      // Don't close if clicking inside a day picker popover in some portals, but here we don't portal.
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowCustomRange(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getLabel = () => {
    const prefix = labelPrefix ? `${labelPrefix}: ` : '';
    if (value === '7') return `${prefix}近 7 天`;
    if (value === '14') return `${prefix}近 14 天`;
    if (value === '30') return `${prefix}近 30 天`;
    if (value.startsWith('custom:')) {
      const parts = value.split(':')[1].split(',');
      if (parts.length === 2 && parts[0] && parts[1]) {
        return `${prefix}${parts[0]} ~ ${parts[1]}`;
      }
    }
    return `${prefix}近 14 天`;
  };

  const handleCustomConfirm = () => {
    if (range?.from && range?.to) {
      onChange(`custom:${format(range.from, 'yyyy-MM-dd')},${format(range.to, 'yyyy-MM-dd')}`);
      setIsOpen(false);
      setShowCustomRange(false);
    }
  };

  const presetOptions = [
    { label: '近 7 天', value: '7' },
    { label: '近 14 天', value: '14' },
    { label: '近 30 天', value: '30' },
  ];

  return (
    <div className={cn("relative flex items-center", className)} ref={containerRef}>
      <span className="absolute left-3.5 z-10 opacity-50 flex items-center justify-center pointer-events-none">
        <CalendarIcon className="w-4 h-4 text-[#111111]" />
      </span>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (isOpen) setShowCustomRange(false);
        }}
        className={cn(
          "w-full flex items-center justify-between appearance-none bg-white border border-[#E5E5E5] rounded-xl text-[#111111] text-sm font-semibold focus:outline-none cursor-pointer group transition-colors pl-10 pr-3 h-[42px] hover:bg-[#FAF9F6] shadow-sm",
          buttonClassName
        )}
      >
        <span className="truncate mr-3">
          {getLabel()}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-[#888888] transition-transform duration-200", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 mt-1 top-full right-0 bg-white border border-[#E5E3D8] rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.08)] py-1 max-h-[500px] overflow-hidden flex flex-col"
            style={{ width: showCustomRange ? 'auto' : '220px' }}
          >
            {showCustomRange ? (
              <div className="p-4 flex flex-col">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-[#111111]">自定义日期范围</span>
                  <button 
                    onClick={() => setShowCustomRange(false)}
                    className="text-xs text-[#888888] hover:text-[#111111]"
                  >
                    返回快速选择
                  </button>
                </div>
                
                <style>{`
                  .rdp { --rdp-cell-size: 32px; --rdp-accent-color: #111; --rdp-background-color: #F5F4F0; margin: 0; }
                  .rdp-day_selected { background-color: var(--rdp-accent-color); color: white; border-radius: 6px; }
                  .rdp-day_selected:hover { background-color: #333; }
                  .rdp-button:hover:not([disabled]):not(.rdp-day_selected) { background-color: #F9F9F8; border-radius: 6px; }
                  .rdp-nav_button { width: 28px; height: 28px; border-radius: 6px; }
                  .rdp-nav_button:hover { background-color: #F5F4F0; }
                `}</style>

                <div className="bg-white rounded-lg border border-[#E5E3D8] p-2 mt-2 self-start">
                  <DayPicker
                    mode="range"
                    defaultMonth={new Date()}
                    selected={range}
                    onSelect={setRange}
                    locale={zhCN}
                    showOutsideDays
                    className="rdp"
                  />
                </div>

                <div className="flex justify-between items-center mt-4">
                  <div className="text-xs text-[#666666]">
                    {range?.from ? (
                      range.to ? (
                        <>已选择: {format(range.from, 'MM-dd')} 至 {format(range.to, 'MM-dd')}</>
                      ) : (
                        <>请选择结束日期</>
                      )
                    ) : (
                      <>请选择开始日期</>
                    )}
                  </div>
                  <button
                    onClick={handleCustomConfirm}
                    disabled={!range?.from || !range?.to}
                    className="rounded-lg bg-[#111111] text-white text-xs font-medium px-4 py-2 flex items-center transition-opacity disabled:opacity-50"
                  >
                    确定选择
                  </button>
                </div>
              </div>
            ) : (
              <>
                {presetOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => {
                      onChange(option.value);
                      setIsOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-[#111111] hover:bg-[#F9F9F8] flex items-center justify-between"
                  >
                    <span className={cn("truncate", !value.startsWith('custom:') && option.value === value ? "font-semibold" : "font-medium text-[#444444]")}>
                      {option.label}
                    </span>
                    {!value.startsWith('custom:') && option.value === value && <span className="w-1.5 h-1.5 rounded-full bg-[#111111]"></span>}
                  </button>
                ))}
                <div className="h-[1px] bg-[#E5E3D8] my-1 mx-2" />
                <button
                  onClick={() => setShowCustomRange(true)}
                  className="w-full text-left px-4 py-2.5 text-sm text-[#111111] hover:bg-[#F9F9F8] flex items-center justify-between font-medium text-[#444444]"
                >
                  <span className={cn(value.startsWith('custom:') && "font-semibold text-[#111111]")}>自定义日期...</span>
                  {value.startsWith('custom:') && <span className="w-1.5 h-1.5 rounded-full bg-[#111111]"></span>}
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
