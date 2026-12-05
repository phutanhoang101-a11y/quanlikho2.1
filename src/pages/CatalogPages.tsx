import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { Supplier } from '../types/erp';
import { EmptyState, Pagination, StatusTag } from '../components/common/UiPrimitives';

export function SuppliersPage() {
  const { suppliers, saveSupplier, deleteSupplier, askConfirm } = useErp();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [err, setErr] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter(
      (s) =>
        !q ||
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.contactName.toLowerCase().includes(q) ||
        s.phone.includes(q)
    );
  }, [suppliers, search]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openModal = (sup?: Supplier) => {
    setEditing(sup || null);
    setCode(sup?.code || `NCC-${String(suppliers.length + 1).padStart(3, '0')}`);
    setName(sup?.name || '');
    setContactName(sup?.contactName || '');
    setPhone(sup?.phone || '');
    setEmail(sup?.email || '');
    setAddress(sup?.address || '');
    setStatus(sup?.status || 'active');
    setErr('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !phone.trim()) {
      setErr('Vui lòng nhập đầy đủ mã, tên nhà cung cấp và số điện thoại.');
      return;
    }
    saveSupplier({
      id: editing?.id,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      status,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative max-w-sm w-full">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm mã NCC, tên NCC, người liên hệ, SĐT..."
            className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm nhà cung cấp</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="Không tìm thấy nhà cung cấp"
            description="Thêm nhà cung cấp thiết bị để quản lý nguồn nhập hàng và đối chiếu công nợ."
            actionLabel="Thêm nhà cung cấp"
            onAction={() => openModal()}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                    <th className="py-3 px-4">Mã NCC</th>
                    <th className="py-3 px-4">Tên nhà cung cấp</th>
                    <th className="py-3 px-4">Người liên hệ</th>
                    <th className="py-3 px-4">Số điện thoại</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Địa chỉ</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                  {paginated.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#2563EB]">
                        {s.code}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#1F2937]">{s.name}</td>
                      <td className="py-2.5 px-4 text-[#475569]">{s.contactName}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[#1F2937]">{s.phone}</td>
                      <td className="py-2.5 px-4 text-[#475569]">{s.email}</td>
                      <td className="py-2.5 px-4 text-[#64748B] max-w-[200px] truncate">{s.address}</td>
                      <td className="py-2.5 px-4">
                        <StatusTag
                          tone={s.status === 'active' ? 'success' : 'neutral'}
                          label={s.status === 'active' ? 'Đang hợp tác' : 'Ngưng hợp tác'}
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(s)}
                            className="p-1.5 rounded bg-[#FFFBEB] text-[#D97706] hover:bg-amber-100"
                            title="Chỉnh sửa"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm({
                                title: 'Xác nhận xóa nhà cung cấp',
                                message: `Bạn có chắc chắn muốn xóa nhà cung cấp "${s.name}" không?`,
                                confirmLabel: 'Xóa',
                                variant: 'danger',
                                onConfirm: () => deleteSupplier(s.id),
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
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination currentPage={page} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} />
          </>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg bg-white rounded-lg border border-[#E2E8F0] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[#1F2937]">
                {editing ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp mới'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {err && <div className="text-[13px] text-[#DC2626] bg-[#FEF2F2] p-2.5 rounded border border-[#FECACA]">{err}</div>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">
                    Mã NCC <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Trạng thái</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white"
                  >
                    <option value="active">Đang hợp tác</option>
                    <option value="inactive">Ngưng hợp tác</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">
                  Tên nhà cung cấp <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Người liên hệ</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">
                    Số điện thoại <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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
                  Lưu nhà cung cấp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
