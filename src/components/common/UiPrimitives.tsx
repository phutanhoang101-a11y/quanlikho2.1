import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Package,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { IMG_COMPANY_LOGO } from '../../data/seedData';
import { generateBarcodeBars } from '../../utils/format';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div className="w-9 h-10 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
        <img
          src={IMG_COMPANY_LOGO}
          alt="Logo Công ty Khánh Linh"
          className="w-full h-full object-contain"
        />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="text-[13px] font-bold tracking-tight text-white leading-tight whitespace-nowrap">
            KHÁNH LINH
          </div>
          <div className="text-[11px] font-medium text-blue-200/90 leading-tight whitespace-nowrap">
            QUẢN LÝ KHO THIẾT BỊ
          </div>
        </div>
      )}
    </div>
  );
}

export function UserAvatar({
  src,
  alt,
  size = 'sm',
}: {
  src?: string;
  alt: string;
  size?: 'sm' | 'lg';
}) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  const dim = size === 'lg' ? 'w-16 h-16 rounded-lg' : 'w-8 h-8 rounded';

  if (!src || errored) {
    return (
      <div
        className={`${dim} bg-[#EFF6FF] border border-[#E2E8F0] flex items-center justify-center text-[#2563EB] shrink-0`}
        aria-label={alt}
      >
        <User className={size === 'lg' ? 'w-7 h-7' : 'w-4 h-4'} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`${dim} object-cover border border-[#E2E8F0] bg-white shrink-0`}
    />
  );
}

export function StatusTag({
  tone,
  label,
}: {
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  label: string;
}) {
  const styles: Record<typeof tone, string> = {
    success: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    info: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
    neutral: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]',
  };

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
      ? AlertTriangle
      : tone === 'danger'
      ? XCircle
      : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[12px] font-medium rounded border whitespace-nowrap shrink-0 ${styles[tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function ProductThumbnail({
  src,
  alt,
  size = 'sm',
}: {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  const dim =
    size === 'lg' ? 'w-24 h-24 rounded-lg' : size === 'md' ? 'w-14 h-14 rounded-md' : 'w-10 h-10 rounded';

  if (!src || errored) {
    return (
      <div
        className={`${dim} bg-[#EFF6FF] border border-[#E2E8F0] flex items-center justify-center text-[#2563EB] shrink-0`}
        aria-label={alt}
      >
        <Package className={size === 'lg' ? 'w-8 h-8' : 'w-5 h-5'} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`${dim} object-cover border border-[#E2E8F0] bg-white shrink-0`}
    />
  );
}

export function BarcodeSvg({ code, compact = false }: { code: string; compact?: boolean }) {
  const bars = generateBarcodeBars(code);
  let x = 0;
  const rects: { x: number; w: number }[] = [];
  bars.forEach((width, idx) => {
    if (idx % 2 === 0) {
      rects.push({ x, w: width });
    }
    x += width;
  });

  return (
    <div className="inline-flex flex-col items-center bg-white px-2 py-1 border border-[#E2E8F0] rounded">
      <svg
        viewBox={`0 0 ${x} ${compact ? 22 : 34}`}
        className={compact ? 'w-24 h-5' : 'w-44 h-9'}
        aria-label={`Mã vạch ${code}`}
      >
        {rects.map((r, i) => (
          <rect key={i} x={r.x} y={0} width={r.w} height={compact ? 22 : 34} fill="#1F2937" />
        ))}
      </svg>
      <span className={`font-mono tabular-nums text-[#1F2937] ${compact ? 'text-[10px]' : 'text-[11px] mt-0.5'}`}>
        {code}
      </span>
    </div>
  );
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}: {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-[#E2E8F0] bg-white text-[13px] text-[#64748B]">
      <div className="tabular-nums">
        Hiển thị <span className="font-semibold text-[#1F2937]">{start}</span>–
        <span className="font-semibold text-[#1F2937]">{end}</span> trong tổng số{' '}
        <span className="font-semibold text-[#1F2937]">{totalItems}</span> bản ghi
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E2E8F0] bg-white text-[#1F2937] hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Trước</span>
        </button>
        <span className="px-2.5 py-1.5 font-medium text-[#1F2937] tabular-nums whitespace-nowrap">
          Trang {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#E2E8F0] bg-white text-[#1F2937] hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
        >
          <span>Sau</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-12 px-6 text-center bg-white">
      <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
        <Package className="w-6 h-6" />
      </div>
      <h4 className="text-[15px] font-semibold text-[#1F2937]">{title}</h4>
      <p className="text-[13px] text-[#64748B] mt-1 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] text-white text-[14px] font-medium hover:bg-blue-700 transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ConfirmModal() {
  const { confirmState, closeConfirm } = useErp();
  if (!confirmState.isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white border border-[#E2E8F0] shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0]">
          <h3 className="text-[16px] font-semibold text-[#1F2937]">{confirmState.title}</h3>
          <button
            type="button"
            onClick={closeConfirm}
            className="text-[#64748B] hover:text-[#1F2937] p-1 rounded"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4 text-[14px] text-[#475569] leading-relaxed">
          {confirmState.message}
        </div>
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={closeConfirm}
            className="px-4 py-2 rounded-md border border-[#E2E8F0] bg-white text-[#475569] text-[14px] font-medium hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              confirmState.onConfirm();
              closeConfirm();
            }}
            className={`px-4 py-2 rounded-md text-white text-[14px] font-medium transition-colors ${
              confirmState.variant === 'danger'
                ? 'bg-[#DC2626] hover:bg-red-700'
                : 'bg-[#2563EB] hover:bg-blue-700'
            }`}
          >
            {confirmState.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, removeToast } = useErp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => {
        const colors =
          t.type === 'success'
            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
            : t.type === 'error'
            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
            : t.type === 'warning'
            ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
            : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-lg border shadow-sm text-[13px] font-medium ${colors}`}
          >
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="opacity-70 hover:opacity-100 shrink-0"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}