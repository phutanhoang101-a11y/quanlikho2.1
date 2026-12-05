import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ClipboardCheck,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { StockInReceipt, StockOutReceipt, StocktakeRecord } from '../types/erp';
import {
  formatDateVN,
  formatNumber,
  formatVND,
  generateNextCode,
  getTodayISO,
} from '../utils/format';
import { EmptyState, Pagination, StatusTag } from '../components/common/UiPrimitives';

interface LineItemDraft {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export function StockInPage() {
  const {
    products,
    suppliers,
    stockInReceipts,
    currentUser,
    prefillStockIn,
    clearPrefillStockIn,
    createStockIn,
    setActivePage,
    hasPermission,
  } = useErp();

  const [code, setCode] = useState(() => generateNextCode('PN', stockInReceipts.map((r) => r.code)));
  const [date, setDate] = useState(getTodayISO());
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<LineItemDraft[]>([
    {
      productId: products[0]?.id || '',
      quantity: 10,
      unitPrice: products[0]?.costPrice || 0,
    },
  ]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (prefillStockIn.length > 0) {
      setItems(
        prefillStockIn.map((item) => {
          const prod = products.find((p) => p.id === item.productId);
          return {
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: prod?.costPrice || 0,
          };
        })
      );
      setNote('Nhập bổ sung hàng sắp hết / hết hàng theo cảnh báo tồn kho');
      clearPrefillStockIn();
    }
  }, [prefillStockIn, products, clearPrefillStockIn]);

