import React, { useMemo, useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { AlertTriangle, ArrowDownToLine, Boxes, FileSpreadsheet, Search } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { exportRowsToExcel } from '../utils/excel';
import {
  formatDateVN,
  formatNumber,
  formatVND,
  getOrderStatusLabel,
  getProductStatus,
  getProductStatusLabel,
  getTodayISO,
  getTotalStock,
} from '../utils/format';
import { EmptyState, Pagination, ProductThumbnail, StatusTag } from '../components/common/UiPrimitives';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export function InventoryStatsPage() {
  const { products, stockInReceipts, stockOutReceipts } = useErp();
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const productGroups = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.productGroup).filter(Boolean)));
  }, [products]);

  const computedRows = useMemo(() => {
    return products.map((p) => {
      const totalIn = stockInReceipts.reduce(
        (sum, r) => sum + r.items.filter((i) => i.productId === p.id).reduce((s, i) => s + i.quantity, 0),
        0
      );
      const totalOut = stockOutReceipts.reduce(
        (sum, r) => sum + r.items.filter((i) => i.productId === p.id).reduce((s, i) => s + i.quantity, 0),
        0
      );
      const currentStock = getTotalStock(p);
      const status = getProductStatus(p);
      return {
        product: p,
        groupName: p.productGroup || '-',
        totalIn,
        totalOut,
        currentStock,
        status,
      };
    });
  }, [products, stockInReceipts, stockOutReceipts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return computedRows.filter((r) => {
      const matchQ =
        !q ||
        r.product.name.toLowerCase().includes(q) ||
        r.product.code.toLowerCase().includes(q) ||
        r.product.sku.toLowerCase().includes(q);
      const matchGroup = groupFilter === 'all' || r.product.productGroup === groupFilter;
      const matchStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchQ && matchGroup && matchStatus;
    });
  }, [computedRows, search, groupFilter, statusFilter]);

  const summary = useMemo(() => {
    return {
      totalSkus: products.length,
      totalQty: computedRows.reduce((s, r) => s + r.currentStock, 0),
      inStock: computedRows.filter((r) => r.status === 'in_stock').length,
      lowStock: computedRows.filter((r) => r.status === 'low_stock').length,
      outStock: computedRows.filter((r) => r.status === 'out_of_stock').length,
    };
  }, [products.length, computedRows]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = () => {
    exportRowsToExcel(
      filtered.map((r) => ({
        code: r.product.code,
        sku: r.product.sku,
        name: r.product.name,
        group: r.groupName,
        unit: r.product.unit,
        totalIn: r.totalIn,
        totalOut: r.totalOut,
        currentStock: r.currentStock,
        minStock: r.product.minStock,
        stockValue: r.currentStock * r.product.costPrice,
        status: getProductStatusLabel(r.status),
      })),
      [
        { header: 'Mã SP', key: 'code', width: 12 },
        { header: 'SKU', key: 'sku', width: 16 },
        { header: 'Tên sản phẩm', key: 'name', width: 38 },
        { header: 'Nhóm thiết bị', key: 'group', width: 22 },
        { header: 'ĐVT', key: 'unit', width: 10 },
        { header: 'SL nhập', key: 'totalIn', width: 12 },
        { header: 'SL xuất', key: 'totalOut', width: 12 },
        { header: 'SL tồn', key: 'currentStock', width: 12 },
        { header: 'Tồn tối thiểu', key: 'minStock', width: 14 },
        { header: 'Giá trị tồn (VNĐ)', key: 'stockValue', width: 18 },
        { header: 'Trạng thái', key: 'status', width: 16 },
      ],
      'ThongKeTonKho',
      `ThongKeTonKho_KhanhLinh_${getTodayISO()}.xlsx`
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-4">
          <div className="text-[12px] text-[#64748B]">Tổng số sản phẩm</div>
          <div className="text-[22px] font-bold font-mono tabular-nums mt-1">{summary.totalSkus}</div>
        </div>
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-4">
          <div className="text-[12px] text-[#64748B]">Tổng số lượng tồn</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#2563EB] mt-1">
            {formatNumber(summary.totalQty)}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-4">
          <div className="text-[12px] text-[#64748B]">Sản phẩm còn hàng</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#16A34A] mt-1">
            {summary.inStock}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-4">
          <div className="text-[12px] text-[#64748B]">Sản phẩm sắp hết</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#F59E0B] mt-1">
            {summary.lowStock}
          </div>
        </div>
        <div className="bg-white rounded-lg border border-[#E2E8F0] p-4">
          <div className="text-[12px] text-[#64748B]">Sản phẩm hết hàng</div>
          <div className="text-[22px] font-bold font-mono tabular-nums text-[#DC2626] mt-1">
            {summary.outStock}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[230px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã SP, SKU, tên sản phẩm..."
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
          >
            <option value="all">Tất cả nhóm thiết bị</option>
            {productGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="in_stock">Còn hàng</option>
            <option value="low_stock">Sắp hết hàng</option>
            <option value="out_of_stock">Hết hàng</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#16A34A] hover:bg-green-700 text-white text-[14px] font-medium whitespace-nowrap"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Xuất Excel</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <th className="py-3 px-4">Mã SP / SKU</th>
                <th className="py-3 px-4">Tên sản phẩm</th>
                <th className="py-3 px-4">Nhóm thiết bị</th>
                <th className="py-3 px-4 text-right">SL nhập</th>
                <th className="py-3 px-4 text-right">SL xuất</th>
                <th className="py-3 px-4 text-right">SL tồn</th>
                <th className="py-3 px-4 text-right">Mức tối thiểu</th>
                <th className="py-3 px-4">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {paginated.map((r) => (
                <tr key={r.product.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4 font-mono text-[12px]">
                    <div className="font-semibold text-[#1F2937]">{r.product.code}</div>
                    <div className="text-[#2563EB]">{r.product.sku}</div>
                  </td>
                  <td className="py-2.5 px-4 font-medium">{r.product.name}</td>
                  <td className="py-2.5 px-4 text-[#475569]">{r.groupName}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatNumber(r.totalIn)}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatNumber(r.totalOut)}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                    {formatNumber(r.currentStock)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#64748B]">
                    {formatNumber(r.product.minStock)}
                  </td>
                  <td className="py-2.5 px-4">
                    <StatusTag
                      tone={
                        r.status === 'in_stock'
                          ? 'success'
                          : r.status === 'low_stock'
                          ? 'warning'
                          : 'danger'
                      }
                      label={getProductStatusLabel(r.status)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} />
      </div>
    </div>
  );
}

export function AlertsPage() {
  const { products, suppliers, navigateToStockInWithItems } = useErp();

  const alertProducts = useMemo(() => {
    return products
      .filter((p) => getProductStatus(p) !== 'in_stock')
      .sort((a, b) => getTotalStock(a) - getTotalStock(b));
  }, [products]);

  const outCount = alertProducts.filter((p) => getProductStatus(p) === 'out_of_stock').length;
  const lowCount = alertProducts.filter((p) => getProductStatus(p) === 'low_stock').length;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-md bg-[#FFFBEB] text-[#F59E0B] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-[17px] font-semibold text-[#1F2937]">
              Cảnh báo sản phẩm sắp hết hàng & hết hàng
            </h2>
            <p className="text-[13px] text-[#64748B] mt-0.5">
              Hiện có <strong className="text-[#DC2626]">{outCount} sản phẩm hết hàng</strong> và{' '}
              <strong className="text-[#D97706]">{lowCount} sản phẩm sắp hết hàng</strong> cần nhập bổ sung.
            </p>
          </div>
        </div>

        {alertProducts.length > 0 && (
          <button
            type="button"
            onClick={() =>
              navigateToStockInWithItems(
                alertProducts.map((p) => ({
                  productId: p.id,
                  quantity: Math.max(10, p.minStock * 2 - getTotalStock(p)),
                }))
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium whitespace-nowrap shrink-0"
          >
            <ArrowDownToLine className="w-4 h-4" />
            <span>Tạo phiếu nhập tất cả ({alertProducts.length})</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        {alertProducts.length === 0 ? (
          <EmptyState
            title="Kho hàng đang ở trạng thái an toàn"
            description="Không có thiết bị nào có tồn kho dưới ngưỡng tối thiểu."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                  <th className="py-3 px-4">Sản phẩm</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Nhóm thiết bị</th>
                  <th className="py-3 px-4">Nhà cung cấp</th>
                  <th className="py-3 px-4 text-right">Tồn hiện tại</th>
                  <th className="py-3 px-4 text-right">Ngưỡng tối thiểu</th>
                  <th className="py-3 px-4 text-right">Đề xuất nhập</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                {alertProducts.map((p) => {
                  const qty = getTotalStock(p);
                  const status = getProductStatus(p);
                  const suggested = Math.max(10, p.minStock * 2 - qty);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <ProductThumbnail src={p.imageUrl} alt={p.name} size="sm" />
                          <span className="font-medium text-[#1F2937]">{p.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px] text-[#2563EB]">{p.sku}</td>
                      <td className="py-2.5 px-4 text-[#475569]">{p.productGroup || '-'}</td>
                      <td className="py-2.5 px-4 text-[#475569] max-w-[160px] truncate">
                        {suppliers.find((s) => s.id === p.supplierId)?.name || '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">
                        {formatNumber(qty)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#64748B]">
                        {formatNumber(p.minStock)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#2563EB]">
                        +{formatNumber(suggested)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusTag
                          tone={status === 'out_of_stock' ? 'danger' : 'warning'}
                          label={getProductStatusLabel(status)}
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => navigateToStockInWithItems([{ productId: p.id, quantity: suggested }])}
                          className="px-3 py-1.5 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100 whitespace-nowrap"
                        >
                          Nhập bổ sung
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

type ReportKind = 'in' | 'out' | 'stock' | 'revenue' | 'group';

export function ReportsPage() {
  const {
    products,
    suppliers,
    customers,
    stockInReceipts,
    stockOutReceipts,
    orders,
  } = useErp();

  const [reportType, setReportType] = useState<ReportKind>('in');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const productGroups = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.productGroup).filter(Boolean)));
  }, [products]);

  const filteredIn = useMemo(
    () =>
      stockInReceipts.filter(
        (r) => (!startDate || r.date >= startDate) && (!endDate || r.date <= endDate)
      ),
    [stockInReceipts, startDate, endDate]
  );

  const filteredOut = useMemo(
    () =>
      stockOutReceipts.filter(
        (r) => (!startDate || r.date >= startDate) && (!endDate || r.date <= endDate)
      ),
    [stockOutReceipts, startDate, endDate]
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => (!startDate || o.date >= startDate) && (!endDate || o.date <= endDate)),
    [orders, startDate, endDate]
  );

  const chartData = useMemo(() => {
    if (reportType === 'group') {
      return {
        labels: productGroups,
        datasets: [
          {
            label: 'Giá trị tồn kho (VNĐ)',
            data: productGroups.map((g) =>
              products
                .filter((p) => p.productGroup === g)
                .reduce((s, p) => s + getTotalStock(p) * p.costPrice, 0)
            ),
            backgroundColor: '#2563EB',
            borderRadius: 4,
          },
        ],
      };
    }

    if (reportType === 'revenue') {
      const completed = filteredOrders.filter((o) => o.status === 'completed');
      return {
        labels: completed.map((o) => `${o.orderCode} (${formatDateVN(o.date)})`),
        datasets: [
          {
            label: 'Doanh thu (VNĐ)',
            data: completed.map((o) => o.totalAmount),
            backgroundColor: '#16A34A',
            borderRadius: 4,
          },
        ],
      };
    }

    return {
      labels: products.map((p) => p.sku),
      datasets: [
        {
          label: 'Số lượng tồn kho hiện tại',
          data: products.map((p) => getTotalStock(p)),
          backgroundColor: '#1E3A5F',
          borderRadius: 4,
        },
      ],
    };
  }, [reportType, productGroups, products, filteredOrders]);

  const handleExportExcel = () => {
    if (reportType === 'in') {
      exportRowsToExcel(
        filteredIn.map((r) => ({
          code: r.code,
          date: formatDateVN(r.date),
          supplier: suppliers.find((s) => s.id === r.supplierId)?.name || '-',
          staff: r.staffName,
          qty: r.totalQuantity,
          amount: r.totalAmount,
        })),
        [
          { header: 'Mã phiếu nhập', key: 'code', width: 20 },
          { header: 'Ngày nhập', key: 'date', width: 14 },
          { header: 'Nhà cung cấp', key: 'supplier', width: 32 },
          { header: 'Người thực hiện', key: 'staff', width: 22 },
          { header: 'Tổng SL', key: 'qty', width: 12 },
          { header: 'Tổng tiền (VNĐ)', key: 'amount', width: 18 },
        ],
        'BaoCaoNhapKho',
        `BaoCaoNhapKho_${getTodayISO()}.xlsx`
      );
      return;
    }

    if (reportType === 'out') {
      exportRowsToExcel(
        filteredOut.map((r) => ({
          code: r.code,
          date: formatDateVN(r.date),
          recipient: r.recipient,
          staff: r.staffName,
          qty: r.totalQuantity,
          amount: r.totalAmount,
        })),
        [
          { header: 'Mã phiếu xuất', key: 'code', width: 20 },
          { header: 'Ngày xuất', key: 'date', width: 14 },
          { header: 'Đơn vị nhận', key: 'recipient', width: 34 },
          { header: 'Người thực hiện', key: 'staff', width: 22 },
          { header: 'Tổng SL', key: 'qty', width: 12 },
          { header: 'Giá trị (VNĐ)', key: 'amount', width: 18 },
        ],
        'BaoCaoXuatKho',
        `BaoCaoXuatKho_${getTodayISO()}.xlsx`
      );
      return;
    }

    if (reportType === 'revenue') {
      exportRowsToExcel(
        filteredOrders.map((o) => ({
          orderCode: o.orderCode,
          invoiceCode: o.invoiceCode,
          date: formatDateVN(o.date),
          customer: customers.find((c) => c.id === o.customerId)?.name || '-',
          total: o.totalAmount,
          status: getOrderStatusLabel(o.status),
        })),
        [
          { header: 'Mã đơn', key: 'orderCode', width: 20 },
          { header: 'Số hóa đơn', key: 'invoiceCode', width: 20 },
          { header: 'Ngày lập', key: 'date', width: 14 },
          { header: 'Khách hàng', key: 'customer', width: 32 },
          { header: 'Doanh thu (VNĐ)', key: 'total', width: 18 },
          { header: 'Trạng thái', key: 'status', width: 16 },
        ],
        'BaoCaoDoanhThu',
        `BaoCaoDoanhThu_${getTodayISO()}.xlsx`
      );
      return;
    }

    if (reportType === 'group') {
      exportRowsToExcel(
        productGroups.map((g, idx) => {
          const groupProds = products.filter((p) => p.productGroup === g);
          const qty = groupProds.reduce((s, p) => s + getTotalStock(p), 0);
          const val = groupProds.reduce((s, p) => s + getTotalStock(p) * p.costPrice, 0);
          return { stt: idx + 1, name: g, skuCount: groupProds.length, qty, val };
        }),
        [
          { header: 'STT', key: 'stt', width: 8 },
          { header: 'Nhóm thiết bị', key: 'name', width: 28 },
          { header: 'Số mặt hàng', key: 'skuCount', width: 14 },
          { header: 'Tổng tồn kho', key: 'qty', width: 14 },
          { header: 'Giá trị tồn (VNĐ)', key: 'val', width: 20 },
        ],
        'BaoCaoNhomThietBi',
        `BaoCaoTheoNhomThietBi_${getTodayISO()}.xlsx`
      );
      return;
    }

    exportRowsToExcel(
      products.map((p) => ({
        sku: p.sku,
        name: p.name,
        qty: getTotalStock(p),
        costValue: getTotalStock(p) * p.costPrice,
        sellValue: getTotalStock(p) * p.sellPrice,
      })),
      [
        { header: 'SKU', key: 'sku', width: 16 },
        { header: 'Tên sản phẩm', key: 'name', width: 36 },
        { header: 'Tồn kho', key: 'qty', width: 12 },
        { header: 'Giá trị nhập (VNĐ)', key: 'costValue', width: 20 },
        { header: 'Giá trị bán dự kiến (VNĐ)', key: 'sellValue', width: 22 },
      ],
      'BaoCaoTonKho',
      `BaoCaoTonKho_${getTodayISO()}.xlsx`
    );
  };

  const tabs: { id: ReportKind; label: string }[] = [
    { id: 'in', label: 'Báo cáo nhập kho' },
    { id: 'out', label: 'Báo cáo xuất kho' },
    { id: 'stock', label: 'Báo cáo tồn & sản phẩm' },
    { id: 'group', label: 'Báo cáo theo nhóm thiết bị' },
    { id: 'revenue', label: 'Báo cáo doanh thu & đơn hàng' },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setReportType(t.id)}
                className={`px-3.5 py-2 rounded-md text-[13px] font-medium cursor-pointer ${
                  reportType === t.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#16A34A] hover:bg-green-700 text-white text-[14px] font-medium whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Xuất Excel (.xlsx)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-[13px]">
          <span className="text-[#64748B]">Lọc theo thời gian:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#E2E8F0]"
          />
          <span className="text-[#64748B]">đến</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 rounded border border-[#E2E8F0]"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-[12px] text-[#2563EB] hover:underline"
            >
              Xóa lọc ngày
            </button>
          )}
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-5">
        <h3 className="text-[16px] font-semibold text-[#1F2937] mb-3">Biểu đồ trực quan báo cáo</h3>
        <div className="h-[260px]">
          <Bar
            data={chartData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'top', align: 'end' } },
              scales: {
                y: { beginAtZero: true, grid: { color: '#F1F5F9' } },
                x: { grid: { display: false } },
              },
            }}
          />
        </div>
      </div>

      {/* Report Table */}
      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        <div className="overflow-x-auto">
          {reportType === 'in' && (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <tr>
                  <th className="py-3 px-4">Mã phiếu nhập</th>
                  <th className="py-3 px-4">Ngày nhập</th>
                  <th className="py-3 px-4">Nhà cung cấp</th>
                  <th className="py-3 px-4">Người lập</th>
                  <th className="py-3 px-4 text-right">Tổng SL</th>
                  <th className="py-3 px-4 text-right">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredIn.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-mono text-[#2563EB]">{r.code}</td>
                    <td className="py-2.5 px-4">{formatDateVN(r.date)}</td>
                    <td className="py-2.5 px-4">{suppliers.find((s) => s.id === r.supplierId)?.name}</td>
                    <td className="py-2.5 px-4">{r.staffName}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{formatNumber(r.totalQuantity)}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">{formatVND(r.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'out' && (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <tr>
                  <th className="py-3 px-4">Mã phiếu xuất</th>
                  <th className="py-3 px-4">Ngày xuất</th>
                  <th className="py-3 px-4">Đơn vị nhận</th>
                  <th className="py-3 px-4">Người lập</th>
                  <th className="py-3 px-4 text-right">Tổng SL</th>
                  <th className="py-3 px-4 text-right">Giá trị</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredOut.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-mono text-[#1E3A5F]">{r.code}</td>
                    <td className="py-2.5 px-4">{formatDateVN(r.date)}</td>
                    <td className="py-2.5 px-4">{r.recipient}</td>
                    <td className="py-2.5 px-4">{r.staffName}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{formatNumber(r.totalQuantity)}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">{formatVND(r.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'stock' && (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <tr>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Tên sản phẩm</th>
                  <th className="py-3 px-4 text-right">Tồn kho</th>
                  <th className="py-3 px-4 text-right">Giá trị vốn tồn</th>
                  <th className="py-3 px-4 text-right">Giá trị bán dự kiến</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {products.map((p) => {
                  const qty = getTotalStock(p);
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-mono text-[#2563EB]">{p.sku}</td>
                      <td className="py-2.5 px-4 font-medium">{p.name}</td>
                      <td className="py-2.5 px-4 text-right font-mono">{formatNumber(qty)}</td>
                      <td className="py-2.5 px-4 text-right font-mono">{formatVND(qty * p.costPrice)}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#16A34A]">
                        {formatVND(qty * p.sellPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {reportType === 'group' && (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <tr>
                  <th className="py-3 px-4">STT</th>
                  <th className="py-3 px-4">Nhóm thiết bị</th>
                  <th className="py-3 px-4 text-right">Số mặt hàng</th>
                  <th className="py-3 px-4 text-right">Tổng SL tồn</th>
                  <th className="py-3 px-4 text-right">Tổng giá trị tồn (vốn)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {productGroups.map((g, idx) => {
                  const groupProds = products.filter((p) => p.productGroup === g);
                  const qty = groupProds.reduce((s, p) => s + getTotalStock(p), 0);
                  const val = groupProds.reduce((s, p) => s + getTotalStock(p) * p.costPrice, 0);
                  return (
                    <tr key={g}>
                      <td className="py-2.5 px-4 font-mono text-[#64748B] tabular-nums">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-medium">{g}</td>
                      <td className="py-2.5 px-4 text-right font-mono">{groupProds.length}</td>
                      <td className="py-2.5 px-4 text-right font-mono">{formatNumber(qty)}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold">{formatVND(val)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {reportType === 'revenue' && (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <tr>
                  <th className="py-3 px-4">Mã đơn</th>
                  <th className="py-3 px-4">Số hóa đơn</th>
                  <th className="py-3 px-4">Ngày lập</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4 text-right">Tổng tiền</th>
                  <th className="py-3 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 px-4 font-mono text-[#2563EB]">{o.orderCode}</td>
                    <td className="py-2.5 px-4 font-mono text-[#64748B]">{o.invoiceCode}</td>
                    <td className="py-2.5 px-4">{formatDateVN(o.date)}</td>
                    <td className="py-2.5 px-4">{customers.find((c) => c.id === o.customerId)?.name}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">{formatVND(o.totalAmount)}</td>
                    <td className="py-2.5 px-4">{getOrderStatusLabel(o.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
