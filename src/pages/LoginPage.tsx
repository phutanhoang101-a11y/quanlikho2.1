import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, LogIn, User } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { IMG_COMPANY_LOGO } from '../data/seedData';

export function LoginPage() {
  const { login } = useErp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }
    const res = await login(username, password, remember);
    if (!res.ok) {
      setError(res.error || 'Đăng nhập không thành công.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-[460px] bg-white rounded-lg border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="bg-[#1E3A5F] px-6 py-5 text-white flex items-center gap-4">
          <div className="w-13 h-15 rounded-md bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
            <img
              src={IMG_COMPANY_LOGO}
              alt="Logo Công ty TNHH Thương mại & Phát triển Khánh Linh"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-blue-200 tracking-wide leading-snug">
              CÔNG TY TNHH THƯƠNG MẠI &amp; PHÁT TRIỂN KHÁNH LINH
            </div>
            <h1 className="text-[17px] font-bold tracking-tight mt-0.5 leading-snug">
              HỆ THỐNG QUẢN LÝ KHO THIẾT BỊ
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <h2 className="text-[20px] font-bold text-[#1F2937]">ĐĂNG NHẬP HỆ THỐNG</h2>
            <p className="text-[13px] text-[#64748B] mt-1">
              Nhập tài khoản được quản trị viên cấp để truy cập hệ thống quản lý kho.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px]">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="login-username" className="block text-[13px] font-medium text-[#1F2937] mb-1.5">
              Tên đăng nhập <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập"
                autoComplete="username"
                className="w-full pl-9 pr-3 py-2.5 text-[14px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-[13px] font-medium text-[#1F2937] mb-1.5">
              Mật khẩu <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                className="w-full pl-9 pr-10 py-2.5 text-[14px] rounded-md border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#1F2937]"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-[13px] text-[#475569] cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="w-4 h-4 rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>Ghi nhớ đăng nhập</span>
            </label>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[14px] font-semibold transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập hệ thống</span>
          </button>
        </form>
      </div>
    </div>
  );
}
