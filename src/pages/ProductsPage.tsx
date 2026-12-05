import React, { useMemo, useRef, useState } from 'react';
import { Eye, Pencil, Plus, Printer, Search, Trash2, Upload, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { IMG_IP_CAMERA, IMG_LED_PANEL, IMG_NETWORK_SWITCH, IMG_SMART_SWITCH, IMG_WIFI_ROUTER } from '../data/seedData';
import { Product } from '../types/erp';
import {
  DEFAULT_PRODUCT_GROUPS,
  formatNumber,
  formatVND,
  getProductStatus,
  getProductStatusLabel,
  getTotalStock,
} from '../utils/format';
import { BarcodeSvg, EmptyState, Pagination, ProductThumbnail, StatusTag } from '../components/common/UiPrimitives';

const PRESET_IMAGES = [
  { label: 'Camera IP', url: IMG_IP_CAMERA },
  { label: 'Router Wi-Fi', url: IMG_WIFI_ROUTER },
  { label: 'Switch PoE / NVR', url: IMG_NETWORK_SWITCH },
  { label: 'Công tắc thông minh', url: IMG_SMART_SWITCH },
  { label: 'Đèn LED Panel', url: IMG_LED_PANEL },
];

export function ProductsPage() {
  const { products, suppliers, settings, saveProduct, deleteProduct, askConfirm } = useErp();

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  // Form state
  const [code, setCode] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [productGroup, setProductGroup] = useState('');
  const [productType, setProductType] = useState('');
  const [unit, setUnit] = useState('Chiếc');
  const [supplierId, setSupplierId] = useState('');
  const [costPrice, setCostPrice] = useState('0');
  const [sellPrice, setSellPrice] = useState('0');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState(String(settings.defaultMinStock));
  const [imageUrl, setImageUrl] = useState(IMG_IP_CAMERA);
  const [imageError, setImageError] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const productGroups = useMemo(() => {
    return Array.from(new Set([...DEFAULT_PRODUCT_GROUPS, ...products.map((p) => p.productGroup).filter(Boolean)]));
  }, [products]);

  const productTypes = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.productType).filter(Boolean)));
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q);
      const matchGroup = groupFilter === 'all' || p.productGroup === groupFilter;
      const matchType = typeFilter === 'all' || p.productType === typeFilter;
      const matchStatus = statusFilter === 'all' || getProductStatus(p) === statusFilter;
      return matchQuery && matchGroup && matchType && matchStatus;
    });
  }, [products, search, groupFilter, typeFilter, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const openAddModal = () => {
    const nextIdx = products.length + 1;
    const autoCode = `SP-${String(nextIdx).padStart(3, '0')}`;
    const autoSku = `KL-TB-${String(nextIdx).padStart(3, '0')}`;
    const autoBarcode = `89360124${String(1000 + nextIdx).padStart(4, '0')}5`;

    setEditingProduct(null);
    setCode(autoCode);
    setSku(autoSku);
    setBarcode(autoBarcode);
    setName('');
    setProductGroup(DEFAULT_PRODUCT_GROUPS[0]);
    setProductType('Thiết bị công nghệ');
    setUnit('Chiếc');
    setSupplierId(suppliers[0]?.id || '');
    setCostPrice('500000');
    setSellPrice('750000');
    setStock('0');
    setMinStock(String(settings.defaultMinStock));
    setImageUrl(IMG_IP_CAMERA);
    setImageError('');
    setDescription('');
    setErrors({});
    setFormModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setCode(prod.code);
    setSku(prod.sku);
    setBarcode(prod.barcode);
    setName(prod.name);
    setProductGroup(prod.productGroup);
    setProductType(prod.productType);
    setUnit(prod.unit);
    setSupplierId(prod.supplierId);
    setCostPrice(String(prod.costPrice));
    setSellPrice(String(prod.sellPrice));
    setStock(String(prod.stock || 0));
    setMinStock(String(prod.minStock));
    setImageUrl(prod.imageUrl);
    setImageError('');
    setDescription(prod.description);
    setErrors({});
    setFormModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP...).');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Dung lượng ảnh tối đa 5MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          setImageUrl(canvas.toDataURL(outputType, 0.85));
        } else {
          setImageUrl(result);
        }
      };
      img.onerror = () => setImageUrl(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!code.trim()) newErrors.code = 'Vui lòng nhập mã sản phẩm.';
    if (!sku.trim()) newErrors.sku = 'Vui lòng nhập mã SKU.';
    if (!barcode.trim()) newErrors.barcode = 'Vui lòng nhập mã vạch.';
    if (!name.trim()) newErrors.name = 'Vui lòng nhập tên sản phẩm.';
    if (!productGroup.trim()) newErrors.productGroup = 'Vui lòng nhập hoặc chọn nhóm thiết bị.';
    if (!unit.trim()) newErrors.unit = 'Vui lòng nhập đơn vị tính.';
    if (!supplierId) newErrors.supplierId = 'Vui lòng chọn nhà cung cấp.';
    if (Number(minStock) < 0 || Number.isNaN(Number(minStock))) {
      newErrors.minStock = 'Mức tồn tối thiểu không hợp lệ.';
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    saveProduct({
      id: editingProduct?.id,
      code: code.trim(),
      sku: sku.trim().toUpperCase(),
      barcode: barcode.trim(),
      name: name.trim(),
      productGroup: productGroup.trim(),
      productType: productType.trim() || 'Thiết bị công nghệ',
      unit: unit.trim(),
      supplierId,
      costPrice: Math.max(0, Number(costPrice) || 0),
      sellPrice: Math.max(0, Number(sellPrice) || 0),
      stock: Math.max(0, parseInt(stock || '0', 10) || 0),
      minStock: Math.max(0, Number(minStock) || 0),
      imageUrl: imageUrl.trim() || IMG_IP_CAMERA,
      description: description.trim(),
    });
    setFormModalOpen(false);
  };

  const handleDelete = (prod: Product) => {
    askConfirm({
      title: 'Xác nhận xóa sản phẩm',
      message: `Bạn có chắc chắn muốn xóa sản phẩm "${prod.name}" (${prod.sku}) không? Thao tác này không thể hoàn tác.`,
      confirmLabel: 'Xóa sản phẩm',
      variant: 'danger',
      onConfirm: () => deleteProduct(prod.id),
    });
  };

  return (
    <div className="space-y-4">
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
              placeholder="Tìm tên SP, mã SP, SKU, mã vạch..."
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
          >
            <option value="all">Tất cả nhóm thiết bị</option>
            {productGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
          >
            <option value="all">Tất cả loại sản phẩm</option>
            {productTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="in_stock">Còn hàng</option>
            <option value="low_stock">Sắp hết hàng</option>
            <option value="out_of_stock">Hết hàng</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm sản phẩm</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="Không tìm thấy sản phẩm nào"
            description="Thử thay đổi từ khóa tìm kiếm, bộ lọc nhóm thiết bị hoặc thêm thiết bị công nghệ mới vào kho."
            actionLabel="Thêm sản phẩm"
            onAction={openAddModal}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569] whitespace-nowrap">
                    <th className="py-3 px-3 text-center">STT</th>
                    <th className="py-3 px-3">Mã SP / SKU</th>
                    <th className="py-3 px-3">Mã vạch</th>
                    <th className="py-3 px-3">Sản phẩm</th>
                    <th className="py-3 px-3">Nhóm / Loại thiết bị</th>
                    <th className="py-3 px-3">ĐVT</th>
                    <th className="py-3 px-3">Nhà cung cấp</th>
                    <th className="py-3 px-3 text-right">Giá bán</th>
                    <th className="py-3 px-3 text-right">Tồn kho</th>
                    <th className="py-3 px-3">Trạng thái</th>
                    <th className="py-3 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                  {paginated.map((p, index) => {
                    const sup = suppliers.find((s) => s.id === p.supplierId);
                    const totalQty = getTotalStock(p);
                    const status = getProductStatus(p);
                    return (
                      <tr key={p.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-3 text-center tabular-nums text-[#64748B]">
                          {(page - 1) * pageSize + index + 1}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-mono text-[12px] font-semibold text-[#1F2937]">{p.code}</div>
                          <div className="font-mono text-[11px] text-[#2563EB]">{p.sku}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <BarcodeSvg code={p.barcode} compact />
                        </td>
                        <td className="py-2.5 px-3 min-w-[220px]">
                          <div className="flex items-center gap-2.5">
                            <ProductThumbnail src={p.imageUrl} alt={p.name} size="sm" />
                            <div className="font-medium text-[#1F2937] leading-snug">{p.name}</div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="text-[#1F2937] font-medium">{p.productGroup || '-'}</div>
                          <div className="text-[12px] text-[#64748B]">{p.productType}</div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap text-[#475569]">{p.unit}</td>
                        <td className="py-2.5 px-3 max-w-[160px] truncate text-[#475569]">
                          {sup?.name || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap">
                          {formatVND(p.sellPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap">
                          {formatNumber(totalQty)}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusTag
                            tone={
                              status === 'in_stock'
                                ? 'success'
                                : status === 'low_stock'
                                ? 'warning'
                                : 'danger'
                            }
                            label={getProductStatusLabel(status)}
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailProduct(p)}
                              className="p-1.5 rounded bg-[#EFF6FF] text-[#2563EB] hover:bg-blue-100"
                              title="Xem chi tiết"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="p-1.5 rounded bg-[#FFFBEB] text-[#D97706] hover:bg-amber-100"
                              title="Chỉnh sửa"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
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
            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[#1F2937]">
                {editingProduct ? 'Cập nhật thông tin sản phẩm' : 'Thêm sản phẩm thiết bị mới'}
              </h3>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="p-1 rounded text-[#64748B] hover:text-[#1F2937]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Mã sản phẩm <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                  {errors.code && <p className="text-[12px] text-[#DC2626] mt-1">{errors.code}</p>}
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Mã SKU <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                  {errors.sku && <p className="text-[12px] text-[#DC2626] mt-1">{errors.sku}</p>}
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Mã vạch (Barcode) <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                  {errors.barcode && <p className="text-[12px] text-[#DC2626] mt-1">{errors.barcode}</p>}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                  Tên sản phẩm <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Camera IP Dome 4MP..."
                  className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
                {errors.name && <p className="text-[12px] text-[#DC2626] mt-1">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Nhóm thiết bị <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    list="product-group-options"
                    value={productGroup}
                    onChange={(e) => setProductGroup(e.target.value)}
                    placeholder="Chọn hoặc nhập nhóm thiết bị..."
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
                  />
                  <datalist id="product-group-options">
                    {productGroups.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                  {errors.productGroup && <p className="text-[12px] text-[#DC2626] mt-1">{errors.productGroup}</p>}
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Loại sản phẩm
                  </label>
                  <input
                    type="text"
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    placeholder="Camera IP / Switch PoE..."
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Đơn vị tính <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                  {errors.unit && <p className="text-[12px] text-[#DC2626] mt-1">{errors.unit}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Nhà cung cấp <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Số lượng tồn kho
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">
                    Mức tồn tối thiểu <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                  {errors.minStock && <p className="text-[12px] text-[#DC2626] mt-1">{errors.minStock}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Giá nhập (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Giá bán (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#1F2937] mb-1.5">
                  Hình ảnh sản phẩm
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] mb-2.5">
                  <ProductThumbnail src={imageUrl} alt={name || 'Ảnh sản phẩm'} size="md" />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Tải ảnh từ máy</span>
                      </button>
                      {!PRESET_IMAGES.some((p) => p.url === imageUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setImageError('');
                            setImageUrl(IMG_IP_CAMERA);
                          }}
                          className="px-2.5 py-1.5 rounded-md border border-[#E2E8F0] bg-white text-[#475569] text-[12px] hover:bg-slate-50 cursor-pointer"
                        >
                          Dùng ảnh mẫu mặc định
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      Hỗ trợ JPG, PNG, WEBP (tối đa 5MB), tự động tối ưu kích thước khi lưu vào SQL Server.
                    </p>
                    {imageError && <p className="text-[12px] text-[#DC2626]">{imageError}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      key={img.label}
                      type="button"
                      onClick={() => {
                        setImageError('');
                        setImageUrl(img.url);
                      }}
                      className={`px-2.5 py-1.5 rounded border text-[12px] flex items-center gap-2 cursor-pointer ${
                        imageUrl === img.url
                          ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8] font-medium'
                          : 'border-[#E2E8F0] bg-white text-[#475569]'
                      }`}
                    >
                      <img src={img.url} alt={img.label} className="w-5 h-5 rounded object-cover" />
                      <span>{img.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#1F2937] mb-1">Mô tả kỹ thuật</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#E2E8F0] bg-white text-[#475569] text-[14px] font-medium hover:bg-[#F8FAFC]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium"
                >
                  Lưu sản phẩm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[#1F2937]">Chi tiết thiết bị & Tem mã vạch</h3>
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="p-1 rounded text-[#64748B] hover:text-[#1F2937]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <ProductThumbnail src={detailProduct.imageUrl} alt={detailProduct.name} size="lg" />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-[12px] font-mono text-[#2563EB]">
                    {detailProduct.code} · {detailProduct.sku}
                  </div>
                  <h4 className="text-[17px] font-bold text-[#1F2937]">{detailProduct.name}</h4>
                  <div className="text-[13px] text-[#64748B]">
                    {detailProduct.productGroup} · {detailProduct.productType}
                  </div>
                  <div className="pt-1">
                    <BarcodeSvg code={detailProduct.barcode} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[13px]">
                <div>
                  <div className="text-[#64748B] text-[12px]">Giá nhập</div>
                  <div className="font-mono font-semibold text-[#1F2937] mt-0.5">
                    {formatVND(detailProduct.costPrice)}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[12px]">Giá bán</div>
                  <div className="font-mono font-semibold text-[#2563EB] mt-0.5">
                    {formatVND(detailProduct.sellPrice)}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[12px]">Tồn kho / Tối thiểu</div>
                  <div className="font-mono font-semibold text-[#1F2937] mt-0.5">
                    {formatNumber(getTotalStock(detailProduct))} / {formatNumber(detailProduct.minStock)} {detailProduct.unit}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[13px] font-semibold text-[#1F2937] mb-1">Nhà cung cấp</div>
                <div className="text-[13px] text-[#475569]">
                  {suppliers.find((s) => s.id === detailProduct.supplierId)?.name || '-'}
                </div>
              </div>

              {detailProduct.description && (
                <div>
                  <div className="text-[13px] font-semibold text-[#1F2937] mb-1">Mô tả thông số</div>
                  <p className="text-[13px] text-[#475569] leading-relaxed">{detailProduct.description}</p>
                </div>
              )}
            </div>
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] bg-white text-[#1F2937] text-[13px] font-medium hover:bg-slate-50"
              >
                <Printer className="w-4 h-4" />
                <span>In tem mã vạch</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailProduct(null)}
                className="px-4 py-2 rounded-md bg-[#2563EB] text-white text-[13px] font-medium hover:bg-blue-700"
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