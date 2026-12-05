import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  History,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { IMG_COMPANY_LOGO } from '../data/seedData';
import { Customer, CustomerType, Order, OrderStatus } from '../types/erp';
import { exportRowsToExcel } from '../utils/excel';
import {
  formatDateVN,
  formatNumber,
  formatVND,
  generateNextCode,
  getOrderStatusLabel,
  getTodayISO,
} from '../utils/format';
import { EmptyState, Pagination, StatusTag } from '../components/common/UiPrimitives';

interface OrderLineDraft {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export function OrdersPage() {
  const {
    orders,
    customers,
    products,
    currentUser,
    settings,
    createOrder,
    updateOrderStatus,
  } = useErp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [createOpen, setCreateOpen] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Create order form
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<'Tiền mặt' | 'Chuyển khoản' | 'Công nợ 30 ngày'>('Chuyển khoản');
  const [vatRate, setVatRate] = useState(String(settings.vatDefault));
  const [discount, setDiscount] = useState('0');
  const [status, setStatus] = useState<OrderStatus>('completed');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<OrderLineDraft[]>([
    { productId: products[0]?.id || '', quantity: 1, unitPrice: products[0]?.sellPrice || 0 },
  ]);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const cus = customers.find((c) => c.id === o.customerId);
      const matchQ =
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        o.invoiceCode.toLowerCase().includes(q) ||
        (cus?.name.toLowerCase().includes(q) ?? false);
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [orders, customers, search, statusFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const discNum = Math.max(0, Number(discount) || 0);
  const vatNum = Math.round(Math.max(0, subtotal - discNum) * ((Number(vatRate) || 0) / 100));
  const grandTotal = Math.max(0, subtotal - discNum + vatNum);

  const handleOpenCreate = () => {
    setCustomerId(customers[0]?.id || '');
    setDate(getTodayISO());
    setItems([{ productId: products[0]?.id || '', quantity: 1, unitPrice: products[0]?.sellPrice || 0 }]);
    setDiscount('0');
    setVatRate(String(settings.vatDefault));
    setStatus('completed');
    setNote('');
    setFormError('');
    setCreateOpen(true);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!customerId || items.some((i) => !i.productId || i.quantity <= 0)) {
      setFormError('Vui lòng chọn khách hàng và số lượng hợp lệ.');
      return;
    }

    const orderCode = generateNextCode('DH', orders.map((o) => o.orderCode));
    const invoiceCode = generateNextCode('HD', orders.map((o) => o.invoiceCode));
    const res = await createOrder({
      orderCode,
      invoiceCode,
      date,
      customerId,
      staffId: currentUser?.id || 'emp-1',
      staffName: currentUser?.fullName || 'Quản trị viên',
      paymentMethod,
      vatRate: Number(vatRate) || 0,
      discount: discNum,
      status,
      note: note.trim(),
      items,
      subtotal,
      vatAmount: vatNum,
      totalAmount: grandTotal,
    });
    if (!res.ok) {
      setFormError(res.error || 'Không thể tạo đơn hàng.');
      return;
    }
    setCreateOpen(false);
  };

  const handleExportExcel = () => {
    const rows = filtered.map((o) => {
      const cus = customers.find((c) => c.id === o.customerId);
      return {
        orderCode: o.orderCode,
        invoiceCode: o.invoiceCode,
        date: formatDateVN(o.date),
        customer: cus?.name || '-',
        staff: o.staffName,
        payment: o.paymentMethod,
        total: o.totalAmount,
        status: getOrderStatusLabel(o.status),
      };
    });
    exportRowsToExcel(
      rows,
      [
        { header: 'Mã đơn hàng', key: 'orderCode', width: 20 },
        { header: 'Số hóa đơn', key: 'invoiceCode', width: 20 },
        { header: 'Ngày lập', key: 'date', width: 14 },
        { header: 'Khách hàng', key: 'customer', width: 32 },
        { header: 'Nhân viên', key: 'staff', width: 22 },
        { header: 'Thanh toán', key: 'payment', width: 18 },
        { header: 'Tổng tiền (VNĐ)', key: 'total', width: 18 },
        { header: 'Trạng thái', key: 'status', width: 16 },
      ],
      'DonHang_HoaDon',
      `DonHang_KhanhLinh_${getTodayISO()}.xlsx`
    );
  };

