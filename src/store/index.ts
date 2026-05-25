import { create } from 'zustand';
import type { CrawlJobStatus } from '@/services/api';

interface AppState {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  dateRange: 'today' | '3d' | '7d' | '30d';
  setDateRange: (range: 'today' | '3d' | '7d' | '30d') => void;
  country: 'US' | 'MX';
  setCountry: (country: 'US' | 'MX') => void;
  activeCrawlJobId: string | null;
  activeCrawlJob: CrawlJobStatus | null;
  setActiveCrawlJobId: (jobId: string | null) => void;
  setActiveCrawlJob: (job: CrawlJobStatus | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isSidebarOpen: true,
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  dateRange: '7d',
  setDateRange: (range) => set({ dateRange: range }),
  country: 'US',
  setCountry: (country) => set({ country }),
  activeCrawlJobId: typeof window !== 'undefined' ? window.localStorage.getItem('activeCrawlJobId') : null,
  activeCrawlJob: null,
  setActiveCrawlJobId: (jobId) => {
    if (typeof window !== 'undefined') {
      if (jobId) {
        window.localStorage.setItem('activeCrawlJobId', jobId);
      } else {
        window.localStorage.removeItem('activeCrawlJobId');
      }
    }
    set({ activeCrawlJobId: jobId });
  },
  setActiveCrawlJob: (job) => set({ activeCrawlJob: job }),
}));
