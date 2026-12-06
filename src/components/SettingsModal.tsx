import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, SlidersHorizontal, X } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  apiKey: string;
  onApiKeyChange: (val: string) => void;
  manualText: string;
  onManualTextChange: (val: string) => void;
  onParseManualText: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  apiKey,
  onApiKeyChange,
  manualText,
  onManualTextChange,
  onParseManualText,
  onClose,
}) => {
  const [showApiKey, setShowApiKey] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99990] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="animate-wb-fade fixed inset-0 bg-black/75"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-wb-pop relative w-full max-w-lg bg-[#121417] border border-white/[0.1] rounded-xl p-5 space-y-4 z-10 shadow-2xl shadow-black/80"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-zinc-100">Настройки и разбор текста</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400 block">
              Groq Cloud API Key (Llama 3.2 Vision)
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                placeholder="gsk_..."
                value={apiKey}
                onChange={e => onApiKeyChange(e.target.value)}
                className="w-full wb-input px-3 py-2 font-mono text-zinc-200 pr-10 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(prev => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer p-1"
                aria-label={showApiKey ? 'Скрыть ключ' : 'Показать ключ'}
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
            <label className="text-xs font-medium text-zinc-400 block">
              Ручной разбор сырого текста базы данных
            </label>
            <textarea
              rows={4}
              value={manualText}
              onChange={e => onManualTextChange(e.target.value)}
              className="w-full wb-input p-3 font-mono text-xs text-zinc-300 resize-none"
              placeholder="Вставьте сырой текст из database.gov..."
            />
            <button
              type="button"
              onClick={onParseManualText}
              className="wb-btn-ghost w-full py-2 text-xs font-medium text-zinc-200"
            >
              Разобрать текст в таблицу
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