  const renderOrderStatusTone = (s: OrderStatus) => {
    if (s === 'completed') return 'success';
    if (s === 'confirmed') return 'info';
    if (s === 'pending') return 'warning';
    return 'danger';
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã đơn hàng, số hóa đơn, khách hàng..."
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | OrderStatus);
              setPage(1);
            }}
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ xử lý</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="completed">Hoàn thành</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#16A34A] hover:bg-green-700 text-white text-[13px] font-medium whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Xuất Excel</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo đơn hàng / Hóa đơn</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="Chưa có đơn hàng nào"
            description="Tạo đơn hàng mới để xuất hóa đơn bán thiết bị và tự động đồng bộ trừ kho."
            actionLabel="Tạo đơn hàng"
            onAction={handleOpenCreate}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                    <th className="py-3 px-4">Mã đơn / Hóa đơn</th>
                    <th className="py-3 px-4">Ngày lập</th>
                    <th className="py-3 px-4">Khách hàng</th>
                    <th className="py-3 px-4">Thanh toán</th>
                    <th className="py-3 px-4 text-right">Tổng thanh toán</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                  {paginated.map((o) => {
                    const cus = customers.find((c) => c.id === o.customerId);
                    return (
                      <tr key={o.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="font-mono text-[12px] font-semibold text-[#2563EB]">{o.orderCode}</div>
                          <div className="font-mono text-[11px] text-[#64748B]">{o.invoiceCode}</div>
                        </td>
                        <td className="py-2.5 px-4 tabular-nums">{formatDateVN(o.date)}</td>
                        <td className="py-2.5 px-4 font-medium text-[#1F2937] max-w-[220px] truncate">
                          {cus?.name || '-'}
                        </td>
                        <td className="py-2.5 px-4 text-[#475569]">{o.paymentMethod}</td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-[#1F2937]">
                          {formatVND(o.totalAmount)}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusTag tone={renderOrderStatusTone(o.status)} label={getOrderStatusLabel(o.status)} />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {o.status !== 'completed' && o.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(o.id, 'completed')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F0FDF4] text-[#16A34A] border border-[#BBF7D0] text-[12px] font-medium hover:bg-green-100"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Hoàn thành</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(o)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Hóa đơn</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination currentPage={page} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Create Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-3xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[17px] font-semibold">Tạo đơn hàng & xuất hóa đơn bán hàng</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitOrder} className="p-5 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Khách hàng *</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.code}] {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Ngày lập đơn</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Hình thức thanh toán</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
                  >
                    <option value="Chuyển khoản">Chuyển khoản</option>
                    <option value="Tiền mặt">Tiền mặt</option>
                    <option value="Công nợ 30 ngày">Công nợ 30 ngày</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Trạng thái đơn</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
                  >
                    <option value="completed">Hoàn thành (Trừ kho ngay)</option>
                    <option value="confirmed">Đã xác nhận</option>
                    <option value="pending">Chờ xử lý</option>
                  </select>
                </div>
              </div>

              <div className="border border-[#E2E8F0] rounded-md overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
                  <span className="text-[13px] font-semibold">Chi tiết sản phẩm</span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => [
                        ...prev,
                        { productId: products[0]?.id || '', quantity: 1, unitPrice: products[0]?.sellPrice || 0 },
                      ])
                    }
                    className="text-[12px] font-medium text-[#2563EB] hover:underline"
                  >
                    + Thêm sản phẩm
                  </button>
                </div>
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[#F8FAFC] text-[12px] text-[#475569] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="py-2 px-3">Sản phẩm</th>
                      <th className="py-2 px-3 text-right">Tồn kho</th>
                      <th className="py-2 px-3 text-right w-24">SL</th>
                      <th className="py-2 px-3 text-right w-32">Đơn giá</th>
                      <th className="py-2 px-3 text-right">Thành tiền</th>
                      <th className="py-2 px-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {items.map((it, idx) => {
                      const prod = products.find((p) => p.id === it.productId);
                      const avail = prod ? prod.stock || 0 : 0;
                      return (
                        <tr key={idx}>
                          <td className="py-2 px-3">
                            <select
                              value={it.productId}
                              onChange={(e) => {
                                const nextProd = products.find((p) => p.id === e.target.value);
                                setItems((prev) =>
                                  prev.map((row, i) =>
                                    i === idx
                                      ? { ...row, productId: e.target.value, unitPrice: nextProd?.sellPrice || 0 }
                                      : row
                                  )
                                );
                              }}
                              className="w-full px-2 py-1.5 rounded border border-[#E2E8F0] bg-white"
                            >
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  [{p.sku}] {p.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-3 text-right font-mono">{avail}</td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={1}
                              value={it.quantity}
                              onChange={(e) =>
                                setItems((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, quantity: Math.max(1, parseInt(e.target.value || '1', 10)) } : row
                                  )
                                )
                              }
                              className="w-full px-2 py-1 text-right font-mono rounded border border-[#E2E8F0]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={0}
                              value={it.unitPrice}
                              onChange={(e) =>
                                setItems((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, unitPrice: Math.max(0, Number(e.target.value || 0)) } : row
                                  )
                                )
                              }
                              className="w-full px-2 py-1 text-right font-mono rounded border border-[#E2E8F0]"
                            />
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold">
                            {formatVND(it.quantity * it.unitPrice)}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              disabled={items.length <= 1}
                              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-[#DC2626] disabled:opacity-30"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Chiết khấu (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Thuế VAT (%)</label>
                  <select
                    value={vatRate}
                    onChange={(e) => setVatRate(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
                  >
                    <option value="0">0% (Không VAT)</option>
                    <option value="8">8%</option>
                    <option value="10">10%</option>
                  </select>
                </div>
                <div className="p-3 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-right">
                  <div className="text-[12px] text-[#1D4ED8]">Tổng thanh toán (gồm VAT)</div>
                  <div className="text-[18px] font-bold font-mono text-[#1E3A5F] tabular-nums">
                    {formatVND(grandTotal)}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#E2E8F0] text-[#475569] text-[14px]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-md bg-[#2563EB] text-white text-[14px] font-medium"
                >
                  Lưu đơn hàng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between no-print">
              <h3 className="text-[16px] font-semibold">Hóa đơn bán hàng — {invoiceOrder.invoiceCode}</h3>
              <button type="button" onClick={() => setInvoiceOrder(null)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 text-[13px]">
              <div className="flex justify-between items-start gap-4 border-b border-[#E2E8F0] pb-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-14 rounded-md border border-[#E2E8F0] bg-white p-1 flex items-center justify-center shrink-0">
                    <img
                      src={IMG_COMPANY_LOGO}
                      alt="Logo Công ty Khánh Linh"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <div className="text-[15px] font-bold text-[#1E3A5F] leading-snug">{settings.companyName}</div>
                    <div className="text-[12px] text-[#64748B] mt-0.5">MST: {settings.taxCode} · ĐT: {settings.phone}</div>
                    <div className="text-[12px] text-[#64748B]">{settings.address}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[16px] font-bold text-[#2563EB]">HÓA ĐƠN BÁN HÀNG</div>
                  <div className="font-mono text-[12px]">Số: {invoiceOrder.invoiceCode}</div>
                  <div className="text-[12px] text-[#64748B]">Ngày: {formatDateVN(invoiceOrder.date)}</div>
                </div>
              </div>

              {(() => {
                const cus = customers.find((c) => c.id === invoiceOrder.customerId);
                return (
                  <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div>
                      <span className="text-[#64748B]">Khách hàng: </span>
                      <strong className="text-[#1F2937]">{cus?.name}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B]">Điện thoại: </span>
                      <span className="font-mono">{cus?.phone}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[#64748B]">Địa chỉ: </span>
                      <span>{cus?.address}</span>
                    </div>
                  </div>
                );
              })()}

              <table className="w-full text-left border border-[#E2E8F0]">
                <thead className="bg-[#F8FAFC] text-[12px]">
                  <tr>
                    <th className="py-2 px-3">STT</th>
                    <th className="py-2 px-3">Tên thiết bị (SKU)</th>
                    <th className="py-2 px-3 text-right">SL</th>
                    <th className="py-2 px-3 text-right">Đơn giá</th>
                    <th className="py-2 px-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {invoiceOrder.items.map((it, idx) => {
                    const p = products.find((pr) => pr.id === it.productId);
                    return (
                      <tr key={idx}>
                        <td className="py-2 px-3 tabular-nums">{idx + 1}</td>
                        <td className="py-2 px-3">
                          <div className="font-medium">{p?.name || it.productId}</div>
                          <div className="font-mono text-[11px] text-[#64748B]">{p?.sku}</div>
                        </td>
                        <td className="py-2 px-3 text-right font-mono">{it.quantity}</td>
                        <td className="py-2 px-3 text-right font-mono">{formatVND(it.unitPrice)}</td>
                        <td className="py-2 px-3 text-right font-mono font-semibold">
                          {formatVND(it.quantity * it.unitPrice)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-72 space-y-1.5 text-[13px]">
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Tạm tính:</span>
                    <span className="font-mono">{formatVND(invoiceOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Chiết khấu:</span>
                    <span className="font-mono">-{formatVND(invoiceOrder.discount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Thuế VAT ({invoiceOrder.vatRate}%):</span>
                    <span className="font-mono">{formatVND(invoiceOrder.vatAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-[15px] font-bold text-[#1E3A5F]">
                    <span>Tổng thanh toán:</span>
                    <span className="font-mono">{formatVND(invoiceOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#E2E8F0] bg-white text-[13px] font-medium"
              >
                <Printer className="w-4 h-4" />
                <span>In hóa đơn</span>
              </button>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="px-4 py-2 rounded-md bg-[#2563EB] text-white text-[13px] font-medium"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CustomersPage() {
  const { customers, orders, products, saveCustomer, deleteCustomer, askConfirm } = useErp();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | CustomerType>('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [historyCus, setHistoryCus] = useState<Customer | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<CustomerType>('Khách lẻ');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [taxCode, setTaxCode] = useState('');
  const [err, setErr] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchQ =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q);
      const matchType = typeFilter === 'all' || c.type === typeFilter;
      return matchQ && matchType;
    });
  }, [customers, search, typeFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openModal = (cus?: Customer) => {
    setEditing(cus || null);
    setCode(cus?.code || `KH-${String(customers.length + 1).padStart(3, '0')}`);
    setName(cus?.name || '');
    setType(cus?.type || 'Khách lẻ');
    setPhone(cus?.phone || '');
    setEmail(cus?.email || '');
    setAddress(cus?.address || '');
    setTaxCode(cus?.taxCode || '');
    setErr('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !phone.trim()) {
      setErr('Vui lòng nhập đầy đủ mã khách hàng, tên và số điện thoại.');
      return;
    }
    saveCustomer({
      id: editing?.id,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      type,
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      taxCode: taxCode.trim(),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã KH, tên khách hàng, SĐT..."
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | CustomerType);
              setPage(1);
            }}
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
          >
            <option value="all">Tất cả nhóm khách</option>
            <option value="Khách lẻ">Khách lẻ</option>
            <option value="Đại lý">Đại lý</option>
            <option value="Dự án công trình">Dự án công trình</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm khách hàng</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <th className="py-3 px-4">Mã KH</th>
                <th className="py-3 px-4">Tên khách hàng / Đối tác</th>
                <th className="py-3 px-4">Phân loại</th>
                <th className="py-3 px-4">Số điện thoại</th>
                <th className="py-3 px-4 text-right">Số đơn hàng</th>
                <th className="py-3 px-4 text-right">Tổng chi tiêu</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {paginated.map((c) => {
                const cusOrders = orders.filter((o) => o.customerId === c.id && o.status !== 'cancelled');
                const spent = cusOrders.reduce((sum, o) => sum + o.totalAmount, 0);
                return (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#2563EB]">
                      {c.code}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#1F2937]">{c.name}</div>
                      <div className="text-[12px] text-[#64748B] truncate max-w-xs">{c.address}</div>
                    </td>
                    <td className="py-2.5 px-4 text-[#475569]">{c.type}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">{c.phone}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatNumber(cusOrders.length)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#16A34A]">
                      {formatVND(spent)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setHistoryCus(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100"
                        >
                          <History className="w-3.5 h-3.5" />
                          <span>Lịch sử mua</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal(c)}
                          className="p-1.5 rounded bg-[#FFFBEB] text-[#D97706] hover:bg-amber-100"
                          title="Chỉnh sửa"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: 'Xóa khách hàng',
                              message: `Bạn có chắc chắn muốn xóa khách hàng "${c.name}" không?`,
                              confirmLabel: 'Xóa',
                              variant: 'danger',
                              onConfirm: () => deleteCustomer(c.id),
                            })
                          }
                          className="p-1.5 rounded bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} />
      </div>

      {/* Add/Edit Customer */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg bg-white rounded-lg border border-[#E2E8F0] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[17px] font-semibold">
                {editing ? 'Cập nhật khách hàng' : 'Thêm khách hàng mới'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {err && <div className="text-[13px] text-[#DC2626] bg-[#FEF2F2] p-2.5 rounded">{err}</div>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Mã KH *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Phân loại</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as CustomerType)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
                  >
                    <option value="Khách lẻ">Khách lẻ</option>
                    <option value="Đại lý">Đại lý</option>
                    <option value="Dự án công trình">Dự án công trình</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Tên khách hàng *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Số điện thoại *</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Mã số thuế (nếu có)</label>
                  <input
                    type="text"
                    value={taxCode}
                    onChange={(e) => setTaxCode(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Địa chỉ</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#E2E8F0] text-[#475569] text-[14px]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#2563EB] text-white text-[14px] font-medium"
                >
                  Lưu khách hàng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Purchase History Modal */}
      {historyCus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-semibold">Lịch sử mua hàng — {historyCus.name}</h3>
                <div className="text-[12px] text-[#64748B]">
                  {historyCus.code} · {historyCus.type} · {historyCus.phone}
                </div>
              </div>
              <button type="button" onClick={() => setHistoryCus(null)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {(() => {
                const cusOrders = orders.filter((o) => o.customerId === historyCus.id);
                if (cusOrders.length === 0) {
                  return (
                    <div className="py-8 text-center text-[13px] text-[#64748B]">
                      Khách hàng này chưa phát sinh đơn hàng nào.
                    </div>
                  );
                }
                return cusOrders.map((o) => (
                  <div key={o.id} className="border border-[#E2E8F0] rounded-md p-3.5 space-y-2 text-[13px]">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-mono font-semibold text-[#2563EB]">{o.orderCode}</span>
                        <span className="text-[#64748B] ml-2">({formatDateVN(o.date)})</span>
                      </div>
                      <div className="font-mono font-bold text-[#1F2937]">{formatVND(o.totalAmount)}</div>
                    </div>
                    <div className="text-[12px] text-[#475569] space-y-1">
                      {o.items.map((it, idx) => {
                        const prod = products.find((p) => p.id === it.productId);
                        return (
                          <div key={idx} className="flex justify-between">
                            <span>
                              • {prod?.name || it.productId} × {it.quantity}
                            </span>
                            <span className="font-mono">{formatVND(it.quantity * it.unitPrice)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}