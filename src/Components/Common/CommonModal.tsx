import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface CommonModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  theme?: 'dark' | 'light';
  showCloseButton?: boolean;
}

const maxWidthMap: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '4xl': 'max-w-4xl',
};

export const CommonModal: React.FC<CommonModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  maxWidth = 'md',
  theme = 'light',
  showCloseButton = true,
}) => {
  const isLight = theme === 'light';

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-[2px] animate-in fade-in duration-150 ${
        isLight ? 'bg-slate-950/70' : 'bg-black/75'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthMap[maxWidth] || 'max-w-md'} rounded-[14px] shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-150 border transition-all ${
          isLight
            ? 'bg-white border-slate-200 text-slate-800'
            : 'bg-[#18181B] border-[#303034] text-[#D4D4D8] shadow-black/70'
        }`}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div
            className={`px-6 py-4 flex items-center justify-between border-b ${
              isLight ? 'border-slate-100' : 'border-[#27272A]'
            }`}
          >
            <div className="flex items-center gap-3">
              {icon && (
                <div
                  className={`w-9 h-9 rounded-[8px] flex items-center justify-center flex-shrink-0 ${
                    isLight
                      ? 'bg-indigo-50 text-[#4F46E5] border border-indigo-100'
                      : 'bg-[rgba(139,92,246,0.12)] text-[#A78BFA] border border-[rgba(139,92,246,0.25)]'
                  }`}
                >
                  {icon}
                </div>
              )}
              <div>
                {title && (
                  <h3
                    className={`text-[16px] font-semibold tracking-[-0.01em] ${
                      isLight ? 'text-slate-900' : 'text-[#FAFAFA]'
                    }`}
                  >
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p
                    className={`text-[12px] mt-0.5 ${
                      isLight ? 'text-slate-500' : 'text-[#909099]'
                    }`}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className={`p-1.5 rounded-[8px] transition-colors duration-[180ms] cursor-pointer ${
                  isLight
                    ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                    : 'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326]'
                }`}
                title="Close"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export default CommonModal;
