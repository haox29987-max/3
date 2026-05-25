import React, { useEffect, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CustomSelect } from '@/components/ui/custom-select';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { CrawlJobStatus, CrawlService, DashboardService } from '@/services/api';
import { useAppStore } from '@/store';
import { DashboardStats } from '@/types';
import { mockAccounts, mockDashboardStats } from '@/mock';
import { TrendChart } from '@/charts/TrendChart';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ArrowUpRight, ArrowDownRight, ArrowUp, ArrowDown, ArrowUpDown, Video, Users, ShoppingBag, AlertCircle, TrendingUp, Sparkles, Search, Share2, ChevronDown, ChevronUp, ExternalLink, FileSpreadsheet, FileText, Check, Plus, Globe, CheckCircle2, RotateCw, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { PaginationJump } from '@/components/ui/pagination-jump';

function StatCard({ title, value, trend, icon: Icon, unit = '' }: { title: string, value: string | number, trend: number, icon: any, unit?: string }) {
  const isPositive = trend > 0;
  return (
    <Card 
      className="bg-white border-[#E5E3D8] hover:border-[#475569]/30 rounded-[16px] overflow-hidden relative group transition-all duration-200 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)]"
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between text-[#666666] mb-3">
          <p className="text-sm font-medium transition-colors group-hover:text-[#111111]">{title}</p>
          <Icon className="w-4 h-4 transition-colors opacity-70 group-hover:opacity-100 group-hover:text-[#475569]" />
        </div>
        <div className="flex items-baseline">
          <h2 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">{value}{unit}</h2>
        </div>
        <div className="mt-2 flex items-center text-sm">
          <span className={cn("flex items-center font-medium", isPositive ? "text-[#527E65]" : "text-[#D97757]")}>
            {isPositive ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : <ArrowDownRight className="w-3 h-3 mr-0.5" />}
            {Math.abs(trend)}%
          </span>
          <span className="ml-2 text-[#888888] font-medium text-xs">较昨日</span>
        </div>
      </CardContent>
    </Card>
  );
}

type DimensionGroup = 'category' | 'content' | 'traffic';

const getCategoryPathByPid = (pid: string): string => {
  const mapping: Record<string, string> = {
    '100452': '美妆个护 > 面部清洁 > 洁面乳',
    '102931': '3C数码 > 影音娱乐 > 蓝牙耳机',
    '209384': '家居日用 > 收纳整理 > 收纳箱',
    '849302': '家居日用 > 生活电器 > 加湿器',
    '394857': '美妆个护 > 面部防晒 > 防晒喷雾',
    '503928': '3C数码 > 手机配件 > 充电宝',
    '610293': '运动户外 > 户外装备 >运动毛巾',
    '728349': '家居日用 > 雨具遮阳 > 折叠雨伞',
    '839201': '3C数码 > 智能电器 > 便携风扇',
    '940382': '家居日用 > 行理收纳 > 收纳袋'
  };
  if (mapping[pid]) return mapping[pid];
  if (mockDashboardStats?.todayNewProducts?.list) {
    const found = mockDashboardStats.todayNewProducts.list.find(p => p.pid === pid);
    if (found?.categoryPath) return found.categoryPath;
  }
  return '全部 > 子品类 > 细分标签';
};

const getProductNameByPid = (pid: string): string => {
  const names: Record<string, string> = {
    '100452': '深层清洁洗面奶',
    '102931': '降噪蓝牙耳机',
    '209384': '多功能收纳箱',
    '849302': '桌面加湿器',
    '394857': '防晒喷雾',
    '503928': '便携充电宝',
    '610293': '运动速干毛巾',
    '728349': '自动雨伞',
    '839201': '挂脖风扇',
    '940382': '旅行收纳五件套'
  };
  if (names[pid]) return names[pid];
  if (mockDashboardStats?.todayNewProducts?.list) {
    const found = mockDashboardStats.todayNewProducts.list.find(p => p.pid === pid);
    if (found?.name) return found.name;
  }
  return '未知带货优选商品';
};

const getPidAccountCount = (pid: string): number => {
  let hash = 0;
  for (let i = 0; i < pid.length; i++) {
    hash = pid.charCodeAt(i) + ((hash << 5) - hash);
  }
  return (Math.abs(hash) % 15) + 3; // Generates a stable number between 3 and 17
};

const parseTikTokHandles = (value: string): string[] => {
  const handles: string[] = [];
  const addHandle = (raw: string) => {
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      decoded = raw;
    }
    const cleaned = decoded
      .trim()
      .replace(/^@+/, '')
      .replace(/[，,;；"'`]+$/g, '')
      .replace(/\/$/g, '');
    if (/^[A-Za-z0-9._-]{2,64}$/.test(cleaned) && !handles.includes(cleaned)) {
      handles.push(cleaned);
    }
  };

  const urlPattern = /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([A-Za-z0-9._-]+)/gi;
  const withoutUrls = value.replace(urlPattern, (_, handle: string) => {
    addHandle(handle);
    return ' ';
  });

  withoutUrls
    .split(/[\s,;，；|]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach(addHandle);

  return handles;
};

interface ProductDetails {
  name: string;
  image: string;
  skuCount: number | string;
  tiktokLink: string;
  sellerId: string;
}

const getProductDetailsByPid = (pid: string): ProductDetails => {
  const detailsMap: Record<string, ProductDetails> = {
    '100452': {
      name: '深层清洁控油净护洁面乳 (火山自热矿物泥配方)',
      image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=300&q=80',
      skuCount: '3款 (标准便携款 100g, 护肤套装 200g, 敏感肌温和版)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839210948219',
      sellerId: 'US_BEAUTY_CORE_LAB'
    },
    '102931': {
      name: 'HiFi无线降噪蓝牙运动耳机 Pro Max',
      image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&q=80',
      skuCount: '4款 (经典曜石黑, 珍珠白, 樱花樱粉, 冰川宝石蓝)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839210237192',
      sellerId: 'US_3C_PREMIUM_TECH'
    },
    '209384': {
      name: '双开门加厚滑轮大容量提手可折叠收纳箱',
      image: 'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?w=300&q=80',
      skuCount: '6款 (30L单开门, 55L提车款, 85L巨无霸, 家庭三件套装组合)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839215812932',
      sellerId: 'NORDIC_HOME_SPACE'
    },
    '849302': {
      name: '无辐射七彩夜灯静音香薰超声波大容量加湿器',
      image: 'https://images.unsplash.com/photo-1519183071298-a2962feb14f4?w=300&q=80',
      skuCount: '2款 (USB直联清爽款, 遥控智能香薰定制版)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839219381223',
      sellerId: 'HEALTHY_OXYGEN_INC'
    },
    '394857': {
      name: '羽感级酷爽高倍防护防晒隔离喷雾 SPF50+ PA+++',
      image: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=300&q=80',
      skuCount: '2款 (经典防晒150ml单盒, 狂欢露营双装礼遇)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839218491039',
      sellerId: 'SUMMER_DEW_COSMETICS'
    },
    '503928': {
      name: '15W磁吸无线快充自带复合线超薄移动电源',
      image: 'https://images.unsplash.com/photo-1609592424109-dd7738f6158c?w=300&q=80',
      skuCount: '3款 (10000mAh金属磁吸款, 20000mAh大屏幕呼吸灯款, 30000mAh重载版)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839214710291',
      sellerId: 'POWER_VOLT_INTELLIGENT'
    },
    '610293': {
      name: '冷感降温双面瞬吸干发冰爽运动毛巾',
      image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=300&q=80',
      skuCount: '5款 (曜石灰, 亮橙色, 薄荷绿, 蒂芙尼蓝, 荧光桃红)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839216172930',
      sellerId: 'CORE_SPORTS_EXTREME'
    },
    '728349': {
      name: '黑胶多层伞面加强防风自动反折晴雨两用伞',
      image: 'https://images.unsplash.com/photo-1527786356703-4b100091cd2c?w=300&q=80',
      skuCount: '3款 (10骨金钢自动反折款, 三折轻薄极简遮阳款, 12骨终极防暴雨款)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839214819201',
      sellerId: 'URBAN_SHIELD_OUTSIDE'
    },
    '839201': {
      name: '挂脖无叶双涡轮数显风速静音便携小电扇',
      image: 'https://images.unsplash.com/photo-1618944847023-38aa001235f0?w=300&q=80',
      skuCount: '3款 (皓月白-基础续航款, 极光绿-五档数显爆款, 暗夜蓝-超强冷风王)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839211029381',
      sellerId: 'WIND_SPEED_LAB_X'
    },
    '940382': {
      name: '防水速干真空行李衣物分类整理收纳袋五件套',
      image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=300&q=80',
      skuCount: '4款 (经典旅行3件套, 收纳达人5件套, 豪华出行8件精选, 干湿可拆分款)',
      tiktokLink: 'https://shop.tiktok.com/view/product/172839214829310',
      sellerId: 'TRAVEL_KIT_LOGISTICS'
    }
  };
  return detailsMap[pid] || {
    name: getProductNameByPid(pid),
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&q=80',
    skuCount: '3款 SKU 在售',
    tiktokLink: `https://shop.tiktok.com/view/product/172839210${pid}`,
    sellerId: `SELLER_ID_MOCK_${pid}`
  };
};

const TrendTooltip = ({ active, payload, label, viewType }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-[#E5E3D8] rounded-xl p-4 shadow-xl max-w-[280px]">
        <p className="text-[11px] font-bold text-[#888888] mb-2">{label} 流量数据分析</p>
        <div className="space-y-1.5 mb-1">
          {payload.map((p: any, idx: number) => {
            const val = p.value;
            const formattedVal = val >= 10000 
              ? `${(val / 10000).toFixed(1)}W` 
              : val.toLocaleString();
            const unit = viewType === 'average' ? '次/视频' : '次';
            return (
              <div key={idx} className="flex items-center justify-between gap-4 text-xs">
                <span className="flex items-center font-medium text-[#444444]">
                  <span className="w-2 h-2 rounded-full mr-2 shrink-0 border border-white" style={{ backgroundColor: p.stroke || p.color }} />
                  {p.name}
                </span>
                <span className="font-bold text-[#111111] font-mono">{formattedVal} {unit}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

const getCategoryColor = (cat: string, index: number) => {
  if (cat === '大盘' || cat === '所有类目') return '#2C2B29';
  const colors = ['#527E65', '#CE6D4C', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981'];
  return colors[index % colors.length];
};

const heatColorMap = {
  'S': 'text-rose-600 bg-rose-50 border-rose-200',
  'A': 'text-orange-600 bg-orange-50 border-orange-200',
  'B': 'text-blue-600 bg-blue-50 border-blue-200',
  'C': 'text-slate-600 bg-slate-50 border-slate-200',
};

const getProductHeatLevel = (views: number): 'S' | 'A' | 'B' | 'C' => {
  if (views >= 25000) return 'S';
  if (views >= 15000) return 'A';
  if (views >= 8000) return 'B';
  return 'C';
};

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const { country, setActiveCrawlJobId, setActiveCrawlJob } = useAppStore();
  const [dateRange, setDateRange] = useState<string>('14');

  const daysCount = useMemo(() => {
    if (dateRange === '7') return 7;
    if (dateRange === '14') return 14;
    if (dateRange === '30') return 30;
    if (dateRange.startsWith('custom:')) {
      const parts = dateRange.split(':')[1].split(',');
      if (parts.length === 2 && parts[0] && parts[1]) {
        const start = new Date(parts[0]).getTime();
        const end = new Date(parts[1]).getTime();
        return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
      }
    }
    return 14;
  }, [dateRange]);

  const getPidOccurrenceCount = (pid: string, days: number) => {
    let hash = 0;
    for (let i = 0; i < pid.length; i++) {
      hash = pid.charCodeAt(i) + ((hash << 5) - hash);
    }
    const baseRate = 1.2 + (Math.abs(hash) % 4); // 1.2 to 4.2 occurrences per day
    return Math.max(1, Math.round(baseRate * days));
  };

  const getNewProductOccurrenceCount = (pid: string) => {
    let hash = 0;
    for (let i = 0; i < pid.length; i++) {
      hash = pid.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.max(1, (Math.abs(hash) % 5) + 1); // 1 to 5 occurrences
  };
  
  const countryFullLabel = country === 'US' ? '🇺🇸 美国' : '🇲🇽 墨西哥';
  
  const [pidGrowthPeriod, setPidGrowthPeriod] = useState<string>('3');
  const [pidLifecycle, setPidLifecycle] = useState<string>('全部');
  const [pidSearchQuery, setPidSearchQuery] = useState<string>('');
  const [pidSelectedCategory, setPidSelectedCategory] = useState<string>('所有类目');

  const aiAccountsCount = useMemo(() => {
    return mockAccounts.filter(a => a.aiContentRatio >= 0.5).length;
  }, []);

  const realAccountsCount = useMemo(() => {
    return mockAccounts.filter(a => a.aiContentRatio < 0.5).length;
  }, []);
  
  // Export & Add Account crawler variables
  const [isExportDropdownOpen, setIsExportDropdownOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [bulkAccounts, setBulkAccounts] = useState('');
  const [bulkVideoCount, setBulkVideoCount] = useState<number>(1);
  const [targetCountry, setTargetCountry] = useState<'US' | 'MX'>('US');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalSuccessMessage, setModalSuccessMessage] = useState<string | null>(null);
  const [modalMessageType, setModalMessageType] = useState<'success' | 'error'>('success');
  const parsedBulkHandles = useMemo(() => parseTikTokHandles(bulkAccounts), [bulkAccounts]);

  useEffect(() => {
    setTargetCountry(country);
  }, [country]);

  const handleExportCSV = () => {
    if (!stats) return;
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "排名,产品PID,出现数量,播放量,趋势增长\n";
    if (filteredPids) {
      filteredPids.forEach((item, index) => {
        const globalRank = index + 1;
        const occurrences = getPidOccurrenceCount(item.pid, daysCount);
        const multiplier = pidGrowthPeriod === '3' ? 1 : 1.4;
        const growth = Math.round(item.growthRate * multiplier);
        csvContent += `${globalRank},="${item.pid}",${occurrences},${(item.views / 10000).toFixed(1)}W,${growth}%\n`;
      });
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `大盘概览_商品PID排行_${country}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (!stats) return;
    const filename = `大盘概览_商品PID趋势_${country}_${new Date().toISOString().slice(0, 10)}.xml`;
    
    let xml = `<?xml version="1.0" encoding="utf-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
          xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
          xmlns:html="http://www.w3.org/TR/REC-html40">
  <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
    <Author>TikTok DataHub</Author>
    <Created>${new Date().toISOString()}</Created>
  </DocumentProperties>
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Bottom"/>
      <Borders/>
      <Font ss:FontName="Calibri" x:CharSet="134" ss:Size="11" ss:Color="#000000"/>
      <Interior/>
      <NumberFormat/>
      <Protection/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#FFFFFF" ss:Bold="1"/>
      <Interior ss:Color="#475569" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>
    </Style>
    <Style ss:ID="Title">
      <Font ss:FontName="Calibri" ss:Size="14" ss:Bold="1"/>
      <Alignment ss:Vertical="Center"/>
    </Style>
  </Styles>
  <Worksheet ss:Name="PID 播放量趋势增长排行">
    <Table ss:ExpandedColumnCount="5" x:FullColumns="1" x:FullRows="1" ss:DefaultRowHeight="20">
      <Column ss:Width="60"/>
      <Column ss:Width="100"/>
      <Column ss:Width="100"/>
      <Column ss:Width="100"/>
      <Column ss:Width="100"/>
      <Row ss:Height="25">
        <Cell ss:MergeAcross="4" ss:StyleID="Title"><Data ss:Type="String">商品 PID 播放量增长趋势 ({country === 'US' ? '美国' : '墨西哥'})</Data></Cell>
      </Row>
      <Row ss:Height="22">
        <Cell ss:StyleID="Header"><Data ss:Type="String">排名</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">产品PID</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">出现数量</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">播放量</Data></Cell>
        <Cell ss:StyleID="Header"><Data ss:Type="String">趋势增长</Data></Cell>
      </Row>`;

    if (filteredPids) {
      filteredPids.forEach((item, index) => {
        const globalRank = index + 1;
        const occurrences = getPidOccurrenceCount(item.pid, daysCount);
        const multiplier = pidGrowthPeriod === '3' ? 1 : 1.4;
        const growth = Math.round(item.growthRate * multiplier);
        xml += `
      <Row>
        <Cell><Data ss:Type="Number">${globalRank}</Data></Cell>
        <Cell><Data ss:Type="String">${item.pid}</Data></Cell>
        <Cell><Data ss:Type="Number">${occurrences}</Data></Cell>
        <Cell><Data ss:Type="String">${(item.views / 10000).toFixed(1)}W</Data></Cell>
        <Cell><Data ss:Type="String">${growth}%</Data></Cell>
      </Row>`;
      });
    }

    xml += `
    </Table>
  </Worksheet>
</Workbook>`;

    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmitCrawlerAccount = async () => {
    const handles = parseTikTokHandles(bulkAccounts);
    if (handles.length === 0) {
      setModalMessageType('error');
      setModalSuccessMessage('提交失败: 请输入至少一个 TikTok 账号，支持 username、@username 或主页链接。');
      return;
    }

    setIsSubmitting(true);
    setModalMessageType('success');
    setModalSuccessMessage(null);
    const requestedVideoLimit = Math.min(500, Math.max(1, bulkVideoCount || 1));
    try {
      const job = await CrawlService.startAccounts({
        accounts: handles.join('\n'),
        videoLimit: requestedVideoLimit,
        productCountry: targetCountry,
      });
      setActiveCrawlJobId(job.jobId);
      setActiveCrawlJob({
        id: job.jobId,
        status: 'queued',
        handles: job.handles,
        videoLimit: job.videoLimit,
        productCountry: targetCountry,
        totalAccounts: job.handles.length,
        succeeded: 0,
        failed: 0,
        error: '',
        createdAt: new Date().toISOString(),
        startedAt: '',
        finishedAt: '',
      });
      setModalMessageType('success');
      setModalSuccessMessage(
        `抓取任务已提交 (${targetCountry})，任务 ID: ${job.jobId}。系统会在后端后台抓取 ${job.handles.length} 个账号，每个账号最多 ${requestedVideoLimit} 条视频。`
      );
      setBulkAccounts('');
      setBulkVideoCount(1);
    } catch (error) {
      setModalMessageType('error');
      setModalSuccessMessage(`提交失败: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Pagination state for bottom PID table
  const [pidPage, setPidPage] = useState<number>(1);
  const pidPageSize = 10;

  // Pagination and filter states for Today's New Products table
  const [newProductsPage, setNewProductsPage] = useState<number>(1);
  const newProductsPageSize = 10;
  const [newProductsSearchQuery, setNewProductsSearchQuery] = useState<string>('');
  const [newProductsSelectedCategory, setNewProductsSelectedCategory] = useState<string>('所有类目');
  const [newProductsSortField, setNewProductsSortField] = useState<'views' | 'occurrences' | 'accounts' | null>('views');
  const [newProductsSortOrder, setNewProductsSortOrder] = useState<'asc' | 'desc' | null>('desc');

  const handleNewProductsSort = (field: 'views' | 'occurrences' | 'accounts') => {
    if (newProductsSortField === field) {
      setNewProductsSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setNewProductsSortField(field);
      setNewProductsSortOrder('desc');
    }
  };

  const renderNewProductsSortIcon = (field: 'views' | 'occurrences' | 'accounts') => {
    if (newProductsSortField !== field || !newProductsSortOrder) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0" />;
    }
    return newProductsSortOrder === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-600 font-extrabold shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-600 font-extrabold shrink-0" />
    );
  };
  
  const [selectedCategory, setSelectedCategory] = useState<string>('所有类目');
  const [selectedContent, setSelectedContent] = useState<string>('全部');
  const [selectedTraffic, setSelectedTraffic] = useState<string>('全部');
  const [selectedLifecycle, setSelectedLifecycle] = useState<string>('全部');

  // Multi-category comparison and average trend states
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['所有类目']);
  const [viewType, setViewType] = useState<'total' | 'average'>('total');

  const getMockVideoCount = (dateStr: string, category: string, content: string, traffic: string, lifecycle: string): number => {
    let hashStr = dateStr + category + content + traffic + lifecycle;
    let hash = 0;
    for (let i = 0; i < hashStr.length; i++) {
      hash = hashStr.charCodeAt(i) + ((hash << 5) - hash);
    }
    hash = Math.abs(hash);

    let baseCount = 200;
    if (category !== '所有类目') {
      baseCount = 15 + (hash % 15); // 15 to 30 videos per category
    } else {
      baseCount = 210 + (hash % 90); // 210 to 300 videos overall
    }

    if (content === 'AI 视频') {
      baseCount = Math.round(baseCount * 0.18);
    } else if (content === '实拍原创') {
      baseCount = Math.round(baseCount * 0.82);
    }

    if (traffic === '投流') {
      baseCount = Math.round(baseCount * 0.26);
    } else if (traffic === '自然流') {
      baseCount = Math.round(baseCount * 0.74);
    }

    if (lifecycle === '今日发布视频') {
      baseCount = Math.round(baseCount * 0.12);
    } else if (lifecycle === '推流期视频') {
      baseCount = Math.round(baseCount * 0.38);
    } else if (lifecycle === '成熟存量视频') {
      baseCount = Math.round(baseCount * 0.50);
    }

    return Math.max(1, baseCount);
  };

  const getFilteredViewsForCategory = (t: any, cat: string, content: string, traffic: string, lifecycle: string) => {
    const getAiRatio = (c: string) => {
      if (c === '美妆个护') return 0.12;
      if (c === '3C数码') return 0.05;
      if (c === '家居日用') return 0.08;
      if (['女装', '男装', '鞋靴', '箱包', '珠宝配饰', '运动户外'].includes(c)) return 0.15;
      return 0.18;
    };

    let baseViews = t.views;
    let baseAdViews = t.adViews;

    if (cat !== '所有类目') {
      if (t.categoryData && t.categoryData[cat]) {
        baseViews = t.categoryData[cat].views;
        baseAdViews = t.categoryData[cat].adViews;
      } else {
        baseViews = t.views / 22;
        baseAdViews = t.adViews / 22;
      }
    }

    const aiRatio = getAiRatio(cat);
    let contentViews = baseViews;
    let contentAdViews = baseAdViews;

    if (content === 'AI 视频') {
      contentViews = baseViews * aiRatio;
      contentAdViews = baseAdViews * Math.min(0.9, aiRatio * 1.25);
    } else if (content === '实拍原创') {
      contentViews = baseViews * (1 - aiRatio);
      contentAdViews = baseAdViews * Math.max(0.1, 1 - aiRatio * 1.25);
    }

    let finalValue = contentViews;
    if (traffic === '投流') {
      finalValue = contentAdViews;
    } else if (traffic === '自然流') {
      finalValue = Math.max(0, contentViews - contentAdViews);
    }

    if (lifecycle === '今日发布视频') {
      finalValue = finalValue * 0.45; // New videos have disproportionate views
    } else if (lifecycle === '推流期视频') {
      finalValue = finalValue * 0.40;
    } else if (lifecycle === '成熟存量视频') {
      finalValue = finalValue * 0.15;
    }

    return Math.round(finalValue);
  };

  useEffect(() => {
    setPidPage(1);
  }, [pidSearchQuery, pidGrowthPeriod, pidSelectedCategory]);

  useEffect(() => {
    setNewProductsPage(1);
  }, [newProductsSearchQuery, newProductsSelectedCategory]);

  useEffect(() => {
    DashboardService.getStats(dateRange, country).then((data) => {
      setStats(data);
    });
  }, [dateRange, country]);

  const chartData = useMemo(() => {
    if (!stats) return [];

    return stats.totalViewsTrend.map(t => {
      const item: any = { date: t.date };

      // Compute overall market views & videos
      const mViews = getFilteredViewsForCategory(t, '所有类目', selectedContent, selectedTraffic, selectedLifecycle);
      const mVideos = getMockVideoCount(t.date, '所有类目', selectedContent, selectedTraffic, selectedLifecycle);
      item['大盘'] = Math.round(viewType === 'average' ? (mViews / mVideos) : mViews);

      // Compute for category comparison curves
      const categoriesToCompute = selectedCategories.includes('所有类目')
        ? ['美妆个护', '女装', '男装', '鞋靴', '箱包', '珠宝配饰', '运动户外', '3C数码', '家居日用']
        : selectedCategories;

      categoriesToCompute.forEach(cat => {
        if (cat !== '所有类目') {
          const cViews = getFilteredViewsForCategory(t, cat, selectedContent, selectedTraffic, selectedLifecycle);
          const cVideos = getMockVideoCount(t.date, cat, selectedContent, selectedTraffic, selectedLifecycle);
          item[cat] = Math.round(viewType === 'average' ? (cViews / cVideos) : cViews);
        }
      });

      return item;
    });
  }, [stats, selectedCategories, viewType, selectedContent, selectedTraffic, selectedLifecycle]);

  const chartColor = selectedTraffic === '投流' ? '#CE6D4C' :
                     selectedTraffic === '自然流' ? '#527E65' :
                     '#2C2B29';

  const todayAverageViews = useMemo(() => {
    if (!stats || !stats.totalViewsTrend || stats.totalViewsTrend.length === 0) return 0;
    const todayItem = stats.totalViewsTrend[stats.totalViewsTrend.length - 1];
    const totalVideos = stats.contentStructure.total || 3245;
    return Math.round(todayItem.views / totalVideos);
  }, [stats]);

  const averageViewsTrend = useMemo(() => {
    if (!stats || !stats.totalViewsTrend || stats.totalViewsTrend.length < 2) return 5.2;
    const len = stats.totalViewsTrend.length;
    const todayItem = stats.totalViewsTrend[len - 1];
    const yesterdayItem = stats.totalViewsTrend[len - 2];
    const totalVideos = stats.contentStructure.total || 3245;
    
    const todayAvg = todayItem.views / totalVideos;
    const yesterdayAvg = yesterdayItem.views / (totalVideos * 0.98); // simulate slightly fewer videos yesterday
    
    const trendPercentage = ((todayAvg - yesterdayAvg) / yesterdayAvg) * 100;
    return parseFloat(trendPercentage.toFixed(1));
  }, [stats]);

  const filteredPids = useMemo(() => {
    if (!stats?.topGrowthPids) return [];
    return stats.topGrowthPids.filter(item => {
      const matchSearch = item.pid.includes(pidSearchQuery);
      if (!matchSearch) return false;
      
      // Simulate lifecycle filtering
      if (pidLifecycle !== '全部') {
        const hash = item.pid.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const lifecycle = hash % 3 === 0 ? '今日发布' : hash % 3 === 1 ? '推流期' : '成熟存量';
        if (lifecycle !== pidLifecycle) return false;
      }

      if (pidSelectedCategory === '所有类目') return true;
      const catPath = getCategoryPathByPid(item.pid);
      return catPath.includes(pidSelectedCategory);
    });
  }, [stats, pidSearchQuery, pidSelectedCategory, pidLifecycle]);

  const paginatedPids = useMemo(() => {
    const start = (pidPage - 1) * pidPageSize;
    return filteredPids.slice(start, start + pidPageSize);
  }, [filteredPids, pidPage]);

  const filteredNewProducts = useMemo(() => {
    if (!stats?.todayNewProducts?.list) return [];
    let list = stats.todayNewProducts.list.filter(item => {
      const query = newProductsSearchQuery.trim().toLowerCase();
      const matchSearch = item.pid.includes(query) || 
                          item.name.toLowerCase().includes(query);
      if (!matchSearch) return false;
      if (newProductsSelectedCategory === '所有类目') return true;
      const catPath = item.categoryPath || getCategoryPathByPid(item.pid);
      return catPath.toLowerCase().includes(newProductsSelectedCategory.toLowerCase());
    });

    if (newProductsSortField && newProductsSortOrder) {
      list = [...list].sort((a, b) => {
        let valA = 0;
        let valB = 0;
        if (newProductsSortField === 'views') {
          valA = a.views;
          valB = b.views;
        } else if (newProductsSortField === 'occurrences') {
          valA = getNewProductOccurrenceCount(a.pid);
          valB = getNewProductOccurrenceCount(b.pid);
        } else if (newProductsSortField === 'accounts') {
          valA = getPidAccountCount(a.pid);
          valB = getPidAccountCount(b.pid);
        }

        if (newProductsSortOrder === 'asc') {
          return valA - valB;
        } else {
          return valB - valA;
        }
      });
    }
    return list;
  }, [stats, newProductsSearchQuery, newProductsSelectedCategory, newProductsSortField, newProductsSortOrder]);

  const paginatedNewProducts = useMemo(() => {
    const start = (newProductsPage - 1) * newProductsPageSize;
    return filteredNewProducts.slice(start, start + newProductsPageSize);
  }, [filteredNewProducts, newProductsPage]);

  const handleExportNewProductsCSV = () => {
    if (!stats?.todayNewProducts?.list) return;
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "序号,商品名称,商品PID,所属分类,PID 出现次数,今日播放量\n";
    filteredNewProducts.forEach((item, index) => {
      const globalRank = index + 1;
      const catPath = item.categoryPath || getCategoryPathByPid(item.pid);
      const occurrences = getNewProductOccurrenceCount(item.pid);
      csvContent += `${globalRank},"${item.name.replace(/"/g, '""')}",="${item.pid}","${catPath.replace(/"/g, '""')}",${occurrences},${(item.views / 10000).toFixed(1)}W\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `今日新增商品明细列表_${country}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportSinglePidCSV = (item: any) => {
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "商品名称,商品PID,所属分类,PID 出现次数,今日播放量\n";
    const catPath = item.categoryPath || getCategoryPathByPid(item.pid);
    const occurrences = getNewProductOccurrenceCount(item.pid);
    csvContent += `"${item.name.replace(/"/g, '""')}",="${item.pid}","${catPath.replace(/"/g, '""')}",${occurrences},${(item.views / 10000).toFixed(1)}W\n`;
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `新增商品_${item.pid}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!stats) return <div className="h-96 flex items-center justify-center text-[#888888]">载入中...</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="mb-8 flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#E5E3D8]/40 pb-5">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-sans font-bold text-[#111111] tracking-tight">大盘概览</h1>
          <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E5E3D8] text-xs font-bold text-slate-600">
            {countryFullLabel}
          </span>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {/* 新增账号按钮 */}
          <button
            onClick={() => {
              setModalMessageType('success');
              setModalSuccessMessage(null);
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2 bg-[#F3F2EE] hover:bg-[#EAE8E0] border border-[#E5E3D8] hover:border-[#CCCCCC] text-[#111111] rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-3xs cursor-pointer active:scale-98"
          >
            <Plus className="w-4 h-4 text-slate-700" />
            新增账号抓取
          </button>

          {/* 导出 Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsExportDropdownOpen(!isExportDropdownOpen)}
              className="px-4 py-2 bg-white hover:bg-[#FDFDFD] border border-[#E5E3D8] hover:border-[#CCCCCC] text-[#111111] rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-3xs cursor-pointer active:scale-98"
            >
              <Share2 className="w-4 h-4 text-slate-500" />
              导出数据
              <ChevronDown className={cn("w-3.5 h-3.5 text-slate-400 transition-transform", isExportDropdownOpen && "rotate-180")} />
            </button>
            
            <AnimatePresence>
              {isExportDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsExportDropdownOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="absolute right-0 mt-1.5 w-48 bg-[#FAF9F5] rounded-xl border border-[#E5E3D8] shadow-md p-1.5 z-20"
                  >
                    <button
                      onClick={() => {
                        handleExportExcel();
                        setIsExportDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-[#F5F4F0] rounded-lg transition-colors text-slate-700 flex items-center gap-2 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#527E65]" />
                      导出 Excel (.xlsx)
                    </button>
                    <button
                      onClick={() => {
                        handleExportCSV();
                        setIsExportDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-[#F5F4F0] rounded-lg transition-colors text-slate-705 flex items-center gap-2 font-mono cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#CE6D4C]" />
                      导出 CSV (.csv)
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <DateRangePicker
            value={dateRange}
            onChange={setDateRange}
            labelPrefix="日期范围"
            className="w-full sm:w-[210px] shrink-0"
            buttonClassName="h-auto py-2 bg-white hover:bg-[#FDFDFD] border border-[#E5E3D8] hover:border-[#CCCCCC] text-[#111111] rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-between shadow-3xs cursor-pointer active:scale-98 pl-10 pr-3"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="今日播放量平均值" value={todayAverageViews} trend={averageViewsTrend} icon={TrendingUp} unit=" 次/条" />
        <StatCard title="AI 账号数" value={aiAccountsCount} trend={stats.viewsGrowthRate.trend > 0 ? 5.8 : -2.1} icon={Sparkles} unit="个" />
        <StatCard title="实拍账号数" value={realAccountsCount} trend={4.5} icon={Users} unit="个" />
        <StatCard title="视频总数" value={stats.contentStructure.total} trend={stats.highGrowthCategories.trend} icon={Video} unit="个" />
      </div>

      {/* 内容结构占比 - 横向展示放在流量趋势分析板块上面 */}
      <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden mb-6">
        <CardHeader className="py-3.5 px-6 border-b border-[#E5E3D8] bg-[#FAFAF8]">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#527E65]" />
            <CardTitle className="text-sm sm:text-base font-bold text-[#111111] tracking-tight">内容结构占比</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5 bg-white">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* 1. 全盘内容 */}
            <div className="flex flex-col justify-between p-4 bg-[#FAF9F5]/40 hover:bg-[#FAF9F5]/80 border border-[#E5E3D8] rounded-xl transition-all duration-200 gap-3 shadow-3xs cursor-default">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="font-bold text-[#111111] flex items-center">
                    全盘内容 
                    <span className="text-[#888888] font-normal text-xs ml-1.5">({stats.contentStructure.total} 个)</span>
                  </span>
                </div>
                <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-[#F5F4F0] gap-[2px]">
                  <div className="bg-[#CE6D4C] transition-all duration-500" style={{ width: `${(stats.contentStructure.totalAd / stats.contentStructure.total) * 100}%` }}></div>
                  <div className="bg-[#527E65] transition-all duration-500" style={{ width: `${(stats.contentStructure.totalOrganic / stats.contentStructure.total) * 100}%` }}></div>
                </div>
                <div className="font-mono flex justify-between text-xs mt-2.5">
                  <span className="text-[#444444] font-semibold flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#CE6D4C] mr-1.5"></span>
                    投流 {stats.contentStructure.totalAd} 
                    <span className="text-[#888888] font-normal text-[10px] ml-1">({Math.round(stats.contentStructure.totalAd / stats.contentStructure.total * 100)}%)</span>
                  </span>
                  <span className="text-[#444444] font-semibold flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#527E65] mr-1.5"></span>
                    未投流 {stats.contentStructure.totalOrganic}
                    <span className="text-[#888888] font-normal text-[10px] ml-1">({Math.round(stats.contentStructure.totalOrganic / stats.contentStructure.total * 100)}%)</span>
                  </span>
                </div>
              </div>
            </div>

            {/* 2. AI 视频 */}
            <div className="flex flex-col justify-between p-4 bg-[#FAF9F5]/40 hover:bg-[#FAF9F5]/80 border border-[#E5E3D8] rounded-xl transition-all duration-200 gap-3 shadow-3xs cursor-default">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-[#111111] flex items-center font-bold">
                    <Sparkles className="w-4 h-4 mr-1.5 text-[#CE6D4C]" />
                    AI 视频 
                    <span className="text-[#888888] font-normal text-xs ml-1.5">({stats.contentStructure.aiVideos.total} 个)</span>
                  </span>
                  <span className="font-bold text-[#111111] text-xs bg-slate-100 px-1.5 py-0.5 rounded">{Math.round(stats.contentStructure.aiVideos.ratio * 100)}%</span>
                </div>
                <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-[#F5F4F0] gap-[2px]">
                  <div className="bg-[#CE6D4C] transition-all duration-500" style={{ width: `${(stats.contentStructure.aiVideos.ad / stats.contentStructure.aiVideos.total) * 100}%` }}></div>
                  <div className="bg-[#527E65] transition-all duration-500" style={{ width: `${(stats.contentStructure.aiVideos.organic / stats.contentStructure.aiVideos.total) * 100}%` }}></div>
                </div>
                <div className="font-mono flex justify-between text-xs mt-2.5">
                  <span className="text-[#444444] font-semibold flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#CE6D4C] mr-1.5"></span>
                    投流 {stats.contentStructure.aiVideos.ad}
                    <span className="text-[#888888] font-normal text-[10px] ml-1">({Math.round(stats.contentStructure.aiVideos.ad / stats.contentStructure.aiVideos.total * 100)}%)</span>
                  </span>
                  <span className="text-[#444444] font-semibold flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#527E65] mr-1.5"></span>
                    未投流 {stats.contentStructure.aiVideos.organic}
                    <span className="text-[#888888] font-normal text-[10px] ml-1">({Math.round(stats.contentStructure.aiVideos.organic / stats.contentStructure.aiVideos.total * 100)}%)</span>
                  </span>
                </div>
              </div>
            </div>

            {/* 3. 实拍原创 */}
            <div className="flex flex-col justify-between p-4 bg-[#FAF9F5]/40 hover:bg-[#FAF9F5]/80 border border-[#E5E3D8] rounded-xl transition-all duration-200 gap-3 shadow-3xs cursor-default">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-[#111111] flex items-center font-bold">
                    <Video className="w-4 h-4 mr-1.5 text-[#527E65]" />
                    实拍原创 
                    <span className="text-[#888888] font-normal text-xs ml-1.5">({stats.contentStructure.realVideos.total} 个)</span>
                  </span>
                  <span className="font-bold text-[#111111] text-xs bg-slate-100 px-1.5 py-0.5 rounded">{Math.round(stats.contentStructure.realVideos.ratio * 100)}%</span>
                </div>
                <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-[#F5F4F0] gap-[2px]">
                  <div className="bg-[#CE6D4C] transition-all duration-500" style={{ width: `${(stats.contentStructure.realVideos.ad / stats.contentStructure.realVideos.total) * 100}%` }}></div>
                  <div className="bg-[#527E65] transition-all duration-500" style={{ width: `${(stats.contentStructure.realVideos.organic / stats.contentStructure.realVideos.total) * 100}%` }}></div>
                </div>
                <div className="font-mono flex justify-between text-xs mt-2.5">
                  <span className="text-[#444444] font-semibold flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#CE6D4C] mr-1.5"></span>
                    投流 {stats.contentStructure.realVideos.ad}
                    <span className="text-[#888888] font-normal text-[10px] ml-1">({Math.round(stats.contentStructure.realVideos.ad / stats.contentStructure.realVideos.total * 100)}%)</span>
                  </span>
                  <span className="text-[#444444] font-semibold flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#527E65] mr-1.5"></span>
                    未投流 {stats.contentStructure.realVideos.organic}
                    <span className="text-[#888888] font-normal text-[10px] ml-1">({Math.round(stats.contentStructure.realVideos.organic / stats.contentStructure.realVideos.total * 100)}%)</span>
                  </span>
                </div>
              </div>
            </div>

          </div>
        </CardContent>
      </Card>

      <Card className="w-full flex flex-col shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] mb-6">
          <CardHeader className="pb-4 border-b border-[#E5E3D8]">
            <div className="flex flex-col space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3 flex-wrap">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-[#475569]" />
                    <CardTitle className="text-lg font-medium text-[#111111]">流量趋势分析</CardTitle>
                  </div>
                  
                  {/* Segmented viewType toggle */}
                  <div className="flex h-7 p-0.5 bg-[#F5F4F0] rounded-lg border border-[#E5E3D8] items-center text-xs shrink-0 font-semibold shadow-3xs">
                    <button
                      onClick={() => setViewType('total')}
                      className={cn(
                        "px-2.5 py-0.5 text-[11px] font-bold rounded-md transition-all duration-150 cursor-pointer",
                        viewType === 'total' 
                          ? "bg-white text-[#111111] shadow-2xs border border-[#E5E3D8]"
                          : "text-[#666666] hover:text-[#111111]"
                      )}
                    >
                      总播放量
                    </button>
                    <button
                      onClick={() => setViewType('average')}
                      className={cn(
                        "px-2.5 py-0.5 text-[11px] font-bold rounded-md transition-all duration-150 cursor-pointer",
                        viewType === 'average' 
                          ? "bg-white text-[#111111] shadow-2xs border border-[#E5E3D8]"
                          : "text-[#666666] hover:text-[#111111]"
                      )}
                    >
                      播放量平均值
                    </button>
                  </div>
                </div>
                
                {/* 移动到头部：完美解决图表遮挡，全局响应式适配 */}
                <div className="flex items-center space-x-1.5 text-xs bg-[#F5F4F0] px-3 py-1.5 rounded-lg border border-[#E5E3D8] text-[#111111] shadow-2xs w-fit whitespace-nowrap overflow-x-auto max-w-full">
                  <span className="w-2 h-2 rounded-full mr-0.5 animate-pulse shrink-0" style={{ backgroundColor: selectedCategories.includes('所有类目') ? '#2C2B29' : getCategoryColor(selectedCategories[0], 0) }} />
                  <span className="text-[#888888] font-normal shrink-0">对比:</span>
                  <span className="font-semibold text-[#111111] shrink-0 whitespace-nowrap">
                    {selectedCategories.includes('所有类目') ? '大盘 (全品类)' : selectedCategories.join(' vs ')}
                  </span>
                  <span className="text-[#CBCBC3] shrink-0">/</span>
                  <span className="font-semibold text-[#111111] shrink-0">{selectedContent}</span>
                  <span className="text-[#CBCBC3] shrink-0">/</span>
                  <span className="font-semibold text-[#111111] shrink-0">{selectedTraffic === '全部' ? '全流向' : selectedTraffic}</span>
                  {selectedLifecycle !== '全部' && (
                    <>
                      <span className="text-[#CBCBC3] shrink-0">/</span>
                      <span className="font-semibold text-[#111111] shrink-0">{selectedLifecycle}</span>
                    </>
                  )}
                </div>
              </div>
 
              {/* Responsive 3-Step Selection Flow */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {/* 1. Content Structure */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#888888] tracking-wider">① 锁定视频内容结构</span>
                  <div className="flex h-9 p-1 bg-[#F5F4F0] rounded-xl border border-[#E5E3D8] items-center w-full">
                    {[
                      { value: '全部', label: '全部' },
                      { value: 'AI 视频', label: 'AI视频' },
                      { value: '实拍原创', label: '实拍原创' }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setSelectedContent(opt.value)}
                        className={cn(
                          "flex-1 text-center py-1 text-xs font-bold rounded-lg transition-all duration-150 cursor-pointer",
                          selectedContent === opt.value
                            ? "bg-white text-[#111111] shadow-2xs border border-[#E5E3D8]"
                            : "text-[#666666] hover:text-[#111111]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
 
                {/* 2. Traffic Tagging */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#888888] tracking-wider">② 筛选投流/自然流</span>
                  <div className="flex h-9 p-1 bg-[#F5F4F0] rounded-xl border border-[#E5E3D8] items-center w-full">
                    {[
                      { value: '全部', label: '全部' },
                      { value: '投流', label: '投流' },
                      { value: '自然流', label: '自然流' }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setSelectedTraffic(opt.value)}
                        className={cn(
                          "flex-1 text-center py-1 text-xs font-bold rounded-lg transition-all duration-150 cursor-pointer",
                          selectedTraffic === opt.value
                            ? "bg-white text-[#111111] shadow-2xs border border-[#E5E3D8]"
                            : "text-[#666666] hover:text-[#111111]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Lifecycle Selection */}
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#888888] tracking-wider">③ 视频生命周期</span>
                  <div className="flex h-9 p-1 bg-[#F5F4F0] rounded-xl border border-[#E5E3D8] items-center w-full">
                    {[
                      { value: '全部', label: '全部' },
                      { value: '今日发布视频', label: '今日发布' },
                      { value: '推流期视频', label: '推流期' },
                      { value: '成熟存量视频', label: '成熟存量' }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setSelectedLifecycle(opt.value)}
                        className={cn(
                          "flex-1 text-center py-1 text-[10px] sm:text-xs font-bold rounded-lg transition-all duration-150 cursor-pointer",
                          selectedLifecycle === opt.value
                            ? "bg-white text-[#111111] shadow-2xs border border-[#E5E3D8]"
                            : "text-[#666666] hover:text-[#111111]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Pill Tray for Multi-comparison selection */}
              <div className="flex flex-col gap-2 pt-3 border-t border-[#E5E3D8]/50">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#888888] tracking-wider uppercase">品类对比面板 (最多可选 3 个品类直接比对)</span>
                  {selectedCategories.length > 1 || !selectedCategories.includes('所有类目') ? (
                    <button 
                      onClick={() => {
                        setSelectedCategories(['所有类目']);
                        setSelectedCategory('所有类目');
                      }} 
                      className="text-[10px] text-[#D97757] hover:underline font-bold transition-colors"
                    >
                      清除对比，恢复大盘
                    </button>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => {
                      setSelectedCategories(['所有类目']);
                      setSelectedCategory('所有类目');
                    }}
                    className={cn(
                      "px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer active:scale-95",
                      selectedCategories.includes('所有类目')
                        ? "bg-[#2C2B29] text-white border-[#2C2B29] shadow-3xs"
                        : "bg-white text-[#444444] border-[#E5E3D8] hover:bg-[#F9F9F8]"
                    )}
                  >
                    大盘流量综合值
                  </button>
                  {[
                    '美妆个护', '女装', '男装', '鞋靴', '箱包', '珠宝配饰', '运动户外', '3C数码', '家居日用',
                    '宠物用品', '孕婴童', '玩具', '餐饮美食', '生鲜水果', '虚拟商品', '汽车用品', '图书音像',
                    '钟表', '手机周边', '电脑办公', '家装建材', '医药保健'
                  ].map((cat, idx) => {
                    const isSelected = selectedCategories.includes(cat);
                    const pillColor = getCategoryColor(cat, idx);
                    return (
                      <button
                        key={cat}
                        onClick={() => {
                          if (isSelected) {
                            const updated = selectedCategories.filter(c => c !== cat);
                            if (updated.length === 0) {
                              setSelectedCategories(['所有类目']);
                              setSelectedCategory('所有类目');
                            } else {
                              setSelectedCategories(updated);
                              if (updated.length === 1) setSelectedCategory(updated[0]);
                            }
                          } else {
                            let temp = [...selectedCategories];
                            if (temp.includes('所有类目')) {
                              temp = [cat];
                            } else if (temp.length >= 3) {
                              temp.shift();
                              temp.push(cat);
                            } else {
                              temp.push(cat);
                            }
                            setSelectedCategories(temp);
                            setSelectedCategory(cat);
                          }
                        }}
                        className={cn(
                          "px-2.5 py-1 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer active:scale-95",
                          isSelected
                            ? "bg-white text-[#111111] shadow-3xs"
                            : "bg-white text-[#666666] border-[#E5E3D8] hover:bg-[#F9F9F8] hover:text-[#111111]"
                        )}
                        style={isSelected ? { borderColor: pillColor, borderWidth: '1.5px' } : {}}
                      >
                        {isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full shrink-0 animate-pulse" style={{ backgroundColor: pillColor }} />
                        )}
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 flex-1 flex flex-col justify-center">
            <AnimatePresence mode="wait">
              <motion.div 
                key={`${selectedCategories.join('-')}-${viewType}-${selectedContent}-${selectedTraffic}`}
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="relative w-full"
              >
                <div style={{ height: 280, width: '100%' }}>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={chartData} margin={{ top: 15, right: 38, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E3D8" />
                      <XAxis 
                        dataKey="date" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 11, fill: '#888888', fontWeight: 500 }} 
                        dy={5}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fontSize: 12, fill: '#888888', fontWeight: 500 }} 
                        tickFormatter={(val) => val >= 10000 ? `${(val / 10000).toFixed(0)}w` : val}
                      />
                      <Tooltip content={<TrendTooltip viewType={viewType} />} />
                      <Legend 
                        verticalAlign="top" 
                        height={36} 
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
                      />
                      {/* Market Reference Line */}
                      {selectedCategories.includes('所有类目') && (
                        <Line 
                          type="monotone" 
                          dataKey="大盘" 
                          name="大盘综合基线"
                          stroke="#2C2B29" 
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          dot={{ r: 2, strokeWidth: 1 }}
                          activeDot={{ r: 5 }}
                        />
                      )}
                      {/* Dynamic comparisons */}
                      {selectedCategories.map((cat, index) => {
                        if (cat === '所有类目') return null;
                        const strokeColor = getCategoryColor(cat, index);
                        return (
                          <Line 
                            key={cat}
                            type="monotone" 
                            dataKey={cat}
                            name={cat}
                            stroke={strokeColor} 
                            strokeWidth={2.5}
                            dot={{ r: 3, strokeWidth: 1 }}
                            activeDot={{ r: 6, strokeWidth: 0 }}
                          />
                        );
                      })}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            </AnimatePresence>
          </CardContent>
        </Card>

      {stats.todayNewProducts && (
        <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden mb-6">
          <CardHeader className="pb-4 border-b border-[#E5E3D8] bg-[#FAFAF8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#527E65]" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-lg font-medium text-[#111111]">今日新增商品明细列表</CardTitle>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-[#527E65]/10 text-[#527E65] border border-[#527E65]/20">
                    今日新增: {stats.todayNewProducts.value}
                  </span>
                </div>
                <CardDescription className="text-xs text-[#888888] mt-0.5">展示今日监控系统首次发现并录入的全部电商商品</CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  placeholder="搜索 PID 或商品..." 
                  value={newProductsSearchQuery}
                  onChange={(e) => setNewProductsSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-[7px] text-sm bg-white border border-[#E5E3D8] rounded-[8px] focus:outline-none focus:ring-2 focus:ring-[#475569]/20 focus:border-[#475569] transition-all w-[180px] leading-tight text-xs"
                />
              </div>
              <CustomSelect 
                value={newProductsSelectedCategory}
                onChange={setNewProductsSelectedCategory}
                options={[
                  '所有类目', '美妆个护', '女装', '男装', '鞋靴', '箱包', '珠宝配饰', '运动户外', '3C数码', '家居日用'
                ].map(item => ({ value: item, label: item }))}
                className="w-[125px]"
                buttonClassName="bg-white border border-[#E5E3D8] rounded-[8px] py-[7px] px-3 hover:bg-[#F9F9F8] transition-colors leading-tight text-xs font-semibold"
              />
              <button 
                onClick={handleExportNewProductsCSV}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F9F9F8] border border-[#E5E3D8] hover:border-[#CCCCCC] text-[#111111] px-3 py-[7px] rounded-[8px] text-xs font-semibold transition-all shadow-3xs cursor-pointer active:scale-98"
                title="导出下方新增商品清单 CSV"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#527E65]" />
                一键导出
              </button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F4F0]/50 text-[#666666] font-medium border-b border-[#E5E3D8]">
                  <tr>
                    <th className="px-6 py-4 rounded-tl-xl font-medium w-[80px]">序号</th>
                    <th className="px-6 py-4 font-medium">产品PID</th>
                    <th className="px-6 py-4 font-medium">所属三级类目</th>
                    <th className="px-6 py-4 font-medium text-center">
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => handleNewProductsSort('occurrences')}
                          className="flex items-center gap-1.5 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group"
                        >
                          PID 出现次数
                          {renderNewProductsSortIcon('occurrences')}
                        </button>
                      </div>
                    </th>
                    <th className="px-6 py-4 font-medium text-center">
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={() => handleNewProductsSort('accounts')}
                          className="flex items-center gap-1.5 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group"
                        >
                          带货账号数
                          {renderNewProductsSortIcon('accounts')}
                        </button>
                      </div>
                    </th>
                    <th className="px-6 py-4 rounded-tr-xl font-medium">
                      <div className="flex justify-start">
                        <button
                          type="button"
                          onClick={() => handleNewProductsSort('views')}
                          className="flex items-center gap-1.5 hover:text-slate-900 font-bold text-slate-800 transition-colors cursor-pointer select-none group"
                        >
                          今日播放量
                          {renderNewProductsSortIcon('views')}
                        </button>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3D8]/60">
                  {paginatedNewProducts.map((item, index) => {
                    const globalRank = ((newProductsPage - 1) * newProductsPageSize) + index + 1;
                    const catPath = item.categoryPath || getCategoryPathByPid(item.pid);
                    const occurrences = getNewProductOccurrenceCount(item.pid);
                    
                    return (
                      <tr 
                        key={item.pid}
                        className="hover:bg-[#FAFAF8] transition-all border-b border-[#E5E3D8]/40"
                      >
                        <td className="px-6 py-4">
                          <span className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold bg-[#F5F4F0] text-[#111111]"
                          )}>{globalRank}</span>
                        </td>
                        <td className="px-6 py-4 font-semibold font-mono text-[#888888] text-xs">{item.pid}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-1.5 sm:px-2.5 py-1 rounded-lg bg-[#F5F4F0] text-[#111111] text-xs font-semibold border border-[#E5E3D8]">
                            {catPath}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-amber-50 border border-amber-200/50 text-amber-800 text-xs font-semibold font-mono">
                            {occurrences} 次
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[#527E65]/10 border border-[#527E65]/20 text-[#527E65] text-xs font-semibold font-mono">
                            {getPidAccountCount(item.pid)} 个
                          </span>
                        </td>
                        <td className="px-6 py-4 text-[#444444] font-medium font-mono text-xs">{(item.views / 10000).toFixed(1)}W 次</td>
                      </tr>
                    );
                  })}
                  {filteredNewProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-[#888888]">
                        没有找到匹配的新增商品
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <PaginationJump 
              currentPage={newProductsPage}
              totalItems={filteredNewProducts.length}
              pageSize={newProductsPageSize}
              onPageChange={setNewProductsPage}
            />
          </CardContent>
        </Card>
      )}

      {stats.topGrowthPids && (
        <Card className="shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)] border-[#E5E3D8] rounded-[16px] overflow-hidden">
          <CardHeader className="pb-4 border-b border-[#E5E3D8] bg-[#FAFAF8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-medium text-[#111111]">商品 PID 播放量增长趋势</CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center h-8 p-0.5 bg-[#F5F4F0] rounded-lg border border-[#E5E3D8] shadow-3xs">
                {[
                  { value: '全部', label: '全部' },
                  { value: '今日发布', label: '今日发布' },
                  { value: '推流期', label: '推流期' },
                  { value: '成熟存量', label: '成熟存量' }
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setPidLifecycle(opt.value)}
                    className={cn(
                      "px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-md transition-all duration-150 cursor-pointer",
                      pidLifecycle === opt.value
                        ? "bg-white text-[#111111] shadow-2xs border border-[#E5E3D8]"
                        : "text-[#666666] hover:text-[#111111]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="text" 
                  placeholder="搜索 PID..." 
                  value={pidSearchQuery}
                  onChange={(e) => setPidSearchQuery(e.target.value)}
                  className="pl-9 pr-4 py-[7px] text-sm bg-white border border-[#E5E3D8] rounded-[8px] focus:outline-none focus:ring-2 focus:ring-[#475569]/20 focus:border-[#475569] transition-all w-[160px] leading-tight"
                />
              </div>
              <CustomSelect 
                value={pidSelectedCategory}
                onChange={setPidSelectedCategory}
                options={[
                  '所有类目', '美妆个护', '女装', '男装', '鞋靴', '箱包', '珠宝配饰', '运动户外', '3C数码', '家居日用', '宠物用品', '孕婴童', '玩具', '餐饮美食', '生鲜水果', '虚拟商品', '汽车用品', '图书音像', '钟表', '手机周边', '电脑办公', '家装建材', '医药保健'
                ].map(item => ({ value: item, label: item }))}
                className="w-[125px]"
                buttonClassName="bg-white border border-[#E5E3D8] rounded-[8px] py-[7px] px-3 hover:bg-[#F9F9F8] transition-colors leading-tight text-xs font-semibold"
              />

            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F4F0]/50 text-[#666666] font-medium border-b border-[#E5E3D8]">
                  <tr>
                    <th className="px-6 py-4 rounded-tl-xl font-medium w-[80px]">排名</th>
                    <th className="px-6 py-4 font-medium">产品PID</th>
                    <th className="px-6 py-4 font-medium">所属三级类目</th>
                    <th className="px-6 py-4 font-medium text-center">出现数量</th>
                    <th className="px-6 py-4 font-medium text-center">播放量 (万次)</th>
                    <th className="px-6 py-4 font-medium text-center">带货账号数</th>
                    <th className="px-6 py-4 rounded-tr-xl font-medium text-center">趋势增长</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E3D8]/60">
                  {paginatedPids.map((item, index) => {
                    const multiplier = pidGrowthPeriod === '3' ? 1 : 1.4; // Simulate data change
                    const calculatedGrowth = Math.round(item.growthRate * multiplier);
                    const globalRank = ((pidPage - 1) * pidPageSize) + index + 1;
                    const occurrences = getPidOccurrenceCount(item.pid, daysCount);
                    const prodName = getProductNameByPid(item.pid);
                    const catPath = getCategoryPathByPid(item.pid);
                    
                    return (
                      <tr 
                        key={item.pid}
                        className="hover:bg-[#FAFAF8] transition-all border-b border-[#E5E3D8]/40"
                      >
                        <td className="px-6 py-4">
                          <span className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                            globalRank === 1 ? "bg-[#D97757]/10 text-[#D97757]" :
                            globalRank === 2 ? "bg-[#8B7355]/10 text-[#8B7355]" :
                            globalRank === 3 ? "bg-[#6B7280]/10 text-[#6B7280]" :
                            "text-[#888888]"
                          )}>{globalRank}</span>
                        </td>
                        <td className="px-6 py-4 font-semibold font-mono text-[#888888] text-xs">{item.pid}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F5F4F0] text-[#111111] text-xs font-semibold border border-[#E5E3D8]">
                            {catPath}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center text-[#444444] font-medium font-mono text-xs">{occurrences} 次</td>
                        <td className="px-6 py-4 text-center text-[#444444] font-medium font-mono text-xs">{(item.views / 10000).toFixed(1)}W 次</td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-blue-50 border border-blue-200/50 text-blue-800 text-xs font-semibold font-mono">
                            {getPidAccountCount(item.pid)} 个
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center font-bold text-[#D97757] text-sm">
                            <ArrowUpRight className="w-3.5 h-3.5 mr-1" />
                            {calculatedGrowth}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPids.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-[#888888]">
                        没有找到匹配的 PID
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <PaginationJump 
              currentPage={pidPage}
              totalItems={filteredPids.length}
              pageSize={pidPageSize}
              onPageChange={setPidPage}
            />
          </CardContent>
        </Card>
      )}

      {/* 账号抓取新增 Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="absolute inset-0 bg-[#1e1e1a]/40 backdrop-blur-xs"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative w-full max-w-lg bg-[#FAF9F5] rounded-2xl border border-[#E5E3D8] shadow-xl overflow-hidden z-10 p-6 flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#E5E3D8] pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#475569]/10 rounded-xl">
                    <Users className="w-5 h-5 text-[#475569]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#111111] tracking-tight">TikTok 爆款达人监测部署</h3>
                    <p className="text-xs text-slate-500 mt-1 font-sans font-medium">配置节点获取云原生实时抓取数据</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-8 h-8 rounded-xl hover:bg-[#F5F4F0] border border-transparent hover:border-[#E5E3D8] flex items-center justify-center text-slate-400 hover:text-[#111111] transition-all cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* SUCCESS TOAST MESSAGE */}
              {modalSuccessMessage ? (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "p-5 border rounded-xl space-y-4",
                    modalMessageType === 'error'
                      ? "bg-rose-50 border-rose-200"
                      : "bg-emerald-50 border-emerald-200"
                  )}
                >
                  <div className="flex items-start gap-3.5">
                    {modalMessageType === 'error' ? (
                      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1.5">
                      <p className={cn("text-sm font-bold", modalMessageType === 'error' ? "text-rose-800" : "text-emerald-800")}>
                        {modalMessageType === 'error' ? '提交失败' : '提交成功'}
                      </p>
                      <p className={cn("text-sm leading-relaxed", modalMessageType === 'error' ? "text-rose-700" : "text-emerald-700")}>
                        {modalSuccessMessage}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (modalMessageType === 'error') {
                          setModalSuccessMessage(null);
                          return;
                        }
                        setIsAddModalOpen(false);
                      }}
                      className="px-5 py-2 bg-[#475569] hover:bg-[#334155] text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      {modalMessageType === 'error' ? '返回修改' : '完成并返回'}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <>
                  {/* Input Form Fields */}
                  <div className="space-y-5 mb-5">
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-bold text-[#444444] tracking-wide block">
                        批量粘贴 TikTok 达人 Username 账号清单 (每行一个)
                      </label>
                      <textarea
                        rows={5}
                        placeholder={`fashion_look_us\nbest_makeup_mx\nhits_detector_us`}
                        value={bulkAccounts}
                        onChange={(e) => setBulkAccounts(e.target.value)}
                        className="w-full min-h-[140px] max-h-[350px] resize-y px-3.5 py-2.5 bg-white border border-[#E5E3D8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#475569]/15 focus:border-[#475569] text-sm font-mono leading-relaxed transition-colors duration-150"
                      />
                      <span className="text-xs text-slate-500 font-medium block">
                        提示: 系统会自动去重，过滤多余空格与非法字符。
                      </span>
                      {bulkAccounts.trim() && (
                        <span className={cn(
                          "text-xs font-medium block",
                          parsedBulkHandles.length > 0 ? "text-slate-500" : "text-rose-600"
                        )}>
                          {parsedBulkHandles.length > 0
                            ? `已识别 ${parsedBulkHandles.length} 个账号: ${parsedBulkHandles.slice(0, 3).map((handle) => `@${handle}`).join('、')}${parsedBulkHandles.length > 3 ? '...' : ''}`
                            : '没有识别到有效账号，请输入 username、@username 或 TikTok 主页链接。'}
                        </span>
                      )}
                    </div>

                    {/* 配置视频抓取条数 (默认 1) */}
                    <div className="space-y-2 mt-4">
                      <label className="block text-xs sm:text-sm font-bold text-[#444444] tracking-wide">
                        配置这批账号要抓取的视频数量（获取最新发布）
                      </label>
                      <div className="flex items-center gap-2 max-w-[200px]">
                        <button
                          type="button"
                          onClick={() => setBulkVideoCount(prev => Math.max(1, (prev || 1) - 1))}
                          className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-[#E5E3D8] hover:bg-[#F5F4F0] text-[#111111] font-bold text-sm transition-colors hover:border-[#CCCCCC] cursor-pointer select-none active:scale-95 shrink-0"
                          title="减少条数"
                        >
                          －
                        </button>
                        <div className="relative flex-1">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            placeholder="1"
                            value={bulkVideoCount || ''}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/\D/g, '');
                              const val = parseInt(cleaned, 10);
                              setBulkVideoCount(isNaN(val) ? 0 : val);
                            }}
                            className="w-full text-center py-2 bg-white border border-[#E5E3D8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#475569]/15 focus:border-[#475569] text-sm font-mono font-bold text-slate-800 pr-8 pl-3"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold font-sans pointer-events-none select-none">
                            条
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBulkVideoCount(prev => (prev || 0) + 1)}
                          className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-[#E5E3D8] hover:bg-[#F5F4F0] text-[#111111] font-bold text-sm transition-colors hover:border-[#CCCCCC] cursor-pointer select-none active:scale-95 shrink-0"
                          title="增加条数"
                        >
                          ＋
                        </button>
                      </div>
                      <span className="text-xs text-slate-500 font-medium block leading-relaxed">
                        ℹ️ 支持点击加减按钮或手动输入。默认获取最新发布的第一条爆款视频，极速响应。
                      </span>
                    </div>
                  </div>

                  {/* BOTTOM DEFINE COUNTRY AREA: US AND MX */}
                  <div className="border-t border-[#E5E3D8]/50 pt-4 mb-5">
                    <label className="block text-xs sm:text-sm font-bold text-[#444444] mb-2 tracking-wide">
                      给这些账号定义国家 (抓取资源归属)
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setTargetCountry('US')}
                        className={cn(
                          "py-3 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-3xs",
                          targetCountry === 'US'
                            ? "bg-white border-[#527E65] text-[#527E65] hover:bg-[#527E65]/5"
                            : "bg-white border-[#E5E3D8] text-slate-600 hover:bg-[#F3F2EE]"
                        )}
                      >
                        <span className="text-base">🇺🇸</span>
                        <span>美国 (US)</span>
                        {targetCountry === 'US' && <Check className="w-4 h-4 text-[#527E65]" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTargetCountry('MX')}
                        className={cn(
                          "py-3 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-3xs",
                          targetCountry === 'MX'
                            ? "bg-white border-[#CE6D4C] text-[#CE6D4C] hover:bg-[#CE6D4C]/5"
                            : "bg-[#FAFAF8] border-[#E5E3D8] text-slate-600 hover:bg-[#F3F2EE]"
                        )}
                      >
                        <span className="text-base">🇲🇽</span>
                        <span>墨西哥 (MX)</span>
                        {targetCountry === 'MX' && <Check className="w-4 h-4 text-[#CE6D4C]" />}
                      </button>
                    </div>
                  </div>

                  {/* Actions Container without block outline or black borders */}
                  <div className="flex items-center justify-end gap-3 border-t border-[#E5E3D8] pt-4">
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-5 py-2.5 bg-white hover:bg-[#F5F4F0] border border-[#E5E3D8] hover:border-[#CCCCCC] text-slate-600 rounded-xl text-sm font-semibold transition-all cursor-pointer shadow-3xs"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitCrawlerAccount}
                      disabled={isSubmitting || parsedBulkHandles.length === 0}
                      className="px-6 py-2.5 bg-[#475569] hover:bg-[#334155] border-none text-white rounded-xl text-sm font-bold transition-all shadow-md flex items-center gap-2 active:scale-98 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <RotateCw className="w-4 h-4 animate-spin" />
                          部署节点中...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          开始实时抓取
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
