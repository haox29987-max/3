import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface TrendChartProps {
  data: any[];
  xKey: string;
  yKey: string;
  height?: number;
  color?: string;
}

export function TrendChart({ data, xKey, yKey, height = 300, color = "#D97757" }: TrendChartProps) {
  return (
    <div style={{ height, width: '100%' }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 15, right: 38, left: -10, bottom: 5 }}>
          <defs>
            <linearGradient id={`color-${yKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.15}/>
              <stop offset="95%" stopColor={color} stopOpacity={0.01}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E3D8" />
          <XAxis 
            dataKey={xKey} 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 11, fill: '#888888', fontWeight: 500 }} 
            dy={5}
            interval={data.length > 15 ? 1 : 0}
            minTickGap={10}
            tickFormatter={(val, index) => {
              if (data.length > 20) {
                return index % Math.ceil(data.length / 10) === 0 ? val : '';
              } else if (data.length > 10) {
                  return index % 2 === 0 ? val : '';
              }
              return val;
            }}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 12, fill: '#888888', fontWeight: 500 }} 
            tickFormatter={(val) => val >= 10000 ? `${(val / 10000).toFixed(0)}w` : val}
          />
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: '1px solid #E5E3D8', boxShadow: '0 4px 12px -2px rgb(0 0 0 / 0.08)', backgroundColor: '#FFFFFF', padding: '12px' }}
            labelStyle={{ color: '#444444', fontSize: '12px', marginBottom: '8px', fontWeight: 500 }}
            itemStyle={{ color: color, fontSize: '15px', fontWeight: 600, paddingBottom: 0 }}
            formatter={(value: any, name: string) => [value >= 10000 ? `${(value / 10000).toFixed(1)}w` : value, name === 'value' ? '播放量' : name]}
          />
          <Area 
            type="monotone" 
            dataKey={yKey} 
            stroke={color} 
            strokeWidth={2.5}
            fillOpacity={1} 
            fill={`url(#color-${yKey})`} 
            animationDuration={300}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
