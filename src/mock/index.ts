import { Account, Product, Video, DashboardStats, CategoryData } from '../types';

export const mockAccounts: Account[] = [];

export const mockCategories: CategoryData[] = [];

export const mockProducts: Product[] = [];

export const mockVideos: Video[] = [];

export const generateTrend = (days: number, base: number) => {
  return Array.from({ length: days }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    const dateStr = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return {
      date: dateStr,
      views: 0,
      adViews: 0,
      categoryData: {},
      aiData: {},
      productData: {}
    };
  });
};

export const mockDashboardStats: DashboardStats = {
  todayNewProducts: { 
    value: 0, 
    trend: 0, 
    history: [],
    list: []
  },
  viewsGrowthRate: { 
    value: 0, 
    trend: 0, 
    history: [],
    countryDetails: []
  },
  todayNewHitsRate: { 
    value: 0, 
    trend: 0, 
    history: [],
    details: []
  },
  highGrowthCategories: { 
    value: 0, 
    trend: 0,
    list: []
  },
  contentStructure: {
    total: 0,
    totalAd: 0,
    totalOrganic: 0,
    aiVideos: { total: 0, ad: 0, organic: 0, ratio: 0 },
    realVideos: { total: 0, ad: 0, organic: 0, ratio: 0 }
  },
  topGrowthPids: [],
  totalViewsTrend: [],
};
