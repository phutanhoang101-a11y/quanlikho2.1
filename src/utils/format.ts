import { EmployeeRole, OrderStatus, PermissionKey, Product, ProductStatus } from '../types/erp';

export const DEFAULT_PRODUCT_GROUPS: string[] = [
  'Camera giám sát',
  'Thiết bị mạng',
  'Thiết bị điện thông minh',
  'Đèn LED',
  'Phụ kiện công nghệ',
];

export const PERMISSION_DEFINITIONS: {
  key: PermissionKey;
  label: string;
  group: string;
}[] = [
  { key: 'dashboard', label: 'Xem Dashboard tổng quan', group: 'Tổng quan' },
  { key: 'orders', label: 'Quản lý đơn hàng & hóa đơn', group: 'Bán hàng & Đối tác' },
  { key: 'customers', label: 'Quản lý khách hàng & lịch sử mua', group: 'Bán hàng & Đối tác' },
  { key: 'products', label: 'Quản lý sản phẩm, SKU & mã vạch', group: 'Quản lý kho' },
  { key: 'suppliers', label: 'Quản lý nhà cung cấp', group: 'Quản lý kho' },
  { key: 'stock_in', label: 'Lập phiếu nhập kho', group: 'Nghiệp vụ kho' },
  { key: 'stock_out', label: 'Lập phiếu xuất kho', group: 'Nghiệp vụ kho' },
  { key: 'stocktake', label: 'Kiểm kê kho hàng', group: 'Nghiệp vụ kho' },
  { key: 'stock_history', label: 'Xem lịch sử nhập xuất', group: 'Nghiệp vụ kho' },
  { key: 'inventory_stats', label: 'Thống kê tồn kho & xuất Excel', group: 'Báo cáo - Thống kê' },
  { key: 'reports', label: 'Xem báo cáo & xuất Excel', group: 'Báo cáo - Thống kê' },
  { key: 'alerts', label: 'Xem & xử lý cảnh báo tồn kho', group: 'Báo cáo - Thống kê' },
  { key: 'employees', label: 'Quản lý nhân viên & phân quyền', group: 'Hệ thống' },
  { key: 'settings', label: 'Cài đặt hệ thống', group: 'Hệ thống' },
];

export const ALL_PERMISSION_KEYS: PermissionKey[] = PERMISSION_DEFINITIONS.map((p) => p.key);

export const ROLE_DEFAULT_PERMISSIONS: Record<EmployeeRole, PermissionKey[]> = {
  'Quản trị viên': ALL_PERMISSION_KEYS,
  'Thủ kho': [
    'dashboard',
    'products',
    'suppliers',
    'stock_in',
    'stock_out',
    'stocktake',
    'stock_history',
    'inventory_stats',
    'alerts',
  ],
  'Nhân viên bán hàng': [
    'dashboard',
    'orders',
    'customers',
    'products',
    'inventory_stats',
  ],
  'Kế toán': [
    'dashboard',
    'orders',
    'customers',
    'stock_history',
    'inventory_stats',
    'reports',
  ],
};

export function getPermissionLabel(key: PermissionKey): string {
  return PERMISSION_DEFINITIONS.find((p) => p.key === key)?.label || key;
}

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('vi-VN').format(num || 0);
}

export function formatDateVN(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTotalStock(product: Product): number {
  return product.stock || 0;
}

export function getProductStatus(product: Product): ProductStatus {
  const total = getTotalStock(product);
  if (total <= 0) return 'out_of_stock';
  if (total <= product.minStock) return 'low_stock';
  return 'in_stock';
}

export function getProductStatusLabel(status: ProductStatus): string {
  switch (status) {
    case 'in_stock':
      return 'Còn hàng';
    case 'low_stock':
      return 'Sắp hết hàng';
    case 'out_of_stock':
      return 'Hết hàng';
  }
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'Chờ xử lý';
    case 'confirmed':
      return 'Đã xác nhận';
    case 'completed':
      return 'Hoàn thành';
    case 'cancelled':
      return 'Đã hủy';
  }
}

export function generateBarcodeBars(code: string): number[] {
  const clean = (code || '893000000000').trim();
  const bars: number[] = [2, 1, 2, 1];
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charCodeAt(i);
    bars.push((ch % 3) + 1, ((ch >> 2) % 2) + 1, ((ch >> 4) % 3) + 1, 1);
  }
  bars.push(2, 1, 2);
  return bars;
}

export function generateNextCode(prefix: string, existingCodes: string[]): string {
  const today = getTodayISO().replace(/-/g, '');
  const basePrefix = `${prefix}-${today}-`;
  let maxNum = 0;
  for (const c of existingCodes) {
    if (c.startsWith(basePrefix)) {
      const tail = parseInt(c.slice(basePrefix.length), 10);
      if (!Number.isNaN(tail) && tail > maxNum) maxNum = tail;
    }
  }
  return `${basePrefix}${String(maxNum + 1).padStart(3, '0')}`;
}
