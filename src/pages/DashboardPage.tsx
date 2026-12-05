import React, { useMemo } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  DollarSign,
  Package,
  ShoppingCart,
  XCircle,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  formatDateVN,
  formatNumber,
  formatVND,
  getProductStatus,
  getTodayISO,
  getTotalStock,
} from '../utils/format';
import { ProductThumbnail, StatusTag } from '../components/common/UiPrimitives';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export function DashboardPage() {
  const {
    products,
    stockInReceipts,
    stockOutReceipts,
    orders,
    suppliers,
    setActivePage,
    navigateToStockInWithItems,
  } = useErp();

  const today = getTodayISO();

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const totalStockQty = products.reduce((sum, p) => sum + getTotalStock(p), 0);
    const lowStockList = products.filter((p) => getProductStatus(p) === 'low_stock');
    const outOfStockList = products.filter((p) => getProductStatus(p) === 'out_of_stock');

    const todayInCount = stockInReceipts.filter((r) => r.date === today).length;
    const todayOutCount = stockOutReceipts.filter((r) => r.date === today).length;

    const completedOrders = orders.filter((o) => o.status === 'completed');
    const totalRevenue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      totalProducts,
      totalStockQty,
      lowStockList,
      outOfStockList,
      todayInCount,
      todayOutCount,
      totalOrders: orders.length,
      totalRevenue,
    };
  }, [products, stockInReceipts, stockOutReceipts, orders, today]);

  // Bar chart: Aggregate stock-in and stock-out by date
  const barChartData = useMemo(() => {
    const dateSet = new Set<string>();
    stockInReceipts.forEach((r) => dateSet.add(r.date));
    stockOutReceipts.forEach((r) => dateSet.add(r.date));
    const sortedDates = Array.from(dateSet).sort().slice(-7);

    const inByDate = sortedDates.map((d) =>
      stockInReceipts
        .filter((r) => r.date === d)
        .reduce((sum, r) => sum + r.totalQuantity, 0)
    );
    const outByDate = sortedDates.map((d) =>
      stockOutReceipts
        .filter((r) => r.date === d)
        .reduce((sum, r) => sum + r.totalQuantity, 0)
    );

    return {
      labels: sortedDates.map((d) => formatDateVN(d)),
      datasets: [
        {
          label: 'Số lượng nhập kho',
          data: inByDate,
          backgroundColor: '#2563EB',
          borderRadius: 4,
          barPercentage: 0.6,
        },
        {
          label: 'Số lượng xuất kho',
          data: outByDate,
          backgroundColor: '#1E3A5F',
          borderRadius: 4,
          barPercentage: 0.6,
        },
      ],
    };
  }, [stockInReceipts, stockOutReceipts]);

  const productGroups = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.productGroup).filter(Boolean)));
  }, [products]);

  // Doughnut chart: Stock quantity by product group
  const categoryChartData = useMemo(() => {
    const labels = productGroups;
    const data = productGroups.map((group) =>
      products
        .filter((p) => p.productGroup === group)
        .reduce((sum, p) => sum + getTotalStock(p), 0)
    );
    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: ['#2563EB', '#1E3A5F', '#16A34A', '#F59E0B', '#64748B', '#0EA5E9'],
          borderColor: '#FFFFFF',
          borderWidth: 2,
        },
      ],
    };
  }, [productGroups, products]);

  const urgentProducts = useMemo(() => {
    return products
      .filter((p) => getProductStatus(p) !== 'in_stock')
      .sort((a, b) => getTotalStock(a) - getTotalStock(b))
      .slice(0, 6);
  }, [products]);

  const kpiCards = [
    {
      label: 'Doanh thu đơn hoàn thành',
      value: formatVND(stats.totalRevenue),
      sub: `${orders.filter((o) => o.status === 'completed').length} đơn đã quyết toán`,
      icon: DollarSign,
      iconBg: 'bg-[#EFF6FF] text-[#2563EB]',
      onClick: () => setActivePage('orders'),
    },
    {
      label: 'Tổng đơn hàng',
      value: formatNumber(stats.totalOrders),
      sub: `${orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length} đơn đang xử lý`,
      icon: ShoppingCart,
      iconBg: 'bg-[#EFF6FF] text-[#1E3A5F]',
      onClick: () => setActivePage('orders'),
    },
    {
      label: 'Tổng số sản phẩm',
      value: formatNumber(stats.totalProducts),
      sub: `${productGroups.length} nhóm thiết bị`,
      icon: Package,
      iconBg: 'bg-[#EFF6FF] text-[#2563EB]',
      onClick: () => setActivePage('products'),
    },
    {
      label: 'Tổng lượng hàng tồn kho',
      value: formatNumber(stats.totalStockQty),
      sub: 'Đơn vị trên toàn bộ kho',
      icon: Boxes,
      iconBg: 'bg-[#F0FDF4] text-[#16A34A]',
      onClick: () => setActivePage('inventory_stats'),
    },
    {
      label: 'Phiếu nhập hôm nay',
      value: formatNumber(stats.todayInCount),
      sub: `Tổng ${stockInReceipts.length} phiếu nhập`,
      icon: ArrowDownToLine,
      iconBg: 'bg-[#EFF6FF] text-[#2563EB]',
      onClick: () => setActivePage('stock_in'),
    },
    {
      label: 'Phiếu xuất hôm nay',
      value: formatNumber(stats.todayOutCount),
      sub: `Tổng ${stockOutReceipts.length} phiếu xuất`,
      icon: ArrowUpFromLine,
      iconBg: 'bg-[#F0FDF4] text-[#16A34A]',
      onClick: () => setActivePage('stock_out'),
    },
    {
      label: 'Sản phẩm sắp hết hàng',
      value: formatNumber(stats.lowStockList.length),
      sub: 'Dưới ngưỡng tồn tối thiểu',
      icon: AlertTriangle,
      iconBg: 'bg-[#FFFBEB] text-[#F59E0B]',
      onClick: () => setActivePage('alerts'),
    },
    {
      label: 'Sản phẩm hết hàng',
      value: formatNumber(stats.outOfStockList.length),
      sub: 'Cần nhập bổ sung ngay',
      icon: XCircle,
      iconBg: 'bg-[#FEF2F2] text-[#DC2626]',
      onClick: () => setActivePage('alerts'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="text-left bg-white rounded-lg border border-[#E2E8F0] p-4 hover:border-[#2563EB]/50 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#64748B] truncate">{card.label}</div>
                  <div className="text-[22px] font-bold text-[#1F2937] tabular-nums mt-1.5 leading-tight">
                    {card.value}
                  </div>
                  <div className="text-[12px] text-[#64748B] mt-1 truncate">{card.sub}</div>
                </div>
                <div className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-lg border border-[#E2E8F0] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[17px] font-semibold text-[#1F2937]">
                Biểu đồ nhập kho & xuất kho theo ngày
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Theo dõi biến động số lượng thiết bị ra vào kho trong các phiên gần nhất
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('reports')}
              className="text-[13px] font-medium text-[#2563EB] hover:underline whitespace-nowrap"
            >
              Xem báo cáo chi tiết
            </button>
          </div>
          <div className="h-[270px]">
            <Bar
              data={barChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top', align: 'end' },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: '#F1F5F9' },
                  },
                  x: {
                    grid: { display: false },
                  },
                },
              }}
            />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-[#E2E8F0] p-5">
          <div className="mb-4">
            <h2 className="text-[17px] font-semibold text-[#1F2937]">
              Cơ cấu tồn kho theo nhóm thiết bị
            </h2>
            <p className="text-[12px] text-[#64748B]">
              Tỷ trọng số lượng thiết bị hiện có theo nhóm hàng
            </p>
          </div>
          <div className="h-[270px] flex items-center justify-center">
            <Doughnut
              data={categoryChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '62%',
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { boxWidth: 12, padding: 14, font: { size: 12 } },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Low Stock Urgent List */}
      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-semibold text-[#1F2937]">
              Danh sách sản phẩm sắp hết & hết hàng
            </h2>
            <p className="text-[12px] text-[#64748B]">
              Cần ưu tiên lập phiếu nhập kho để đảm bảo tiến độ giao hàng công trình
            </p>
          </div>
          <div className="flex items-center gap-2">
            {urgentProducts.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  navigateToStockInWithItems(
                    urgentProducts.map((p) => ({
                      productId: p.id,
                      quantity: Math.max(10, p.minStock * 2 - getTotalStock(p)),
                    }))
                  )
                }
                className="px-3 py-1.5 rounded-md bg-[#2563EB] text-white text-[13px] font-medium hover:bg-blue-700 whitespace-nowrap"
              >
                Nhập bổ sung tất cả
              </button>
            )}
            <button
              type="button"
              onClick={() => setActivePage('alerts')}
              className="px-3 py-1.5 rounded-md border border-[#E2E8F0] text-[#1F2937] text-[13px] font-medium hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              Xem trang cảnh báo
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <th className="py-2.5 px-4">Sản phẩm</th>
                <th className="py-2.5 px-4">SKU</th>
                <th className="py-2.5 px-4">Nhóm thiết bị</th>
                <th className="py-2.5 px-4 text-right">Tồn hiện tại</th>
                <th className="py-2.5 px-4 text-right">Mức tối thiểu</th>
                <th className="py-2.5 px-4">Trạng thái</th>
                <th className="py-2.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {urgentProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#64748B]">
                    Hiện không có sản phẩm nào dưới mức tồn tối thiểu.
                  </td>
                </tr>
              ) : (
                urgentProducts.map((p) => {
                  const qty = getTotalStock(p);
                  const status = getProductStatus(p);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <ProductThumbnail src={p.imageUrl} alt={p.name} size="sm" />
                          <span className="font-medium text-[#1F2937]">{p.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px] text-[#475569]">{p.sku}</td>
                      <td className="py-2.5 px-4 text-[#475569]">{p.productGroup || '-'}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatNumber(qty)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#64748B]">
                        {formatNumber(p.minStock)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusTag
                          tone={status === 'out_of_stock' ? 'danger' : 'warning'}
                          label={status === 'out_of_stock' ? 'Hết hàng' : 'Sắp hết hàng'}
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            navigateToStockInWithItems([
                              { productId: p.id, quantity: Math.max(10, p.minStock * 2 - qty) },
                            ])
                          }
                          className="px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100 whitespace-nowrap"
                        >
                          Nhập kho
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Stock In & Recent Stock Out */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#1F2937]">Phiếu nhập kho gần đây</h2>
            <button
              type="button"
              onClick={() => setActivePage('stock_history')}
              className="text-[12px] font-medium text-[#2563EB] hover:underline"
            >
              Xem lịch sử
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                  <th className="py-2.5 px-4">Mã phiếu</th>
                  <th className="py-2.5 px-4">Ngày nhập</th>
                  <th className="py-2.5 px-4">Nhà cung cấp</th>
                  <th className="py-2.5 px-4 text-right">SL</th>
                  <th className="py-2.5 px-4 text-right">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                {stockInReceipts.slice(0, 5).map((r) => {
                  const sup = suppliers.find((s) => s.id === r.supplierId);
                  return (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-[#2563EB]">
                        {r.code}
                      </td>
                      <td className="py-2.5 px-4 tabular-nums text-[#475569]">{formatDateVN(r.date)}</td>
                      <td className="py-2.5 px-4 text-[#1F2937] max-w-[180px] truncate">
                        {sup?.name || '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatNumber(r.totalQuantity)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium">
                        {formatVND(r.totalAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#1F2937]">Phiếu xuất kho gần đây</h2>
            <button
              type="button"
              onClick={() => setActivePage('stock_history')}
              className="text-[12px] font-medium text-[#2563EB] hover:underline"
            >
              Xem lịch sử
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                  <th className="py-2.5 px-4">Mã phiếu</th>
                  <th className="py-2.5 px-4">Ngày xuất</th>
                  <th className="py-2.5 px-4">Đơn vị nhận</th>
                  <th className="py-2.5 px-4 text-right">SL</th>
                  <th className="py-2.5 px-4 text-right">Giá trị</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                {stockOutReceipts.slice(0, 5).map((r) => (
                  <tr key={r.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-[#1E3A5F]">
                      {r.code}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums text-[#475569]">{formatDateVN(r.date)}</td>
                    <td className="py-2.5 px-4 text-[#1F2937] max-w-[180px] truncate">
                      {r.recipient}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatNumber(r.totalQuantity)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium">
                      {formatVND(r.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
