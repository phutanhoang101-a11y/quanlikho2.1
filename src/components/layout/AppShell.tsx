import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  UserSquare2,
  X,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PageId, PermissionKey } from '../../types/erp';
import { getProductStatus, getTotalStock } from '../../utils/format';
import { BrandLogo, ConfirmModal, ToastContainer, UserAvatar } from '../common/UiPrimitives';

interface NavItem {
  id: PageId | 'logout';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
  permission?: PermissionKey;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const PAGE_TITLES: Record<PageId, { title: string; group: string }> = {
  dashboard: { title: 'Dashboard tổng quan', group: 'Tổng quan' },
  orders: { title: 'Quản lý đơn hàng & hóa đơn', group: 'Bán hàng & Đối tác' },
  customers: { title: 'Khách hàng & lịch sử mua', group: 'Bán hàng & Đối tác' },
  products: { title: 'Quản lý sản phẩm & SKU', group: 'Quản lý kho' },
  suppliers: { title: 'Quản lý nhà cung cấp', group: 'Quản lý kho' },
  stock_in: { title: 'Phiếu nhập kho', group: 'Nghiệp vụ kho' },
  stock_out: { title: 'Phiếu xuất kho', group: 'Nghiệp vụ kho' },
  stocktake: { title: 'Kiểm kê kho', group: 'Nghiệp vụ kho' },
  stock_history: { title: 'Lịch sử nhập xuất', group: 'Nghiệp vụ kho' },
  inventory_stats: { title: 'Thống kê tồn kho', group: 'Báo cáo - Thống kê' },
  reports: { title: 'Báo cáo & xuất Excel', group: 'Báo cáo - Thống kê' },
  alerts: { title: 'Cảnh báo tồn kho', group: 'Báo cáo - Thống kê' },
  employees: { title: 'Quản lý nhân viên & phân quyền', group: 'Hệ thống' },
  account: { title: 'Quản lý tài khoản', group: 'Hệ thống' },
  settings: { title: 'Cài đặt hệ thống', group: 'Hệ thống' },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    activePage,
    setActivePage,
    hasPermission,
    logout,
    products,
    navigateToStockInWithItems,
  } = useErp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const alertProducts = useMemo(() => {
    return products
      .filter((p) => getProductStatus(p) !== 'in_stock')
      .sort((a, b) => getTotalStock(a) - getTotalStock(b));
  }, [products]);

  const rawGroups: NavGroup[] = [
    {
      title: 'TỔNG QUAN',
      items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard' }],
    },
    {
      title: 'BÁN HÀNG & ĐỐI TÁC',
      items: [
        { id: 'orders', label: 'Đơn hàng & Hóa đơn', icon: ShoppingCart, permission: 'orders' },
        { id: 'customers', label: 'Khách hàng', icon: Users, permission: 'customers' },
      ],
    },
    {
      title: 'QUẢN LÝ KHO',
      items: [
        { id: 'products', label: 'Quản lý sản phẩm', icon: Package, permission: 'products' },
        { id: 'suppliers', label: 'Quản lý nhà cung cấp', icon: Truck, permission: 'suppliers' },
      ],
    },
    {
      title: 'NGHIỆP VỤ KHO',
      items: [
        { id: 'stock_in', label: 'Nhập kho', icon: ArrowDownToLine, permission: 'stock_in' },
        { id: 'stock_out', label: 'Xuất kho', icon: ArrowUpFromLine, permission: 'stock_out' },
        { id: 'stocktake', label: 'Kiểm kê kho', icon: ClipboardCheck, permission: 'stocktake' },
        { id: 'stock_history', label: 'Lịch sử nhập xuất', icon: ArrowLeftRight, permission: 'stock_history' },
      ],
    },
    {
      title: 'BÁO CÁO - THỐNG KÊ',
      items: [
        { id: 'inventory_stats', label: 'Thống kê tồn kho', icon: Boxes, permission: 'inventory_stats' },
        { id: 'reports', label: 'Báo cáo nhập xuất', icon: FileSpreadsheet, permission: 'reports' },
        {
          id: 'alerts',
          label: 'Cảnh báo tồn kho',
          icon: AlertTriangle,
          badgeCount: alertProducts.length,
          permission: 'alerts',
        },
      ],
    },
    {
      title: 'HỆ THỐNG',
      items: [
        { id: 'employees', label: 'Nhân viên & Phân quyền', icon: UserSquare2, permission: 'employees' },
        { id: 'account', label: 'Quản lý tài khoản', icon: UserCog },
        { id: 'settings', label: 'Cài đặt', icon: Settings, permission: 'settings' },
        { id: 'logout', label: 'Đăng xuất', icon: LogOut },
      ],
    },
  ];

