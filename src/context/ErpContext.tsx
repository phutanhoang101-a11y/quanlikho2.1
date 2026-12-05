import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CUSTOMERS,
  INITIAL_EMPLOYEES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_STOCKTAKES,
  INITIAL_STOCK_IN,
  INITIAL_STOCK_OUT,
  INITIAL_SUPPLIERS,
} from '../data/seedData';
import {
  CompanySettings,
  Customer,
  Employee,
  Order,
  OrderStatus,
  PageId,
  PermissionKey,
  PrefillStockInItem,
  Product,
  StockInReceipt,
  StockOutReceipt,
  StocktakeRecord,
  Supplier,
  ToastItem,
} from '../types/erp';
import { ALL_PERMISSION_KEYS, generateNextCode } from '../utils/format';

const STORAGE_KEY = 'khanhlinh_erp_state_v2';
const AUTH_KEY = 'khanhlinh_erp_auth_v2';

const LEGACY_CAT_MAP: Record<string, string> = {
  'cat-1': 'Camera giám sát',
  'cat-2': 'Thiết bị mạng',
  'cat-3': 'Thiết bị điện thông minh',
  'cat-4': 'Đèn LED',
  'cat-5': 'Phụ kiện công nghệ',
};

interface PersistedState {
  suppliers: Supplier[];
  products: Product[];
  stockInReceipts: StockInReceipt[];
  stockOutReceipts: StockOutReceipt[];
  stocktakes: StocktakeRecord[];
  customers: Customer[];
  orders: Order[];
  employees: Employee[];
  settings: CompanySettings;
}

function getInitialPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState & {
        categories?: { id: string; name: string }[];
      };
      const catLookup = new Map<string, string>(Object.entries(LEGACY_CAT_MAP));
      if (Array.isArray(parsed.categories)) {
        for (const c of parsed.categories) {
          if (c?.id && c?.name) catLookup.set(c.id, c.name);
        }
      }
      const migratedProducts = Array.isArray(parsed.products)
        ? parsed.products.map((p) => {
            const legacy = p as Product & { categoryId?: string };
            return {
              ...p,
              productGroup:
                p.productGroup ||
                (legacy.categoryId ? catLookup.get(legacy.categoryId) : undefined) ||
                'Thiết bị công nghệ',
            };
          })
        : INITIAL_PRODUCTS;
      const migratedEmployees = Array.isArray(parsed.employees)
        ? parsed.employees.map((e) => ({
            ...e,
            permissions: (e.permissions || []).filter(
              (perm) => (perm as string) !== 'categories'
            ),
          }))
        : INITIAL_EMPLOYEES;

      return {
        suppliers: parsed.suppliers || INITIAL_SUPPLIERS,
        products: migratedProducts,
        stockInReceipts: parsed.stockInReceipts || INITIAL_STOCK_IN,
        stockOutReceipts: parsed.stockOutReceipts || INITIAL_STOCK_OUT,
        stocktakes: parsed.stocktakes || INITIAL_STOCKTAKES,
        customers: parsed.customers || INITIAL_CUSTOMERS,
        orders: parsed.orders || INITIAL_ORDERS,
        employees: migratedEmployees,
        settings: parsed.settings || INITIAL_SETTINGS,
      };
    }
  } catch {
    // Fallback to seed data
  }
  return {
    suppliers: INITIAL_SUPPLIERS,
    products: INITIAL_PRODUCTS,
    stockInReceipts: INITIAL_STOCK_IN,
    stockOutReceipts: INITIAL_STOCK_OUT,
    stocktakes: INITIAL_STOCKTAKES,
    customers: INITIAL_CUSTOMERS,
    orders: INITIAL_ORDERS,
    employees: INITIAL_EMPLOYEES,
    settings: INITIAL_SETTINGS,
  };
}

interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'primary';
  onConfirm: () => void;
}

interface ErpContextValue extends PersistedState {
  currentUser: Employee | null;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  hasPermission: (key: PermissionKey) => boolean;
  prefillStockIn: PrefillStockInItem[];
  clearPrefillStockIn: () => void;
  navigateToStockInWithItems: (items: PrefillStockInItem[]) => void;

  login: (username: string, password: string, remember: boolean) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  changePassword: (currentPwd: string, newPwd: string) => Promise<{ ok: boolean; error?: string }>;
  updateMyAvatar: (avatarUrl: string) => Promise<void>;

