import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
  badgeColor?: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface CustomSelectProps<T extends string | number = string> {
  value: T;
  onChange: (value: T) => void;
  options: (SelectOption<T> | { value: T; label: string; badgeColor?: string })[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  dropdownClassName?: string;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const SEVERITY_DOT: Record<string, string> = {
  admin: 'bg-zinc-400',
  small: 'bg-emerald-400',
  medium: 'bg-amber-400',
  heavy: 'bg-orange-400',
  especially: 'bg-rose-400'
};

export function CustomSelect<T extends string | number = string>({
  value,
  onChange,
  options,
  placeholder = 'Выберите...',
  className = '',
  buttonClassName = '',
  dropdownClassName = '',
  disabled = false,
  size = 'sm',
  label
}: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; placeAbove: boolean } | null>(null);

  const selectedOption = options.find(opt => String(opt.value) === String(value));
  const dotClass = SEVERITY_DOT[String(value)];

  const updateCoords = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const placeAbove = spaceBelow < 240 && rect.top > 240;

    setCoords({
      top: placeAbove ? rect.top : rect.bottom,
      left: rect.left,
      width: Math.max(rect.width, 220),
      placeAbove
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updateCoords();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        buttonRef.current && !buttonRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('scroll', updateCoords, true);
    window.addEventListener('resize', updateCoords);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', updateCoords, true);
      window.removeEventListener('resize', updateCoords);
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updateCoords]);

  const sizeClasses = {
    sm: 'px-2.5 py-1.5 text-[13px] min-h-[34px]',
    md: 'px-3 py-2 text-sm min-h-[40px]',
    lg: 'px-3.5 py-2.5 text-base min-h-[46px]'
  };

  return (
    <div className={`relative inline-block w-full ${className}`}>
      {label && (
        <label className="text-xs font-medium text-zinc-400 block mb-1.5">
          {label}
        </label>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`w-full flex items-center justify-between gap-2 rounded-lg border text-left transition-colors duration-100 cursor-pointer ${
          sizeClasses[size]
        } ${
          isOpen
            ? 'bg-[#181A1F] border-emerald-500/60 text-zinc-100'
            : 'bg-transparent border-transparent hover:bg-white/[0.03] hover:border-white/[0.08] text-zinc-200'
        } ${disabled ? 'opacity-40 cursor-not-allowed' : ''} ${buttonClassName}`}
      >
        <span className="truncate flex items-center gap-2 font-medium">
          {dotClass && <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />}
          <span className={selectedOption?.value ? 'text-zinc-100' : 'text-zinc-500'}>
            {selectedOption?.value ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-500 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-zinc-300' : ''
          }`}
        />
      </button>

      {isOpen && coords && createPortal(
        <div
          ref={dropdownRef}
          role="listbox"
          style={{
            position: 'fixed',
            top: coords.placeAbove ? 'auto' : `${coords.top + 4}px`,
            bottom: coords.placeAbove ? `${window.innerHeight - coords.top + 4}px` : 'auto',
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            zIndex: 999999,
          }}
          className={`animate-wb-pop max-h-72 overflow-y-auto bg-[#16181D] border border-white/[0.1] rounded-xl shadow-2xl shadow-black/80 p-1 space-y-0.5 ${dropdownClassName}`}
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-zinc-500 text-center">
              Нет вариантов
            </div>
          ) : (
            options.map(option => {
              const isSelected = String(option.value) === String(value);
              const isDisabled = 'disabled' in option && option.disabled;
              const optDot = SEVERITY_DOT[String(option.value)];

              return (
                <button
                  key={String(option.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={isDisabled}
                  onClick={() => {
                    if (isDisabled) return;
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 text-[13px] text-left rounded-lg transition-colors duration-75 cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.08] text-white font-semibold'
                      : 'text-zinc-300 hover:bg-white/[0.05] hover:text-white'
                  } ${isDisabled ? 'opacity-30 cursor-not-allowed' : ''}`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {optDot && <span className={`w-2 h-2 rounded-full shrink-0 ${optDot}`} />}
                    <span className="truncate">{option.label}</span>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </button>
              );
            })
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
