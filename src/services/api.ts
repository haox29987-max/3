import { Account, Product, Video, DashboardStats, CategoryData } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => response.statusText);
    let message = text || response.statusText;
    try {
      const payload = JSON.parse(text);
      if (typeof payload?.detail === 'string') {
        message = payload.detail;
      } else if (Array.isArray(payload?.detail)) {
        message = payload.detail
          .map((item: any) => item?.msg || JSON.stringify(item))
          .join('；');
      }
    } catch {
      // Keep the original response text when the backend did not return JSON.
    }
    throw new Error(message || `API ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const DashboardService = {
  getStats: async (dateRange: string = '14', country?: 'US' | 'MX'): Promise<DashboardStats> => {
    const query = new URLSearchParams({ dateRange });
    if (country) query.set('country', country);
    return request<DashboardStats>(`/api/dashboard/stats?${query.toString()}`);
  },
};

export const ProductService = {
  getProducts: async (country?: 'US' | 'MX'): Promise<Product[]> => {
    const query = country ? `?country=${encodeURIComponent(country)}` : '';
    return request<Product[]>(`/api/products${query}`);
  },
};

export const AccountService = {
  getAccounts: async (country?: 'US' | 'MX'): Promise<Account[]> => {
    const query = country ? `?country=${encodeURIComponent(country)}` : '';
    return request<Account[]>(`/api/accounts${query}`);
  },
};

export const VideoService = {
  getVideos: async (country?: 'US' | 'MX'): Promise<Video[]> => {
    const query = country ? `?country=${encodeURIComponent(country)}` : '';
    return request<Video[]>(`/api/videos${query}`);
  },
};

export const CategoryService = {
  getCategories: async (country?: 'US' | 'MX'): Promise<CategoryData[]> => {
    const query = country ? `?country=${encodeURIComponent(country)}` : '';
    return request<CategoryData[]>(`/api/categories${query}`);
  },
};

export interface CrawlJob {
  jobId: string;
  status: string;
  handles: string[];
  videoLimit: number;
}

export interface CrawlJobStatus {
  id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  handles: string[];
  videoLimit: number;
  productCountry: string;
  totalAccounts: number;
  succeeded: number;
  failed: number;
  error: string;
  createdAt: string;
  startedAt: string;
  finishedAt: string;
}

export const CrawlService = {
  startAccounts: async (params: {
    accounts: string;
    videoLimit: number;
    productCountry: 'AUTO' | 'US' | 'MX';
    concurrency?: number;
  }): Promise<CrawlJob> => {
    return request<CrawlJob>('/api/crawl/accounts', {
      method: 'POST',
      body: JSON.stringify({
        accounts: params.accounts,
        video_limit: params.videoLimit,
        product_country: params.productCountry,
        concurrency: params.concurrency ?? 5,
      }),
    });
  },
  getJob: async (jobId: string): Promise<CrawlJobStatus> => {
    return request<CrawlJobStatus>(`/api/crawl/jobs/${encodeURIComponent(jobId)}`);
  },
};
