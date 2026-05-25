export interface Account {
  id: string; // 用户 ID
  internalId?: string;
  sourceId?: string;
  secUid: string; // secUid
  username: string; // 账号 (TikTok handle)
  nickname: string; // 昵称
  signature: string; // 简介
  estimatedRegisterTime: string; // 推算注册时间
  followers: number; // 粉丝数
  followingCount: number; // 关注数
  totalLikes: number; // 总获赞数
  totalVideos: number; // 总视频数 (or total videos we collected)
  homepageUrl: string;
  avatar: string;
  hasShowcase: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  aiContentRatio: number;
  realContentRatio: number;
  adVideoRatio?: number;
  lastUpdated: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING_DELETE';
}

export interface Product {
  id: string;
  internalId?: string;
  name: string;
  category1: string;
  category2: string;
  category3: string;
  price: number;
  heatLevel: 'S' | 'A' | 'B' | 'C';
  totalSales: number;
  growthRate3d: number;
  growthRate7d: number;
  videoCount: number;
  accountCoverage: number;
  imageUrl?: string;
  sellerId?: string;
  skuCount?: string;
  productUrl?: string;
  shopName?: string;
  rating?: string;
  yesterdaySales?: string;
  infoStatus?: string;
  infoError?: string;
}

export interface Video {
  id: string; // TikTok 视频 ID (视频编号)
  internalId?: string;
  accountId: string;
  internalAccountId?: string;
  productId?: string;
  title: string; // 视频文案 (视频标题/描述/hashtags)
  url: string; // 视频播放页链接
  coverUrl: string; // 视频封面图 URL (封面链接)
  duration: number; // 视频时长，单位秒 (时长秒)
  publishDate: string; // 视频发布时间 (发布日期)
  playCount: number; // playCount (播放量)
  diggCount: number; // diggCount (点赞量)
  commentCount: number; // commentCount (评论数)
  shareCount: number; // shareCount (分享数)
  collectCount: number; // collectCount (收藏数)
  isAd: boolean; // 是否广告/投流视频 (是否投流)
  qualityScore: number; // TikTok 返回的视频质量分 (视频质量得分)
  videoMajorCategory: string; // 程序映射后的视频大类 (视频大类目)
  videoMinorCategory: string; // 程序映射后的视频细分类目 (视频小类目)
  attachedProductIds: string[]; // 视频挂载的商品 ID 汇总 (带货商品编号)
  productCategoriesSummary: string; // 挂载商品的一级类目汇总 (商品类目汇总)
  productCategoryPathsSummary: string; // 商品完整类目路径汇总 (商品类目路径汇总)
  productDetails: string; // 每个挂载商品的详细类目信息 (商品明细)
  
  // keep legacy fields to prevent compile friction
  views: number;
  likes: number;
  comments: number;
  shares: number;
  publishTime: string;
  isAiGenerated: boolean;
  tags: string[];
  status: 'NORMAL' | 'VIRAL' | 'SHADOWBANNED' | 'DECLINING';
  views3dGrowth: number;
  views7dGrowth: number;
  videoAgeDay?: number | null;
  videoLifecycleType?: 'TODAY_PUBLISHED' | 'PUSH_PERIOD' | 'MATURE_EXISTING' | 'OUT_OF_TRACKING_WINDOW' | '';
}

export interface DashboardStats {
  todayNewProducts: { value: number; trend: number; history?: number[]; list?: { pid: string, name: string, category?: string, categoryPath?: string, views: number }[] };
  viewsGrowthRate: { value: number; trend: number; history?: number[]; countryDetails?: { country: string, views: number, trend: number }[] };
  todayNewHitsRate: { value: number; trend: number; history?: number[]; details?: { name: string, hitRate: string }[] };
  highGrowthCategories: { value: number; trend: number; history?: number[]; list?: { name: string, growth: number }[] };
  contentStructure: {
    total: number;
    totalAd: number;
    totalOrganic: number;
    aiVideos: { total: number; ad: number; organic: number; ratio: number };
    realVideos: { total: number; ad: number; organic: number; ratio: number };
  };
  topGrowthPids?: { pid: string; productName: string; growthRate: number; views: number }[];
  totalViewsTrend: { 
    date: string; 
    views: number; 
    adViews: number;
    categoryData?: Record<string, { views: number; adViews: number }>;
    aiData?: Record<string, { views: number; adViews: number }>;
    productData?: Record<string, { views: number; adViews: number }>;
  }[];
}

export interface CategoryData {
  id: string;
  name: string;
  level: 1 | 2 | 3;
  parentId?: string;
  heatScore: number;
  growthRate: number;
  videoCount: number;
  totalViews: number;
  adRatio: number;
  aiRatio: number;
  children?: CategoryData[];
}
