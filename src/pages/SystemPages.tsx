import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { Employee, EmployeeRole, PermissionKey } from '../types/erp';
import {
  ALL_PERMISSION_KEYS,
  getPermissionLabel,
  PERMISSION_DEFINITIONS,
  ROLE_DEFAULT_PERMISSIONS,
} from '../utils/format';
import { Pagination, StatusTag, UserAvatar } from '../components/common/UiPrimitives';

function PermissionCheckboxes({
  selected,
  onChange,
  disabled = false,
}: {
  selected: PermissionKey[];
  onChange: (next: PermissionKey[]) => void;
  disabled?: boolean;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, typeof PERMISSION_DEFINITIONS>();
    for (const def of PERMISSION_DEFINITIONS) {
      const list = map.get(def.group) || [];
      list.push(def);
      map.set(def.group, list);
    }
    return Array.from(map.entries());
  }, []);

  const toggleKey = (key: PermissionKey) => {
    if (disabled) return;
    if (selected.includes(key)) {
      onChange(selected.filter((k) => k !== key));
    } else {
      onChange([...selected, key]);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[12px] text-[#64748B]">
          Đã chọn <strong className="text-[#1F2937]">{selected.length}</strong> / {ALL_PERMISSION_KEYS.length} chức năng
        </span>
        {!disabled && (
          <div className="flex items-center gap-2 text-[12px]">
            <button
              type="button"
              onClick={() => onChange(ALL_PERMISSION_KEYS)}
              className="text-[#2563EB] hover:underline"
            >
              Chọn tất cả
            </button>
            <span className="text-[#E2E8F0]">|</span>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[#64748B] hover:underline"
            >
              Bỏ chọn
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {groups.map(([groupName, items]) => (
          <div key={groupName} className="p-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
            <div className="text-[12px] font-semibold text-[#1E3A5F]">{groupName}</div>
            <div className="space-y-1.5">
              {items.map((item) => {
                const checked = selected.includes(item.key);
                return (
                  <label
                    key={item.key}
                    className={`flex items-center gap-2 text-[12px] text-[#1F2937] ${
                      disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={checked}
                      onChange={() => toggleKey(item.key)}
                      className="w-3.5 h-3.5 rounded border-[#E2E8F0] text-[#2563EB]"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmployeesPage() {
  const {
    employees,
    currentUser,
    saveEmployee,
    updateEmployeePermissions,
    toggleEmployeeLock,
    deleteEmployee,
    askConfirm,
  } = useErp();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('123');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<EmployeeRole>('Thủ kho');
  const [permissions, setPermissions] = useState<PermissionKey[]>(ROLE_DEFAULT_PERMISSIONS['Thủ kho']);
  const [err, setErr] = useState('');

  // Dedicated permission modal
  const [permTarget, setPermTarget] = useState<Employee | null>(null);
  const [permDraft, setPermDraft] = useState<PermissionKey[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter(
      (e) =>
        !q ||
        e.code.toLowerCase().includes(q) ||
        e.fullName.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q)
    );
  }, [employees, search]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openModal = (emp?: Employee) => {
    setEditing(emp || null);
    setCode(emp?.code || `NV-${String(employees.length + 1).padStart(3, '0')}`);
    setFullName(emp?.fullName || '');
    setUsername(emp?.username || '');
    setPassword(emp ? '' : '123');
    setPhone(emp?.phone || '');
    setEmail(emp?.email || '');
    const nextRole = emp?.role || 'Thủ kho';
    setRole(nextRole);
    setPermissions(emp?.permissions || ROLE_DEFAULT_PERMISSIONS[nextRole]);
    setErr('');
    setModalOpen(true);
  };

  const handleRoleChange = (nextRole: EmployeeRole) => {
    setRole(nextRole);
    setPermissions(ROLE_DEFAULT_PERMISSIONS[nextRole]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !fullName.trim() || !username.trim()) {
      setErr('Vui lòng nhập đầy đủ mã NV, họ tên và tên đăng nhập.');
      return;
    }
    const cleanUsername = username.trim().toLowerCase();
    const duplicateUser = employees.find(
      (emp) => emp.username.toLowerCase() === cleanUsername && emp.id !== editing?.id
    );
    if (duplicateUser) {
      setErr('Tên đăng nhập này đã tồn tại. Vui lòng chọn tên đăng nhập khác.');
      return;
    }
    const isSelfAdmin = Boolean(editing && currentUser?.id === editing.id && editing.role === 'Quản trị viên');
    const finalRole: EmployeeRole = isSelfAdmin ? 'Quản trị viên' : role;
    saveEmployee({
      id: editing?.id,
      code: code.trim().toUpperCase(),
      fullName: fullName.trim(),
      username: cleanUsername,
      password: editing ? password : password || '123',
      phone: phone.trim(),
      email: email.trim(),
      role: finalRole,
      status: editing?.status || 'active',
      avatarUrl: editing?.avatarUrl ?? '',
      permissions: finalRole === 'Quản trị viên' ? ALL_PERMISSION_KEYS : permissions,
    });
    setModalOpen(false);
  };

  const openPermModal = (emp: Employee) => {
    setPermTarget(emp);
    setPermDraft(emp.role === 'Quản trị viên' ? ALL_PERMISSION_KEYS : emp.permissions);
  };

  const savePermModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permTarget) return;
    updateEmployeePermissions(permTarget.id, permDraft);
    setPermTarget(null);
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
            placeholder="Tìm mã NV, họ tên, tên đăng nhập, vai trò..."
            className="w-full pl-9 pr-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
          />
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo tài khoản nhân viên</span>
        </button>
      </div>

      <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] font-semibold text-[#475569]">
                <th className="py-3 px-4">Mã NV</th>
                <th className="py-3 px-4">Họ tên</th>
                <th className="py-3 px-4">Tên đăng nhập</th>
                <th className="py-3 px-4">Liên hệ</th>
                <th className="py-3 px-4">Vai trò</th>
                <th className="py-3 px-4">Phân quyền chức năng</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {paginated.map((e) => (
                <tr key={e.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#2563EB]">{e.code}</td>
                  <td className="py-2.5 px-4 font-medium text-[#1F2937]">{e.fullName}</td>
                  <td className="py-2.5 px-4 font-mono text-[12px] text-[#475569]">{e.username}</td>
                  <td className="py-2.5 px-4">
                    <div className="font-mono text-[12px] tabular-nums">{e.phone || '-'}</div>
                    <div className="text-[12px] text-[#64748B]">{e.email || '-'}</div>
                  </td>
                  <td className="py-2.5 px-4 font-medium text-[#1F2937]">{e.role}</td>
                  <td className="py-2.5 px-4">
                    <div className="text-[12px] text-[#475569] font-mono tabular-nums">
                      {e.role === 'Quản trị viên'
                        ? `Toàn quyền (${ALL_PERMISSION_KEYS.length}/${ALL_PERMISSION_KEYS.length})`
                        : `${e.permissions.length}/${ALL_PERMISSION_KEYS.length} chức năng`}
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <StatusTag
                      tone={e.status === 'active' ? 'success' : 'danger'}
                      label={e.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
                    />
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openPermModal(e)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#EFF6FF] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100"
                        title="Phân quyền chức năng"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Phân quyền</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(e)}
                        className="p-1.5 rounded bg-[#FFFBEB] text-[#D97706] hover:bg-amber-100"
                        title="Chỉnh sửa"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {currentUser?.id !== e.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleEmployeeLock(e.id)}
                            className={`p-1.5 rounded ${
                              e.status === 'active'
                                ? 'bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100'
                                : 'bg-[#F0FDF4] text-[#16A34A] hover:bg-green-100'
                            }`}
                            title={e.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                          >
                            {e.status === 'active' ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm({
                                title: 'Xóa tài khoản nhân viên',
                                message: `Bạn có chắc chắn muốn xóa tài khoản "${e.username}" (${e.fullName}) không?`,
                                confirmLabel: 'Xóa tài khoản',
                                variant: 'danger',
                                onConfirm: () => deleteEmployee(e.id),
                              })
                            }
                            className="p-1.5 rounded bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100"
                            title="Xóa tài khoản"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} />
      </div>

      {/* Add / Edit Employee + Permissions Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="text-[17px] font-semibold">
                {editing ? 'Cập nhật nhân viên & phân quyền' : 'Tạo tài khoản nhân viên mới'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
              {err && <div className="text-[13px] text-[#DC2626] bg-[#FEF2F2] p-2.5 rounded">{err}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Mã nhân viên *</label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">Vai trò *</label>
                  <select
                    value={role}
                    disabled={Boolean(editing && currentUser?.id === editing.id && editing.role === 'Quản trị viên')}
                    onChange={(e) => handleRoleChange(e.target.value as EmployeeRole)}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0] bg-white disabled:bg-[#F8FAFC] disabled:text-[#64748B] disabled:cursor-not-allowed"
                  >
                    <option value="Quản trị viên">Quản trị viên</option>
                    <option value="Thủ kho">Thủ kho</option>
                    <option value="Nhân viên bán hàng">Nhân viên bán hàng</option>
                    <option value="Kế toán">Kế toán</option>
                  </select>
                  {editing && currentUser?.id === editing.id && editing.role === 'Quản trị viên' && (
                    <p className="text-[11px] text-[#64748B] mt-1">
                      Quản trị viên không thể tự đổi vai trò của mình sang vai trò khác.
                    </p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-medium mb-1">Họ và tên *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Tên đăng nhập *</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ví dụ: annv"
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium mb-1">
                    {editing ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editing ? 'Để trống nếu giữ nguyên mật khẩu cũ' : 'Nhập mật khẩu'}
                    className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
                  />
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
              </div>

              <div className="pt-2 border-t border-[#E2E8F0]">
                <div className="text-[13px] font-semibold text-[#1F2937] mb-2">
                  Phân quyền chức năng truy cập
                </div>
                <PermissionCheckboxes
                  selected={role === 'Quản trị viên' ? ALL_PERMISSION_KEYS : permissions}
                  onChange={setPermissions}
                  disabled={role === 'Quản trị viên'}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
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
                  {editing ? 'Lưu thay đổi' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Permissions Modal */}
      {permTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg border border-[#E2E8F0] shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-[17px] font-semibold text-[#1F2937]">
                  Phân quyền chức năng — {permTarget.fullName}
                </h3>
                <div className="text-[12px] text-[#64748B]">
                  {permTarget.code} · Tài khoản: {permTarget.username} · Vai trò: {permTarget.role}
                </div>
              </div>
              <button type="button" onClick={() => setPermTarget(null)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={savePermModal} className="p-5 overflow-y-auto space-y-4">
              {permTarget.role === 'Quản trị viên' && (
                <div className="p-3 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[13px]">
                  Tài khoản Quản trị viên luôn có toàn quyền truy cập tất cả các chức năng của hệ thống.
                </div>
              )}
              <PermissionCheckboxes
                selected={permDraft}
                onChange={setPermDraft}
                disabled={permTarget.role === 'Quản trị viên'}
              />
              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setPermTarget(null)}
                  className="px-4 py-2 rounded-md border border-[#E2E8F0] text-[#475569] text-[14px]"
                >
                  Đóng
                </button>
                {permTarget.role !== 'Quản trị viên' && (
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-[#2563EB] text-white text-[14px] font-medium"
                  >
                    Lưu phân quyền
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AccountPage() {
  const { currentUser, changePassword, updateMyAvatar } = useErp();
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [err, setErr] = useState('');
  const [avatarErr, setAvatarErr] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!currentUser) return null;

  const grantedKeys =
    currentUser.role === 'Quản trị viên' ? ALL_PERMISSION_KEYS : currentUser.permissions;

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarErr('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarErr('Vui lòng chọn tệp hình ảnh hợp lệ (JPG, PNG, WEBP...).');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarErr('Dung lượng ảnh tối đa 2MB để đảm bảo lưu trữ ổn định.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateMyAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!curPwd || !newPwd) {
      setErr('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setErr('Xác nhận mật khẩu mới không khớp.');
      return;
    }
    const res = await changePassword(curPwd, newPwd);
    if (!res.ok) {
      setErr(res.error || 'Đổi mật khẩu thất bại.');
      return;
    }
    setCurPwd('');
    setNewPwd('');
    setConfirmPwd('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-[#E2E8F0] pb-4">
          <UserAvatar
            src={currentUser.avatarUrl}
            alt={currentUser.fullName}
            size="lg"
          />
          <div className="flex-1 min-w-0">
            <h2 className="text-[18px] font-bold text-[#1F2937]">{currentUser.fullName}</h2>
            <div className="text-[13px] text-[#2563EB] font-medium">{currentUser.role}</div>
            <div className="text-[12px] text-[#64748B] font-mono mt-0.5">
              Mã NV: {currentUser.code} · Tài khoản: {currentUser.username}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] text-[12px] font-medium hover:bg-blue-100 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Tải ảnh đại diện</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAvatarErr('');
                  updateMyAvatar('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E8F0] bg-white text-[#475569] text-[12px] font-medium hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                <span>Biểu tượng mặc định</span>
              </button>
            </div>
            {avatarErr && (
              <div className="mt-2 text-[12px] text-[#DC2626]">{avatarErr}</div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <div>
            <div className="text-[#64748B] text-[12px]">Email công ty</div>
            <div className="font-medium text-[#1F2937] mt-0.5">{currentUser.email || '-'}</div>
          </div>
          <div>
            <div className="text-[#64748B] text-[12px]">Số điện thoại</div>
            <div className="font-mono font-medium text-[#1F2937] mt-0.5">{currentUser.phone || '-'}</div>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[13px] font-semibold text-[#1F2937] mb-2 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>Chức năng được phép truy cập ({grantedKeys.length})</span>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px] text-[#475569]">
            {grantedKeys.map((perm) => (
              <li key={perm} className="flex items-center gap-1.5">
                <span className="text-[#16A34A]">•</span>
                <span>{getPermissionLabel(perm)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <form onSubmit={handlePasswordSubmit} className="bg-white rounded-lg border border-[#E2E8F0] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <KeyRound className="w-5 h-5 text-[#2563EB]" />
          <h2 className="text-[17px] font-semibold text-[#1F2937]">Đổi mật khẩu đăng nhập</h2>
        </div>

        {err && <div className="p-3 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px]">{err}</div>}

        <div>
          <label className="block text-[13px] font-medium mb-1">Mật khẩu hiện tại *</label>
          <input
            type="password"
            value={curPwd}
            onChange={(e) => setCurPwd(e.target.value)}
            className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
          />
        </div>
        <div>
          <label className="block text-[13px] font-medium mb-1">Mật khẩu mới *</label>
          <input
            type="password"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
          />
        </div>
        <div>
          <label className="block text-[13px] font-medium mb-1">Xác nhận mật khẩu mới *</label>
          <input
            type="password"
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium"
        >
          <Save className="w-4 h-4" />
          <span>Cập nhật mật khẩu</span>
        </button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const { settings, updateSettings, resetDemoData, askConfirm } = useErp();
  const [form, setForm] = useState(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <form onSubmit={handleSave} className="bg-white rounded-lg border border-[#E2E8F0] p-6 space-y-4">
        <div className="border-b border-[#E2E8F0] pb-3">
          <h2 className="text-[17px] font-semibold text-[#1F2937]">Thông tin doanh nghiệp & cấu hình kho</h2>
          <p className="text-[12px] text-[#64748B]">
            Thông tin này hiển thị trên hóa đơn bán hàng và ngưỡng cảnh báo tồn kho mặc định.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-[13px] font-medium mb-1">Tên công ty đầy đủ</label>
            <input
              type="text"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1">Tên viết tắt</label>
            <input
              type="text"
              value={form.shortName}
              onChange={(e) => setForm({ ...form, shortName: e.target.value })}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1">Mã số thuế</label>
            <input
              type="text"
              value={form.taxCode}
              onChange={(e) => setForm({ ...form, taxCode: e.target.value })}
              className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1">Điện thoại</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[13px] font-medium mb-1">Địa chỉ trụ sở</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-[13px] rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1">Mức tồn tối thiểu mặc định</label>
            <input
              type="number"
              min={1}
              value={form.defaultMinStock}
              onChange={(e) => setForm({ ...form, defaultMinStock: Math.max(1, Number(e.target.value)) })}
              className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1">Thuế VAT mặc định (%)</label>
            <input
              type="number"
              min={0}
              value={form.vatDefault}
              onChange={(e) => setForm({ ...form, vatDefault: Math.max(0, Number(e.target.value)) })}
              className="w-full px-3 py-2 text-[13px] font-mono rounded-md border border-[#E2E8F0]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-medium"
          >
            <Save className="w-4 h-4" />
            <span>Lưu cài đặt</span>
          </button>
        </div>
      </form>

      <div className="bg-white rounded-lg border border-[#E2E8F0] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[#1F2937]">Khôi phục dữ liệu mẫu ban đầu</h3>
          <p className="text-[13px] text-[#64748B] mt-0.5">
            Đưa toàn bộ sản phẩm, đơn hàng, phiếu nhập/xuất về trạng thái mẫu khởi tạo ban đầu.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            askConfirm({
              title: 'Khôi phục dữ liệu mẫu',
              message: 'Toàn bộ thay đổi hiện tại sẽ được thay bằng bộ dữ liệu mẫu ban đầu. Tiếp tục?',
              confirmLabel: 'Khôi phục ngay',
              variant: 'danger',
              onConfirm: resetDemoData,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] text-[13px] font-medium hover:bg-red-100 whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Khôi phục dữ liệu mẫu</span>
        </button>
      </div>
    </div>
  );
}