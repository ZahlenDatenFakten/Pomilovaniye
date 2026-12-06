import React, { useEffect, useRef } from 'react';
import { AlertTriangle, Trash2, Check, X, Info } from 'lucide-react';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info' | 'emerald';
  badge?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const InAppConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmText = 'Подтвердить',
  cancelText = 'Отмена',
  variant = 'danger',
  badge,
  onConfirm,
  onCancel,
}) => {
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const timer = setTimeout(() => confirmBtnRef.current?.focus(), 30);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timer);
    };
  }, [isOpen, onConfirm, onCancel]);

  if (!isOpen) return null;

  const variantStyles = {
    danger: {
      icon: <Trash2 className="w-4 h-4 text-rose-400" />,
      iconBg: 'bg-rose-500/10 border-rose-500/20',
      btnBg: 'bg-rose-600 hover:bg-rose-500 text-white font-semibold',
    },
    warning: {
      icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
      iconBg: 'bg-amber-500/10 border-amber-500/20',
      btnBg: 'bg-amber-500 hover:bg-amber-400 text-amber-950 font-semibold',
    },
    info: {
      icon: <Info className="w-4 h-4 text-zinc-300" />,
      iconBg: 'bg-white/[0.06] border-white/[0.1]',
      btnBg: 'bg-zinc-100 hover:bg-white text-zinc-950 font-semibold',
    },
    emerald: {
      icon: <Check className="w-4 h-4 text-emerald-400" />,
      iconBg: 'bg-emerald-500/10 border-emerald-500/20',
      btnBg: 'bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold',
    }
  }[variant];

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
      <div
        onClick={onCancel}
        className="animate-wb-fade fixed inset-0 bg-black/75"
      />

      <div
        role="dialog"
        aria-modal="true"
        className="animate-wb-pop relative w-full max-w-md bg-[#121417] border border-white/[0.1] rounded-xl shadow-2xl shadow-black/80 p-5 text-left z-10"
      >
        <div className="flex items-start gap-3.5">
          <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${variantStyles.iconBg}`}>
            {variantStyles.icon}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-zinc-100 tracking-tight">
                {title}
              </h3>
              <button
                type="button"
                onClick={onCancel}
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                aria-label="Закрыть"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-1.5 text-[13px] text-zinc-400 leading-relaxed">
              {description}
            </p>

            {badge && (
              <div className="mt-2.5 inline-block px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-zinc-300">
                {badge}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 pt-3.5 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onCancel}
            className="wb-btn-ghost px-3.5 py-2 text-xs font-medium"
          >
            {cancelText}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-xs transition-all cursor-pointer active:scale-[0.97] ${variantStyles.btnBg}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