  const totalQty = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
  const totalAmount = items.reduce(
    (sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
    0
  );

  const addRow = () => {
    const firstProd = products[0];
    setItems((prev) => [
      ...prev,
      { productId: firstProd?.id || '', quantity: 1, unitPrice: firstProd?.costPrice || 0 },
    ]);
  };

  const updateRow = (idx: number, patch: Partial<LineItemDraft>) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (patch.productId) {
          const prod = products.find((p) => p.id === patch.productId);
          return { ...row, productId: patch.productId, unitPrice: prod?.costPrice || 0 };
        }
        return { ...row, ...patch };
      })
    );
  };

  const removeRow = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReset = () => {
    setCode(generateNextCode('PN', stockInReceipts.map((r) => r.code)));
    setDate(getTodayISO());
    setNote('');
    setItems([
      { productId: products[0]?.id || '', quantity: 10, unitPrice: products[0]?.costPrice || 0 },
    ]);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!code.trim() || !date || !supplierId) {
      setError('Vui lòng điền đầy đủ thông tin chung của phiếu nhập.');
      return;
    }
    if (items.some((i) => !i.productId || i.quantity <= 0)) {
      setError('Vui lòng chọn sản phẩm và nhập số lượng lớn hơn 0 cho từng dòng.');
      return;
    }

    createStockIn({
      code: code.trim().toUpperCase(),
      date,
      supplierId,
      staffId: currentUser?.id || 'emp-1',
      staffName: currentUser?.fullName || 'Quản trị viên',
      note: note.trim(),
      items,
      totalQuantity: totalQty,
      totalAmount,
    });
    setCode(generateNextCode('PN', [code, ...stockInReceipts.map((r) => r.code)]));
    setNote('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-[17px] font-semibold text-[#1F2937]">Thông tin phiếu nhập kho</h2>
            <p className="text-[12px] text-[#64748B]">
              Số lượng sản phẩm sẽ được cộng trực tiếp vào tồn kho chung sau khi lưu phiếu.
            </p>
          </div>
          {hasPermission('stock_history') && (
            <button
              type="button"
              onClick={() => setActivePage('stock_history')}
              className="text-[13px] font-medium text-[#2563EB] hover:underline"
            >
              Xem lịch sử nhập kho
            </button>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
              Mã phiếu nhập <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] bg-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
              Ngày nhập <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Người thực hiện</label>
            <input
              type="text"
              readOnly
              value={currentUser?.fullName || ''}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
              Nhà cung cấp <span className="text-[#DC2626]">*</span>
            </label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Ghi chú</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú lô hàng, số hóa đơn NCC..."
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
        </div>
      </div>

      {/* Product Line Table */}
      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="text-[16px] font-semibold text-[#1F2937]">Chi tiết sản phẩm nhập kho</h3>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EFF6FF] text-[#2563EB] text-[13px] font-medium hover:bg-blue-100"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm dòng hàng</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <th className="py-2.5 px-4">Sản phẩm (SKU)</th>
                <th className="py-2.5 px-4">Mã SP</th>
                <th className="py-2.5 px-4">ĐVT</th>
                <th className="py-2.5 px-4 text-right w-32">Số lượng nhập</th>
                <th className="py-2.5 px-4 text-right w-40">Đơn giá nhập</th>
                <th className="py-2.5 px-4 text-right">Thành tiền</th>
                <th className="py-2.5 px-4 text-center w-16">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {items.map((row, idx) => {
                const prod = products.find((p) => p.id === row.productId);
                const lineTotal = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
                return (
                  <tr key={idx}>
                    <td className="py-2.5 px-4 min-w-[260px]">
                      <select
                        value={row.productId}
                        onChange={(e) => updateRow(idx, { productId: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-[13px] rounded border border-[#E2E8F0] bg-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.sku}] {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[12px] text-[#64748B]">
                      {prod?.code || '-'}
                    </td>
                    <td className="py-2.5 px-4 text-[#475569]">{prod?.unit || '-'}</td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(e) =>
                          updateRow(idx, { quantity: Math.max(1, parseInt(e.target.value || '1', 10)) })
                        }
                        className="w-full px-2.5 py-1.5 text-right font-mono text-[13px] rounded border border-[#E2E8F0]"
                      />
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={0}
                        value={row.unitPrice}
                        onChange={(e) =>
                          updateRow(idx, { unitPrice: Math.max(0, Number(e.target.value || 0)) })
                        }
                        className="w-full px-2.5 py-1.5 text-right font-mono text-[13px] rounded border border-[#E2E8F0]"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatVND(lineTotal)}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() => removeRow(idx)}
                        className="p-1.5 rounded text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-30"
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

        <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-[14px]">
            <div>
              <span className="text-[#64748B]">Tổng số lượng nhập: </span>
              <span className="font-mono font-bold text-[#1F2937] tabular-nums">
                {formatNumber(totalQty)}
              </span>
            </div>
            <div>
              <span className="text-[#64748B]">Tổng thành tiền: </span>
              <span className="font-mono font-bold text-[#2563EB] text-[16px] tabular-nums">
                {formatVND(totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-md border border-[#E2E8F0] bg-white text-[#475569] text-[14px] font-medium hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium"
            >
              Lưu phiếu nhập
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export function StockOutPage() {
  const {
    products,
    stockOutReceipts,
    currentUser,
    createStockOut,
    setActivePage,
    hasPermission,
  } = useErp();

  const [code, setCode] = useState(() => generateNextCode('PX', stockOutReceipts.map((r) => r.code)));
  const [date, setDate] = useState(getTodayISO());
  const [recipient, setRecipient] = useState('');
  const [reason, setReason] = useState('Xuất thiết bị thi công công trình');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<LineItemDraft[]>([
    {
      productId: products[0]?.id || '',
      quantity: 1,
      unitPrice: products[0]?.sellPrice || 0,
    },
  ]);
  const [error, setError] = useState('');

  const totalQty = items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);

  const addRow = () => {
    const firstProd = products[0];
    setItems((prev) => [
      ...prev,
      { productId: firstProd?.id || '', quantity: 1, unitPrice: firstProd?.sellPrice || 0 },
    ]);
  };

  const updateRow = (idx: number, patch: Partial<LineItemDraft>) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (patch.productId) {
          const prod = products.find((p) => p.id === patch.productId);
          return { ...row, productId: patch.productId, unitPrice: prod?.sellPrice || 0 };
        }
        return { ...row, ...patch };
      })
    );
  };

  const removeRow = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!code.trim() || !date || !recipient.trim()) {
      setError('Vui lòng nhập đầy đủ mã phiếu và đơn vị / công trình nhận hàng.');
      return;
    }
    if (items.some((i) => !i.productId || i.quantity <= 0)) {
      setError('Số lượng xuất phải lớn hơn 0.');
      return;
    }

    const totalAmount = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
    const res = await createStockOut({
      code: code.trim().toUpperCase(),
      date,
      staffId: currentUser?.id || 'emp-1',
      staffName: currentUser?.fullName || 'Quản trị viên',
      recipient: recipient.trim(),
      reason: reason.trim(),
      note: note.trim(),
      items,
      totalQuantity: totalQty,
      totalAmount,
    });

    if (!res.ok) {
      setError(res.error || 'Số lượng tồn kho không đủ để xuất hàng.');
      return;
    }
    setCode(generateNextCode('PX', [code, ...stockOutReceipts.map((r) => r.code)]));
    setRecipient('');
    setNote('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-[17px] font-semibold text-[#1F2937]">Thông tin phiếu xuất kho</h2>
            <p className="text-[12px] text-[#64748B]">
              Hệ thống tự động kiểm tra tồn kho khả dụng trước khi trừ số lượng.
            </p>
          </div>
          {hasPermission('stock_history') && (
            <button
              type="button"
              onClick={() => setActivePage('stock_history')}
              className="text-[13px] font-medium text-[#2563EB] hover:underline"
            >
              Xem lịch sử xuất kho
            </button>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
              Mã phiếu xuất <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] bg-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
              Ngày xuất <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Người thực hiện</label>
            <input
              type="text"
              readOnly
              value={currentUser?.fullName || ''}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
              Đơn vị / Công trình nhận hàng <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Ví dụ: Công trình Chung cư EcoHome 3"
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Lý do xuất</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Ghi chú</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="text-[16px] font-semibold text-[#1F2937]">Danh sách thiết bị xuất kho</h3>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EFF6FF] text-[#2563EB] text-[13px] font-medium hover:bg-blue-100"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm dòng hàng</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <th className="py-2.5 px-4">Sản phẩm (SKU)</th>
                <th className="py-2.5 px-4">Mã SP</th>
                <th className="py-2.5 px-4">ĐVT</th>
                <th className="py-2.5 px-4 text-right">Tồn kho hiện tại</th>
                <th className="py-2.5 px-4 text-right w-36">Số lượng xuất</th>
                <th className="py-2.5 px-4 text-center w-16">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {items.map((row, idx) => {
                const prod = products.find((p) => p.id === row.productId);
                const available = prod ? prod.stock || 0 : 0;
                const insufficient = row.quantity > available;
                return (
                  <tr key={idx}>
                    <td className="py-2.5 px-4 min-w-[260px]">
                      <select
                        value={row.productId}
                        onChange={(e) => updateRow(idx, { productId: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-[13px] rounded border border-[#E2E8F0] bg-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.sku}] {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[12px] text-[#64748B]">{prod?.code || '-'}</td>
                    <td className="py-2.5 px-4 text-[#475569]">{prod?.unit || '-'}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      <span className={available <= 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}>
                        {formatNumber(available)}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(e) =>
                          updateRow(idx, { quantity: Math.max(1, parseInt(e.target.value || '1', 10)) })
                        }
                        className={`w-full px-2.5 py-1.5 text-right font-mono text-[13px] rounded border ${
                          insufficient ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]' : 'border-[#E2E8F0]'
                        }`}
                      />
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        onClick={() => removeRow(idx)}
                        className="p-1.5 rounded text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-30"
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

        <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-[14px]">
            <span className="text-[#64748B]">Tổng số lượng xuất: </span>
            <span className="font-mono font-bold text-[#1F2937] tabular-nums">{formatNumber(totalQty)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRecipient('');
                setNote('');
                setError('');
              }}
              className="px-4 py-2 rounded-md border border-[#E2E8F0] bg-white text-[#475569] text-[14px] font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium"
            >
              Lưu phiếu xuất
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export function StocktakePage() {
  const { products, stocktakes, currentUser, createStocktake } = useErp();
  const [tab, setTab] = useState<'create' | 'history'>('create');
  const [code, setCode] = useState(() => generateNextCode('KK', stocktakes.map((s) => s.code)));
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [reconcile, setReconcile] = useState(true);
  const [actualMap, setActualMap] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    products.forEach((p) => {
      initial[p.id] = p.stock || 0;
    });
    return initial;
  });
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [viewingRecord, setViewingRecord] = useState<StocktakeRecord | null>(null);

  const handleSaveStocktake = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = products.map((p) => {
      const sysQty = p.stock || 0;
      const actQty = actualMap[p.id] ?? sysQty;
      return {
        productId: p.id,
        systemQty: sysQty,
        actualQty: actQty,
        variance: actQty - sysQty,
        note: noteMap[p.id] || (actQty === sysQty ? 'Khớp số liệu' : 'Chênh lệch kiểm kê'),
      };
    });

    createStocktake({
      code: code.trim().toUpperCase(),
      date,
      staffId: currentUser?.id || 'emp-1',
      staffName: currentUser?.fullName || 'Quản trị viên',
      reconciled: reconcile,
      note: note.trim(),
      lines,
    });
    setCode(generateNextCode('KK', [code, ...stocktakes.map((s) => s.code)]));
    setNote('');
    setTab('history');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-1.5 inline-flex gap-1">
        <button
          type="button"
          onClick={() => setTab('create')}
          className={`px-4 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
            tab === 'create' ? 'bg-[#2563EB] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'
          }`}
        >
          Lập phiếu kiểm kê mới
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`px-4 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer ${
            tab === 'history' ? 'bg-[#2563EB] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'
          }`}
        >
          Lịch sử kiểm kê ({stocktakes.length})
        </button>
      </div>

      {tab === 'create' ? (
        <form onSubmit={handleSaveStocktake} className="space-y-4">
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[13px] font-medium mb-1">Mã phiếu kiểm kê</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-1">Ngày kiểm kê</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-medium mb-1">Người kiểm kê</label>
              <input
                type="text"
                readOnly
                value={currentUser?.fullName || ''}
                className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
              />
            </div>
            <div className="sm:col-span-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú đợt kiểm kê (vd: Kiểm kê định kỳ tháng 12)..."
                className="flex-1 px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
              />
              <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#1F2937] cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={reconcile}
                  onChange={(e) => setReconcile(e.target.checked)}
                  className="w-4 h-4 rounded text-[#2563EB]"
                />
                <span>Tự động cân bằng tồn kho theo thực tế khi lưu</span>
              </label>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                    <th className="py-2.5 px-4">Mã SP / SKU</th>
                    <th className="py-2.5 px-4">Tên sản phẩm</th>
                    <th className="py-2.5 px-4 text-right">SL trên hệ thống</th>
                    <th className="py-2.5 px-4 text-right w-36">SL thực tế</th>
                    <th className="py-2.5 px-4 text-right">Chênh lệch</th>
                    <th className="py-2.5 px-4">Ghi chú dòng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                  {products.map((p) => {
                    const sysQty = p.stock || 0;
                    const actQty = actualMap[p.id] ?? sysQty;
                    const diff = actQty - sysQty;
                    return (
                      <tr key={p.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4 font-mono text-[12px] text-[#2563EB]">{p.sku}</td>
                        <td className="py-2.5 px-4 font-medium text-[#1F2937]">{p.name}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatNumber(sysQty)}
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="number"
                            min={0}
                            value={actQty}
                            onChange={(e) =>
                              setActualMap((prev) => ({
                                ...prev,
                                [p.id]: Math.max(0, parseInt(e.target.value || '0', 10)),
                              }))
                            }
                            className="w-full px-2.5 py-1 text-right font-mono rounded border border-[#E2E8F0]"
                          />
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono font-semibold tabular-nums ${
                            diff === 0
                              ? 'text-[#16A34A]'
                              : diff > 0
                              ? 'text-[#2563EB]'
                              : 'text-[#DC2626]'
                          }`}
                        >
                          {diff > 0 ? `+${diff}` : diff}
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            value={noteMap[p.id] || ''}
                            onChange={(e) =>
                              setNoteMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            placeholder="Ghi chú nếu lệch..."
                            className="w-full px-2.5 py-1 text-[12px] rounded border border-[#E2E8F0]"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Lưu phiếu kiểm kê</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                  <th className="py-3 px-4">Mã kiểm kê</th>
                  <th className="py-3 px-4">Ngày kiểm kê</th>
                  <th className="py-3 px-4">Người kiểm kê</th>
                  <th className="py-3 px-4 text-right">Số dòng lệch</th>
                  <th className="py-3 px-4">Cân bằng kho</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                {stocktakes.map((st) => {
                  const diffCount = st.lines.filter((l) => l.variance !== 0).length;
                  return (
                    <tr key={st.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#2563EB]">
                        {st.code}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums">{formatDateVN(st.date)}</td>
                      <td className="py-2.5 px-4 text-[#475569]">{st.staffName}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                        {diffCount}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusTag
                          tone={st.reconciled ? 'success' : 'neutral'}
                          label={st.reconciled ? 'Đã cân bằng' : 'Chỉ ghi nhận'}
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setViewingRecord(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[16px] font-semibold">Chi tiết phiếu kiểm kê {viewingRecord.code}</h3>
              <button type="button" onClick={() => setViewingRecord(null)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 text-[13px]">
              <div className="text-[#475569]">
                Ngày: <span className="font-medium text-[#1F2937]">{formatDateVN(viewingRecord.date)}</span> ·
                Người kiểm: <span className="font-medium text-[#1F2937]">{viewingRecord.staffName}</span>
              </div>
              {viewingRecord.note && <div className="text-[#64748B]">Ghi chú: {viewingRecord.note}</div>}
              <table className="w-full text-left border border-[#E2E8F0]">
                <thead className="bg-[#F8FAFC] text-[12px]">
                  <tr>
                    <th className="py-2 px-3">Sản phẩm</th>
                    <th className="py-2 px-3 text-right">Hệ thống</th>
                    <th className="py-2 px-3 text-right">Thực tế</th>
                    <th className="py-2 px-3 text-right">Chênh lệch</th>
                    <th className="py-2 px-3">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {viewingRecord.lines.map((l, idx) => {
                    const p = products.find((pr) => pr.id === l.productId);
                    return (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-medium">{p?.name || l.productId}</td>
                        <td className="py-2 px-3 text-right font-mono">{l.systemQty}</td>
                        <td className="py-2 px-3 text-right font-mono">{l.actualQty}</td>
                        <td className="py-2 px-3 text-right font-mono font-semibold">
                          {l.variance > 0 ? `+${l.variance}` : l.variance}
                        </td>
                        <td className="py-2 px-3 text-[#64748B]">{l.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StockHistoryPage() {
  const { stockInReceipts, stockOutReceipts, suppliers, products } = useErp();
  const [tab, setTab] = useState<'in' | 'out'>('in');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [staffFilter, setStaffFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [detailIn, setDetailIn] = useState<StockInReceipt | null>(null);
  const [detailOut, setDetailOut] = useState<StockOutReceipt | null>(null);

  const filteredIn = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stockInReceipts.filter((r) => {
      const supName = suppliers.find((s) => s.id === r.supplierId)?.name.toLowerCase() || '';
      const matchQ = !q || r.code.toLowerCase().includes(q) || supName.includes(q);
      const matchStart = !startDate || r.date >= startDate;
      const matchEnd = !endDate || r.date <= endDate;
      const matchStaff = !staffFilter || r.staffName.toLowerCase().includes(staffFilter.toLowerCase());
      return matchQ && matchStart && matchEnd && matchStaff;
    });
  }, [stockInReceipts, suppliers, search, startDate, endDate, staffFilter]);

  const filteredOut = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stockOutReceipts.filter((r) => {
      const matchQ =
        !q || r.code.toLowerCase().includes(q) || r.recipient.toLowerCase().includes(q);
      const matchStart = !startDate || r.date >= startDate;
      const matchEnd = !endDate || r.date <= endDate;
      const matchStaff = !staffFilter || r.staffName.toLowerCase().includes(staffFilter.toLowerCase());
      return matchQ && matchStart && matchEnd && matchStaff;
    });
  }, [stockOutReceipts, search, startDate, endDate, staffFilter]);

  const activeList = tab === 'in' ? filteredIn : filteredOut;
  const paginatedIn = filteredIn.slice((page - 1) * pageSize, page * pageSize);
  const paginatedOut = filteredOut.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="bg-[#F8FAFC] p-1 rounded-md border border-[#E2E8F0] inline-flex gap-1">
            <button
              type="button"
              onClick={() => {
                setTab('in');
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded text-[13px] font-medium cursor-pointer ${
                tab === 'in' ? 'bg-[#2563EB] text-white' : 'text-[#475569] hover:text-[#1F2937]'
              }`}
            >
              Lịch sử nhập kho ({stockInReceipts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('out');
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded text-[13px] font-medium cursor-pointer ${
                tab === 'out' ? 'bg-[#2563EB] text-white' : 'text-[#475569] hover:text-[#1F2937]'
              }`}
            >
              Lịch sử xuất kho ({stockOutReceipts.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={tab === 'in' ? 'Mã phiếu hoặc nhà cung cấp...' : 'Mã phiếu hoặc đơn vị nhận...'}
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            aria-label="Từ ngày"
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            aria-label="Đến ngày"
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
          />
          <input
            type="text"
            value={staffFilter}
            onChange={(e) => {
              setStaffFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Lọc theo người thực hiện..."
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        {activeList.length === 0 ? (
          <EmptyState
            title="Chưa có dữ liệu phiếu phù hợp"
            description="Thử xóa bớt bộ lọc ngày hoặc từ khóa để xem lại toàn bộ lịch sử nhập xuất kho."
          />
        ) : tab === 'in' ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                    <th className="py-3 px-4">Mã phiếu</th>
                    <th className="py-3 px-4">Ngày nhập</th>
                    <th className="py-3 px-4">Nhà cung cấp</th>
                    <th className="py-3 px-4">Người thực hiện</th>
                    <th className="py-3 px-4 text-right">Tổng SL</th>
                    <th className="py-3 px-4 text-right">Tổng tiền</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                  {paginatedIn.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#2563EB]">
                        {r.code}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums">{formatDateVN(r.date)}</td>
                      <td className="py-2.5 px-4 font-medium">
                        {suppliers.find((s) => s.id === r.supplierId)?.name || '-'}
                      </td>
                      <td className="py-2.5 px-4 text-[#475569]">{r.staffName}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatNumber(r.totalQuantity)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatVND(r.totalAmount)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailIn(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination currentPage={page} totalItems={filteredIn.length} pageSize={pageSize} onPageChange={setPage} />
          </>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                    <th className="py-3 px-4">Mã phiếu</th>
                    <th className="py-3 px-4">Ngày xuất</th>
                    <th className="py-3 px-4">Đơn vị / Công trình nhận</th>
                    <th className="py-3 px-4">Người thực hiện</th>
                    <th className="py-3 px-4 text-right">Tổng SL</th>
                    <th className="py-3 px-4 text-right">Giá trị</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                  {paginatedOut.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#1E3A5F]">
                        {r.code}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums">{formatDateVN(r.date)}</td>
                      <td className="py-2.5 px-4 font-medium">{r.recipient}</td>
                      <td className="py-2.5 px-4 text-[#475569]">{r.staffName}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatNumber(r.totalQuantity)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatVND(r.totalAmount)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailOut(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination currentPage={page} totalItems={filteredOut.length} pageSize={pageSize} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Receipt Detail Modal */}
      {(detailIn || detailOut) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[16px] font-semibold">
                {detailIn ? `Chi tiết phiếu nhập ${detailIn.code}` : `Chi tiết phiếu xuất ${detailOut?.code}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setDetailIn(null);
                  setDetailOut(null);
                }}
                className="text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-[13px]">
              {detailIn && (
                <>
                  <div className="grid grid-cols-2 gap-2 text-[#475569]">
                    <div>Ngày nhập: <strong className="text-[#1F2937]">{formatDateVN(detailIn.date)}</strong></div>
                    <div>Người lập: <strong className="text-[#1F2937]">{detailIn.staffName}</strong></div>
                    <div className="col-span-2">
                      NCC: <strong className="text-[#1F2937]">{suppliers.find((s) => s.id === detailIn.supplierId)?.name}</strong>
                    </div>
                  </div>
                  <table className="w-full text-left border border-[#E2E8F0]">
                    <thead className="bg-[#F8FAFC] text-[12px]">
                      <tr>
                        <th className="py-2 px-3">Sản phẩm</th>
                        <th className="py-2 px-3 text-right">SL</th>
                        <th className="py-2 px-3 text-right">Đơn giá</th>
                        <th className="py-2 px-3 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {detailIn.items.map((it, idx) => {
                        const prod = products.find((p) => p.id === it.productId);
                        return (
                          <tr key={idx}>
                            <td className="py-2 px-3">{prod?.name || it.productId}</td>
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
                </>
              )}
              {detailOut && (
                <>
                  <div className="grid grid-cols-2 gap-2 text-[#475569]">
                    <div>Ngày xuất: <strong className="text-[#1F2937]">{formatDateVN(detailOut.date)}</strong></div>
                    <div>Người lập: <strong className="text-[#1F2937]">{detailOut.staffName}</strong></div>
                    <div className="col-span-2">Đơn vị nhận: <strong className="text-[#1F2937]">{detailOut.recipient}</strong></div>
                    <div className="col-span-2">Lý do: {detailOut.reason}</div>
                  </div>
                  <table className="w-full text-left border border-[#E2E8F0]">
                    <thead className="bg-[#F8FAFC] text-[12px]">
                      <tr>
                        <th className="py-2 px-3">Sản phẩm</th>
                        <th className="py-2 px-3 text-right">SL xuất</th>
                        <th className="py-2 px-3 text-right">Đơn giá</th>
                        <th className="py-2 px-3 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {detailOut.items.map((it, idx) => {
                        const prod = products.find((p) => p.id === it.productId);
                        return (
                          <tr key={idx}>
                            <td className="py-2 px-3">{prod?.name || it.productId}</td>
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
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