  const navGroups = useMemo(() => {
    return rawGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.permission || hasPermission(item.permission)),
      }))
      .filter((group) => group.items.length > 0);
  }, [currentUser]);

  const handleNavClick = (id: PageId | 'logout') => {
    if (id === 'logout') {
      logout();
      return;
    }
    setActivePage(id);
    setMobileOpen(false);
  };

  const currentMeta = PAGE_TITLES[activePage];
  const canViewAlerts = hasPermission('alerts');
  const canStockIn = hasPermission('stock_in');

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#1E3A5F] text-white select-none">
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <BrandLogo compact={collapsed && !isMobile} />
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded text-blue-100 hover:bg-white/10"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded text-blue-100 hover:bg-white/10 hidden lg:inline-flex"
            aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
        {navGroups.map((group) => (
          <div key={group.title}>
            {(!collapsed || isMobile) && (
              <div className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wider text-blue-200/70">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activePage;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#2563EB] text-white'
                        : item.id === 'logout'
                        ? 'text-red-200 hover:bg-red-500/20 hover:text-white'
                        : 'text-blue-100/90 hover:bg-white/10 hover:text-white'
                    } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {(!collapsed || isMobile) && (
                      <>
                        <span className="flex-1 text-left whitespace-nowrap truncate">{item.label}</span>
                        {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                          <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded bg-[#F59E0B] text-slate-950 tabular-nums">
                            {item.badgeCount}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#1F2937]">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 no-print ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-[260px] max-w-[85vw] h-full z-10">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Layout */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-[256px]'
        }`}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-md border border-[#E2E8F0] text-[#1F2937] hover:bg-[#F8FAFC]"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[12px] text-[#64748B] flex items-center gap-1.5 whitespace-nowrap">
                <span>{currentMeta.group}</span>
                <span aria-hidden="true">/</span>
                <span className="text-[#2563EB] font-medium truncate">{currentMeta.title}</span>
              </div>
              <h1 className="text-[18px] sm:text-[20px] font-bold text-[#1F2937] leading-tight truncate">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Notification Bell */}
            {canViewAlerts && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setProfileOpen(false);
                  }}
                  className="relative p-2 rounded-md border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#1F2937] hover:bg-[#F8FAFC] cursor-pointer"
                  aria-label="Thông báo cảnh báo tồn kho"
                >
                  <Bell className="w-4 h-4" />
                  {alertProducts.length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {alertProducts.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-lg border border-[#E2E8F0] shadow-lg overflow-hidden z-40">
                    <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                      <span className="text-[13px] font-semibold text-[#1F2937]">
                        Cảnh báo tồn kho ({alertProducts.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          setActivePage('alerts');
                        }}
                        className="text-[12px] font-medium text-[#2563EB] hover:underline"
                      >
                        Xem tất cả
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                      {alertProducts.length === 0 ? (
                        <div className="p-4 text-[13px] text-[#64748B] text-center">
                          Tất cả sản phẩm đang ở mức tồn kho an toàn.
                        </div>
                      ) : (
                        alertProducts.map((p) => {
                          const qty = getTotalStock(p);
                          const isOut = qty === 0;
                          return (
                            <div key={p.id} className="px-4 py-3 hover:bg-[#F8FAFC] flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium text-[#1F2937] truncate">{p.name}</div>
                                <div className="text-[12px] text-[#64748B] font-mono tabular-nums mt-0.5">
                                  {p.sku} · Tồn: <span className={isOut ? 'text-[#DC2626] font-semibold' : 'text-[#F59E0B] font-semibold'}>{qty}</span> / Tối thiểu {p.minStock}
                                </div>
                              </div>
                              {canStockIn && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNotifOpen(false);
                                    navigateToStockInWithItems([
                                      { productId: p.id, quantity: Math.max(10, p.minStock * 2 - qty) },
                                    ]);
                                  }}
                                  className="px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100 whitespace-nowrap shrink-0"
                                >
                                  Nhập bổ sung
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-md border border-[#E2E8F0] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <UserAvatar
                  src={currentUser?.avatarUrl}
                  alt={currentUser?.fullName || 'Nhân viên'}
                  size="sm"
                />
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-[13px] font-semibold text-[#1F2937] whitespace-nowrap">
                    {currentUser?.fullName}
                  </div>
                  <div className="text-[11px] text-[#64748B] whitespace-nowrap">{currentUser?.role}</div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg border border-[#E2E8F0] shadow-lg overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <div className="text-[13px] font-semibold text-[#1F2937] truncate">
                      {currentUser?.fullName}
                    </div>
                    <div className="text-[12px] text-[#64748B] truncate">{currentUser?.email}</div>
                  </div>
                  <div className="py-1">
                    {hasPermission('reports') && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          setActivePage('reports');
                        }}
                        className="w-full px-4 py-2 text-left text-[13px] text-[#1F2937] hover:bg-[#F8FAFC] flex items-center gap-2"
                      >
                        <BarChart3 className="w-4 h-4 text-[#64748B]" />
                        <span>Báo cáo & Xuất Excel</span>
                      </button>
                    )}
                    {hasPermission('reports') && <div className="my-1 border-t border-[#E2E8F0]" />}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full px-4 py-2 text-left text-[13px] text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <ConfirmModal />
      <ToastContainer />
    </div>
  );
}
