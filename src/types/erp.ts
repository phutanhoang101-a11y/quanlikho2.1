export type PermissionKey =
  | 'dashboard'
  | 'orders'
  | 'customers'
  | 'products'
  | 'suppliers'
  | 'stock_in'
  | 'stock_out'
  | 'stocktake'
  | 'stock_history'
  | 'inventory_stats'
  | 'reports'
  | 'alerts'
  | 'employees'
  | 'settings';

export type PageId = PermissionKey | 'account';

export type ProductStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type ActiveStatus = 'active' | 'inactive';
export type EmployeeRole = 'Quản trị viên' | 'Thủ kho' | 'Nhân viên bán hàng' | 'Kế toán';
export type OrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type CustomerType = 'Khách lẻ' | 'Đại lý' | 'Dự án công trình';

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  status: ActiveStatus;
}

export interface Product {
  id: string;
  code: string;
  sku: string;
  barcode: string;
  name: string;
  productGroup: string;
  productType: string;
  unit: string;
  supplierId: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  imageUrl: string;
  description: string;
}

export interface StockInItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface StockInReceipt {
  id: string;
  code: string;
  date: string;
  supplierId: string;
  staffId: string;
  staffName: string;
  note: string;
  items: StockInItem[];
  totalQuantity: number;
  totalAmount: number;
}

export interface StockOutItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface StockOutReceipt {
  id: string;
  code: string;
  date: string;
  staffId: string;
  staffName: string;
  recipient: string;
  reason: string;
  note: string;
  items: StockOutItem[];
  totalQuantity: number;
  totalAmount: number;
  linkedOrderCode?: string;
}

export interface StocktakeLine {
  productId: string;
  systemQty: number;
  actualQty: number;
  variance: number;
  note: string;
}

export interface StocktakeRecord {
  id: string;
  code: string;
  date: string;
  staffId: string;
  staffName: string;
  reconciled: boolean;
  note: string;
  lines: StocktakeLine[];
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  type: CustomerType;
  phone: string;
  email: string;
  address: string;
  taxCode?: string;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderCode: string;
  invoiceCode: string;
  date: string;
  customerId: string;
  staffId: string;
  staffName: string;
  paymentMethod: 'Tiền mặt' | 'Chuyển khoản' | 'Công nợ 30 ngày';
  vatRate: number;
  discount: number;
  status: OrderStatus;
  note: string;
  items: OrderItem[];
  subtotal: number;
  vatAmount: number;
  totalAmount: number;
}

export interface Employee {
  id: string;
  code: string;
  fullName: string;
  username: string;
  password: string;
  phone: string;
  email: string;
  role: EmployeeRole;
  status: 'active' | 'locked';
  avatarUrl: string;
  permissions: PermissionKey[];
}

export interface CompanySettings {
  companyName: string;
  shortName: string;
  taxCode: string;
  phone: string;
  email: string;
  address: string;
  defaultMinStock: number;
  vatDefault: number;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

export interface PrefillStockInItem {
  productId: string;
  quantity: number;
}
