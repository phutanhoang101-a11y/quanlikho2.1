/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Lock } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { ErpProvider, useErp } from './context/ErpContext';
import { AlertsPage, InventoryStatsPage, ReportsPage } from './pages/AnalyticsAndReportsPages';
import { SuppliersPage } from './pages/CatalogPages';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ProductsPage } from './pages/ProductsPage';
import { CustomersPage, OrdersPage } from './pages/SalesPages';
import { StockHistoryPage, StockInPage, StockOutPage, StocktakePage } from './pages/StockOperationsPages';
import { AccountPage, EmployeesPage, SettingsPage } from './pages/SystemPages';

function ErpRouter() {
  const { currentUser, activePage, hasPermission, setActivePage } = useErp();

  if (!currentUser) {
    return <LoginPage />;
  }

  const isAllowed = activePage === 'account' || hasPermission(activePage);

  const renderPage = () => {
    if (!isAllowed) {
      const fallback = currentUser.permissions[0] || 'account';
      return (
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-10 text-center max-w-lg mx-auto mt-8">
          <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-[18px] font-bold text-[#1F2937]">Không có quyền truy cập chức năng này</h2>
          <p className="text-[13px] text-[#64748B] mt-1">
            Tài khoản của bạn chưa được Quản trị viên cấp quyền sử dụng mục này.
          </p>
          <button
            type="button"
            onClick={() => setActivePage(fallback)}
            className="mt-4 px-4 py-2 rounded-md bg-[#2563EB] text-white text-[13px] font-medium hover:bg-blue-700"
          >
            Quay về trang được cấp quyền
          </button>
        </div>
      );
    }

    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'orders':
        return <OrdersPage />;
      case 'customers':
        return <CustomersPage />;
      case 'products':
        return <ProductsPage />;
      case 'suppliers':
        return <SuppliersPage />;
      case 'stock_in':
        return <StockInPage />;
      case 'stock_out':
        return <StockOutPage />;
      case 'stocktake':
        return <StocktakePage />;
      case 'stock_history':
        return <StockHistoryPage />;
      case 'inventory_stats':
        return <InventoryStatsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'employees':
        return <EmployeesPage />;
      case 'account':
        return <AccountPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
}

export default function App() {
  return (
    <ErpProvider>
      <ErpRouter />
    </ErpProvider>
  );
}
