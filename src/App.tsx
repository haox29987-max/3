import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '@/layouts/DashboardLayout';
import DashboardPage from '@/pages/Dashboard';
import ProductsPage from '@/pages/Products';
import AccountsPage from '@/pages/Accounts';
import VideosPage from '@/pages/Videos';
import AdsPage from '@/pages/Ads';
import CategoriesPage from '@/pages/Categories';
import AlertsPage from '@/pages/Alerts';
import RetentionPage from '@/pages/Retention';
import ReportsPage from '@/pages/Reports';
import SettingsPage from '@/pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="videos" element={<VideosPage />} />
          <Route path="ads" element={<AdsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="retention" element={<RetentionPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