  toasts: ToastItem[];
  addToast: (type: ToastItem['type'], message: string) => void;
  removeToast: (id: string) => void;

  confirmState: ConfirmDialogState;
  askConfirm: (opts: Omit<ConfirmDialogState, 'isOpen'>) => void;
  closeConfirm: () => void;

  // Products
  saveProduct: (product: Omit<Product, 'id'> & { id?: string }) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  // Suppliers
  saveSupplier: (sup: Omit<Supplier, 'id'> & { id?: string }) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;

  // Stock operations (single shared warehouse)
  createStockIn: (receipt: Omit<StockInReceipt, 'id'>) => Promise<void>;
  createStockOut: (receipt: Omit<StockOutReceipt, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  createStocktake: (record: Omit<StocktakeRecord, 'id'>) => Promise<void>;

  // Customers & Orders
  saveCustomer: (cus: Omit<Customer, 'id'> & { id?: string }) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  createOrder: (order: Omit<Order, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<{ ok: boolean; error?: string }>;

  // Employees & Permissions & Settings
  saveEmployee: (emp: Omit<Employee, 'id'> & { id?: string }) => Promise<void>;
  updateEmployeePermissions: (empId: string, permissions: PermissionKey[]) => Promise<void>;
  toggleEmployeeLock: (id: string) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;
  updateSettings: (settings: CompanySettings) => Promise<void>;
  resetDemoData: () => Promise<void>;
}

async function apiRequest<T = Record<string, unknown>>(
  url: string,
  options?: RequestInit
): Promise<{ ok: boolean; status: number; json: T & { ok?: boolean; error?: string } }> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  let json = {} as T & { ok?: boolean; error?: string };
  try {
    json = (await res.json()) as T & { ok?: boolean; error?: string };
  } catch {
    // Empty or non-JSON response
  }
  return {
    ok: res.ok && json?.ok !== false,
    status: res.status,
    json,
  };
}

const ErpContext = createContext<ErpContextValue | null>(null);

export function ErpProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(getInitialPersistedState);
  const [sqlMode, setSqlMode] = useState(false);
  const [bootstrapChecked, setBootstrapChecked] = useState(false);
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [prefillStockIn, setPrefillStockIn] = useState<PrefillStockInItem[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      const remembered = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
      return remembered || null;
    } catch {
      return null;
    }
  });

  const [confirmState, setConfirmState] = useState<ConfirmDialogState>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Xác nhận',
    variant: 'danger',
    onConfirm: () => {},
  });

  const refreshFromServer = async (): Promise<boolean> => {
    try {
      const { ok, json } = await apiRequest<{ data?: PersistedState }>('/api/bootstrap');
      if (ok && json.data) {
        setState(json.data);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { ok, json } = await apiRequest<{ data?: PersistedState }>('/api/bootstrap');
        if (active && ok && json.data) {
          setState(json.data);
          setSqlMode(true);
        }
      } catch {
        // Preview / offline fallback without SQL Server
      } finally {
        if (active) setBootstrapChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!bootstrapChecked || sqlMode) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, sqlMode, bootstrapChecked]);

  const currentUser = state.employees.find((e) => e.id === currentUserId) || null;

  const hasPermission = (key: PermissionKey): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'Quản trị viên') return true;
    return currentUser.permissions.includes(key);
  };

  const addToast = (type: ToastItem['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const askConfirm = (opts: Omit<ConfirmDialogState, 'isOpen'>) => {
    setConfirmState({ ...opts, isOpen: true });
  };

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
  };

  const login = async (username: string, password: string, remember: boolean) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest<{ user?: Employee }>('/api/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      if (!ok || !json.user) {
        return { ok: false, error: json.error || 'Tên đăng nhập hoặc mật khẩu không chính xác.' };
      }
      const matched = json.user;
      await refreshFromServer();
      setCurrentUserId(matched.id);
      if (remember) {
        localStorage.setItem(AUTH_KEY, matched.id);
      } else {
        localStorage.removeItem(AUTH_KEY);
        sessionStorage.setItem(AUTH_KEY, matched.id);
      }
      const landingPage: PageId =
        matched.role === 'Quản trị viên' || matched.permissions.includes('dashboard')
          ? 'dashboard'
          : matched.permissions[0] || 'account';
      setActivePage(landingPage);
      addToast('success', `Chào mừng ${matched.fullName} đã đăng nhập hệ thống.`);
      return { ok: true };
    }

    const cleanUser = username.trim().toLowerCase();
    const matched = state.employees.find(
      (e) => e.username.toLowerCase() === cleanUser && e.password === password
    );
    if (!matched) {
      return { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' };
    }
    if (matched.status === 'locked') {
      return { ok: false, error: 'Tài khoản này đang bị khóa. Vui lòng liên hệ Quản trị viên.' };
    }
    setCurrentUserId(matched.id);
    if (remember) {
      localStorage.setItem(AUTH_KEY, matched.id);
    } else {
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.setItem(AUTH_KEY, matched.id);
    }
    const landingPage: PageId =
      matched.role === 'Quản trị viên' || matched.permissions.includes('dashboard')
        ? 'dashboard'
        : matched.permissions[0] || 'account';
    setActivePage(landingPage);
    addToast('success', `Chào mừng ${matched.fullName} đã đăng nhập hệ thống.`);
    return { ok: true };
  };

  const logout = () => {
    setCurrentUserId(null);
    localStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(AUTH_KEY);
  };

  const changePassword = async (currentPwd: string, newPwd: string) => {
    if (!currentUser) return { ok: false, error: 'Phiên đăng nhập không hợp lệ.' };

    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/account/password', {
        method: 'POST',
        body: JSON.stringify({ userId: currentUser.id, currentPwd, newPwd }),
      });
      if (!ok) {
        return { ok: false, error: json.error || 'Mật khẩu hiện tại không đúng.' };
      }
      addToast('success', 'Đổi mật khẩu tài khoản thành công.');
      return { ok: true };
    }

    if (currentUser.password !== currentPwd) {
      return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
    }
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === currentUser.id ? { ...e, password: newPwd } : e
      ),
    }));
    addToast('success', 'Đổi mật khẩu tài khoản thành công.');
    return { ok: true };
  };

  const updateMyAvatar = async (avatarUrl: string) => {
    if (!currentUser) return;
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/account/avatar', {
        method: 'POST',
        body: JSON.stringify({ userId: currentUser.id, avatarUrl }),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể cập nhật ảnh đại diện.');
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === currentUser.id ? { ...e, avatarUrl } : e
      ),
    }));
    addToast('success', avatarUrl ? 'Đã cập nhật ảnh đại diện.' : 'Đã đặt về ảnh đại diện mặc định.');
  };

  const navigateToStockInWithItems = (items: PrefillStockInItem[]) => {
    setPrefillStockIn(items);
    setActivePage('stock_in');
  };

  const clearPrefillStockIn = () => setPrefillStockIn([]);

  // Products
  const saveProduct = async (product: Omit<Product, 'id'> & { id?: string }) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/products', {
        method: 'POST',
        body: JSON.stringify(product),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể lưu thông tin sản phẩm.');
        return;
      }
      await refreshFromServer();
      addToast('success', product.id ? 'Cập nhật sản phẩm thành công.' : 'Thêm sản phẩm thành công.');
      return;
    }

    if (product.id) {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === product.id ? ({ ...p, ...product } as Product) : p)),
      }));
      addToast('success', 'Cập nhật sản phẩm thành công.');
    } else {
      const newProd: Product = { ...product, id: `prod-${Date.now()}` };
      setState((prev) => ({ ...prev, products: [newProd, ...prev.products] }));
      addToast('success', 'Thêm sản phẩm thành công.');
    }
  };

  const deleteProduct = async (id: string) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest(`/api/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể xóa sản phẩm.');
        return;
      }
      await refreshFromServer();
      addToast('success', 'Đã xóa sản phẩm khỏi kho.');
      return;
    }

    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
    addToast('success', 'Đã xóa sản phẩm khỏi kho.');
  };

  // Suppliers
  const saveSupplier = async (sup: Omit<Supplier, 'id'> & { id?: string }) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/suppliers', {
        method: 'POST',
        body: JSON.stringify(sup),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể lưu thông tin nhà cung cấp.');
        return;
      }
      await refreshFromServer();
      addToast('success', sup.id ? 'Cập nhật nhà cung cấp thành công.' : 'Thêm nhà cung cấp thành công.');
      return;
    }

    if (sup.id) {
      setState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) => (s.id === sup.id ? ({ ...s, ...sup } as Supplier) : s)),
      }));
      addToast('success', 'Cập nhật nhà cung cấp thành công.');
    } else {
      setState((prev) => ({
        ...prev,
        suppliers: [{ ...sup, id: `sup-${Date.now()}` }, ...prev.suppliers],
      }));
      addToast('success', 'Thêm nhà cung cấp thành công.');
    }
  };

  const deleteSupplier = async (id: string) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest(`/api/suppliers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể xóa nhà cung cấp.');
        return;
      }
      await refreshFromServer();
      addToast('success', 'Đã xóa nhà cung cấp.');
      return;
    }

    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.filter((s) => s.id !== id),
    }));
    addToast('success', 'Đã xóa nhà cung cấp.');
  };

  // Stock In
  const createStockIn = async (receipt: Omit<StockInReceipt, 'id'>) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/stock-in', {
        method: 'POST',
        body: JSON.stringify(receipt),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể lưu phiếu nhập kho.');
        return;
      }
      await refreshFromServer();
      addToast('success', `Lưu phiếu nhập ${receipt.code} và cập nhật tồn kho thành công.`);
      return;
    }

    const newReceipt: StockInReceipt = { ...receipt, id: `pn-${Date.now()}` };
    setState((prev) => {
      const updatedProducts = prev.products.map((p) => {
        const line = receipt.items.find((i) => i.productId === p.id);
        if (!line) return p;
        return {
          ...p,
          costPrice: line.unitPrice > 0 ? line.unitPrice : p.costPrice,
          stock: (p.stock || 0) + line.quantity,
        };
      });
      return {
        ...prev,
        products: updatedProducts,
        stockInReceipts: [newReceipt, ...prev.stockInReceipts],
      };
    });
    addToast('success', `Lưu phiếu nhập ${receipt.code} và cập nhật tồn kho thành công.`);
  };

  // Stock Out
  const createStockOut = async (receipt: Omit<StockOutReceipt, 'id'>) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/stock-out', {
        method: 'POST',
        body: JSON.stringify(receipt),
      });
      if (!ok) {
        const msg = json.error || 'Số lượng tồn kho không đủ để xuất hàng.';
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      await refreshFromServer();
      addToast('success', `Lưu phiếu xuất ${receipt.code} thành công.`);
      return { ok: true };
    }

    for (const item of receipt.items) {
      const prod = state.products.find((p) => p.id === item.productId);
      const available = prod ? prod.stock || 0 : 0;
      if (!prod || item.quantity > available) {
        addToast('error', 'Số lượng tồn kho không đủ để xuất hàng.');
        return {
          ok: false,
          error: `Số lượng tồn kho của "${prod?.name || 'sản phẩm'}" (${available}) không đủ để xuất (${item.quantity}).`,
        };
      }
    }

    const newReceipt: StockOutReceipt = { ...receipt, id: `px-${Date.now()}` };
    setState((prev) => {
      const updatedProducts = prev.products.map((p) => {
        const line = receipt.items.find((i) => i.productId === p.id);
        if (!line) return p;
        return {
          ...p,
          stock: Math.max(0, (p.stock || 0) - line.quantity),
        };
      });
      return {
        ...prev,
        products: updatedProducts,
        stockOutReceipts: [newReceipt, ...prev.stockOutReceipts],
      };
    });
    addToast('success', `Lưu phiếu xuất ${receipt.code} thành công.`);
    return { ok: true };
  };

  // Stocktake
  const createStocktake = async (record: Omit<StocktakeRecord, 'id'>) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/stocktakes', {
        method: 'POST',
        body: JSON.stringify(record),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể lưu phiếu kiểm kê.');
        return;
      }
      await refreshFromServer();
      addToast(
        'success',
        record.reconciled
          ? `Đã lập phiếu kiểm kê ${record.code} và cân bằng tồn kho.`
          : `Đã lưu phiếu kiểm kê ${record.code}.`
      );
      return;
    }

    const newRecord: StocktakeRecord = { ...record, id: `kk-${Date.now()}` };
    setState((prev) => {
      let updatedProducts = prev.products;
      if (record.reconciled) {
        updatedProducts = prev.products.map((p) => {
          const line = record.lines.find((l) => l.productId === p.id);
          if (!line) return p;
          return {
            ...p,
            stock: line.actualQty,
          };
        });
      }
      return {
        ...prev,
        products: updatedProducts,
        stocktakes: [newRecord, ...prev.stocktakes],
      };
    });
    addToast(
      'success',
      record.reconciled
        ? `Đã lập phiếu kiểm kê ${record.code} và cân bằng tồn kho.`
        : `Đã lưu phiếu kiểm kê ${record.code}.`
    );
  };

  // Customers
  const saveCustomer = async (cus: Omit<Customer, 'id'> & { id?: string }) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/customers', {
        method: 'POST',
        body: JSON.stringify(cus),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể lưu thông tin khách hàng.');
        return;
      }
      await refreshFromServer();
      addToast('success', cus.id ? 'Cập nhật thông tin khách hàng thành công.' : 'Thêm khách hàng thành công.');
      return;
    }

    if (cus.id) {
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === cus.id ? ({ ...c, ...cus } as Customer) : c)),
      }));
      addToast('success', 'Cập nhật thông tin khách hàng thành công.');
    } else {
      setState((prev) => ({
        ...prev,
        customers: [{ ...cus, id: `cus-${Date.now()}` }, ...prev.customers],
      }));
      addToast('success', 'Thêm khách hàng thành công.');
    }
  };

  const deleteCustomer = async (id: string) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest(`/api/customers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể xóa khách hàng.');
        return;
      }
      await refreshFromServer();
      addToast('success', 'Đã xóa khách hàng.');
      return;
    }

    setState((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
    }));
    addToast('success', 'Đã xóa khách hàng.');
  };

  // Orders & Invoices
  const createOrder = async (order: Omit<Order, 'id'>) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify(order),
      });
      if (!ok) {
        const msg = json.error || 'Không thể tạo đơn hàng.';
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      await refreshFromServer();
      addToast('success', `Tạo đơn hàng ${order.orderCode} thành công.`);
      return { ok: true };
    }

    if (order.status === 'completed') {
      for (const item of order.items) {
        const prod = state.products.find((p) => p.id === item.productId);
        const available = prod ? prod.stock || 0 : 0;
        if (!prod || item.quantity > available) {
          addToast('error', 'Số lượng tồn kho không đủ để xuất hàng.');
          return {
            ok: false,
            error: `Sản phẩm "${prod?.name || ''}" chỉ còn ${available} trong kho, không đủ ${item.quantity}.`,
          };
        }
      }
    }

    const newOrder: Order = { ...order, id: `ord-${Date.now()}` };
    const cus = state.customers.find((c) => c.id === order.customerId);

    setState((prev) => {
      let updatedProducts = prev.products;
      let updatedStockOut = prev.stockOutReceipts;

      if (order.status === 'completed') {
        updatedProducts = prev.products.map((p) => {
          const line = order.items.find((i) => i.productId === p.id);
          if (!line) return p;
          return {
            ...p,
            stock: Math.max(0, (p.stock || 0) - line.quantity),
          };
        });

        const autoIssue: StockOutReceipt = {
          id: `px-${Date.now()}`,
          code: generateNextCode('PX', prev.stockOutReceipts.map((s) => s.code)),
          date: order.date,
          staffId: order.staffId,
          staffName: order.staffName,
          recipient: cus?.name || 'Khách hàng',
          reason: `Xuất bán theo đơn hàng ${order.orderCode}`,
          note: `Hóa đơn ${order.invoiceCode}`,
          items: order.items,
          totalQuantity: order.items.reduce((acc, i) => acc + i.quantity, 0),
          totalAmount: order.subtotal,
          linkedOrderCode: order.orderCode,
        };
        updatedStockOut = [autoIssue, ...prev.stockOutReceipts];
      }

      return {
        ...prev,
        products: updatedProducts,
        stockOutReceipts: updatedStockOut,
        orders: [newOrder, ...prev.orders],
      };
    });

    addToast('success', `Tạo đơn hàng ${order.orderCode} thành công.`);
    return { ok: true };
  };

  const updateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: 'Không tìm thấy đơn hàng.' };

    if (sqlMode) {
      const { ok, json } = await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          nextStatus,
          actorId: currentUser?.id,
          actorName: currentUser?.fullName,
        }),
      });
      if (!ok) {
        const msg = json.error || 'Không thể cập nhật trạng thái đơn hàng.';
        addToast('error', msg);
        return { ok: false, error: msg };
      }
      await refreshFromServer();
      addToast('success', `Đã cập nhật trạng thái đơn ${order.orderCode}.`);
      return { ok: true };
    }

    if (order.status !== 'completed' && nextStatus === 'completed') {
      for (const item of order.items) {
        const prod = state.products.find((p) => p.id === item.productId);
        const available = prod ? prod.stock || 0 : 0;
        if (!prod || item.quantity > available) {
          addToast('error', 'Số lượng tồn kho không đủ để hoàn thành đơn hàng.');
          return {
            ok: false,
            error: `Số lượng tồn kho của "${prod?.name || ''}" không đủ để xuất hàng.`,
          };
        }
      }
    }

    const cus = state.customers.find((c) => c.id === order.customerId);

    setState((prev) => {
      let updatedProducts = prev.products;
      let updatedStockOut = prev.stockOutReceipts;

      if (order.status !== 'completed' && nextStatus === 'completed') {
        updatedProducts = prev.products.map((p) => {
          const line = order.items.find((i) => i.productId === p.id);
          if (!line) return p;
          return {
            ...p,
            stock: Math.max(0, (p.stock || 0) - line.quantity),
          };
        });

        const autoIssue: StockOutReceipt = {
          id: `px-${Date.now()}`,
          code: generateNextCode('PX', prev.stockOutReceipts.map((s) => s.code)),
          date: order.date,
          staffId: currentUser?.id || order.staffId,
          staffName: currentUser?.fullName || order.staffName,
          recipient: cus?.name || 'Khách hàng',
          reason: `Xuất bán theo đơn hàng ${order.orderCode}`,
          note: `Hóa đơn ${order.invoiceCode}`,
          items: order.items,
          totalQuantity: order.items.reduce((acc, i) => acc + i.quantity, 0),
          totalAmount: order.subtotal,
          linkedOrderCode: order.orderCode,
        };
        updatedStockOut = [autoIssue, ...prev.stockOutReceipts];
      }

      return {
        ...prev,
        products: updatedProducts,
        stockOutReceipts: updatedStockOut,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)),
      };
    });

    addToast('success', `Đã cập nhật trạng thái đơn ${order.orderCode}.`);
    return { ok: true };
  };

  // Employees & Permissions & Settings
  const saveEmployee = async (emp: Omit<Employee, 'id'> & { id?: string }) => {
    if (emp.id) {
      const existingEmp = state.employees.find((e) => e.id === emp.id);
      if (
        existingEmp &&
        currentUser?.id === emp.id &&
        existingEmp.role === 'Quản trị viên' &&
        emp.role !== 'Quản trị viên'
      ) {
        addToast('warning', 'Quản trị viên không thể tự đổi vai trò của mình sang vai trò khác.');
        return;
      }
    }

    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/employees', {
        method: 'POST',
        body: JSON.stringify({ emp, actorId: currentUser?.id }),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể lưu thông tin nhân viên.');
        return;
      }
      await refreshFromServer();
      addToast(
        'success',
        emp.id
          ? 'Cập nhật thông tin nhân viên thành công.'
          : `Đã tạo tài khoản "${emp.username}" cho nhân viên ${emp.fullName}.`
      );
      return;
    }

    if (emp.id) {
      const existingEmp = state.employees.find((e) => e.id === emp.id);
      const enforcedEmp =
        existingEmp && currentUser?.id === emp.id && existingEmp.role === 'Quản trị viên'
          ? { ...emp, role: 'Quản trị viên' as const, permissions: ALL_PERMISSION_KEYS }
          : emp;
      const nextPassword = enforcedEmp.password ? enforcedEmp.password : existingEmp?.password || '123';

      setState((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id === enforcedEmp.id ? ({ ...e, ...enforcedEmp, password: nextPassword } as Employee) : e
        ),
      }));
      addToast('success', 'Cập nhật thông tin nhân viên thành công.');
    } else {
      setState((prev) => ({
        ...prev,
        employees: [{ ...emp, password: emp.password || '123', id: `emp-${Date.now()}` }, ...prev.employees],
      }));
      addToast('success', `Đã tạo tài khoản "${emp.username}" cho nhân viên ${emp.fullName}.`);
    }
  };

  const updateEmployeePermissions = async (empId: string, permissions: PermissionKey[]) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest(`/api/employees/${encodeURIComponent(empId)}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions }),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể cập nhật phân quyền.');
        return;
      }
      await refreshFromServer();
      addToast('success', 'Đã cập nhật phân quyền chức năng cho nhân viên.');
      return;
    }

    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === empId ? { ...e, permissions } : e)),
    }));
    addToast('success', 'Đã cập nhật phân quyền chức năng cho nhân viên.');
  };

  const toggleEmployeeLock = async (id: string) => {
    if (currentUser?.id === id) {
      addToast('warning', 'Không thể tự khóa tài khoản đang đăng nhập.');
      return;
    }

    if (sqlMode) {
      const { ok, json } = await apiRequest(`/api/employees/${encodeURIComponent(id)}/lock`, {
        method: 'PATCH',
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể cập nhật trạng thái tài khoản.');
        return;
      }
      await refreshFromServer();
      addToast('success', 'Đã cập nhật trạng thái tài khoản nhân viên.');
      return;
    }

    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((e) =>
        e.id === id ? { ...e, status: e.status === 'active' ? 'locked' : 'active' } : e
      ),
    }));
    addToast('success', 'Đã cập nhật trạng thái tài khoản nhân viên.');
  };

  const deleteEmployee = async (id: string) => {
    if (currentUser?.id === id) {
      addToast('warning', 'Không thể xóa tài khoản đang đăng nhập.');
      return;
    }

    if (sqlMode) {
      const { ok, json } = await apiRequest(`/api/employees/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể xóa tài khoản nhân viên.');
        return;
      }
      await refreshFromServer();
      addToast('success', 'Đã xóa tài khoản nhân viên.');
      return;
    }

    setState((prev) => ({
      ...prev,
      employees: prev.employees.filter((e) => e.id !== id),
    }));
    addToast('success', 'Đã xóa tài khoản nhân viên.');
  };

  const updateSettings = async (settings: CompanySettings) => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể lưu cấu hình hệ thống.');
        return;
      }
      await refreshFromServer();
      addToast('success', 'Đã lưu cấu hình hệ thống.');
      return;
    }

    setState((prev) => ({ ...prev, settings }));
    addToast('success', 'Đã lưu cấu hình hệ thống.');
  };

  const resetDemoData = async () => {
    if (sqlMode) {
      const { ok, json } = await apiRequest('/api/reset-demo', {
        method: 'POST',
      });
      if (!ok) {
        addToast('error', json.error || 'Không thể khôi phục dữ liệu mẫu.');
        return;
      }
      await refreshFromServer();
      addToast('info', 'Đã khôi phục toàn bộ dữ liệu mẫu mặc định.');
      return;
    }

    const fresh: PersistedState = {
      suppliers: INITIAL_SUPPLIERS,
      products: INITIAL_PRODUCTS,
      stockInReceipts: INITIAL_STOCK_IN,
      stockOutReceipts: INITIAL_STOCK_OUT,
      stocktakes: INITIAL_STOCKTAKES,
      customers: INITIAL_CUSTOMERS,
      orders: INITIAL_ORDERS,
      employees: INITIAL_EMPLOYEES,
      settings: INITIAL_SETTINGS,
    };
    setState(fresh);
    addToast('info', 'Đã khôi phục toàn bộ dữ liệu mẫu mặc định.');
  };

  if (!bootstrapChecked && currentUserId) {
    return null;
  }

  return (
    <ErpContext.Provider
      value={{
        ...state,
        currentUser,
        activePage,
        setActivePage,
        hasPermission,
        prefillStockIn,
        clearPrefillStockIn,
        navigateToStockInWithItems,
        login,
        logout,
        changePassword,
        updateMyAvatar,
        toasts,
        addToast,
        removeToast,
        confirmState,
        askConfirm,
        closeConfirm,
        saveProduct,
        deleteProduct,
        saveSupplier,
        deleteSupplier,
        createStockIn,
        createStockOut,
        createStocktake,
        saveCustomer,
        deleteCustomer,
        createOrder,
        updateOrderStatus,
        saveEmployee,
        updateEmployeePermissions,
        toggleEmployeeLock,
        deleteEmployee,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
}

export function useErp(): ErpContextValue {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
