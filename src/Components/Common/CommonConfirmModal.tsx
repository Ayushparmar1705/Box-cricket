import type { FC, ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Trash2, Undo } from 'lucide-react';
import CommonModal from './CommonModal';

export interface CommonConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  message?: ReactNode;
  itemName?: string;
  type?: 'delete' | 'restore' | 'activate' | 'deactivate' | 'warning';
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  theme?: 'dark' | 'light';
}

export const CommonConfirmModal: FC<CommonConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  itemName,
  type = 'delete',
  confirmText,
  cancelText = 'Cancel',
  isLoading = false,
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const isPositive = type === 'restore' || type === 'activate';

  const defaultTitle =
    title ||
    (type === 'delete'
      ? 'Confirm Deletion'
      : type === 'deactivate'
      ? 'Confirm Deactivation'
      : type === 'activate'
      ? 'Confirm Activation'
      : type === 'restore'
      ? 'Confirm Restoration'
      : 'Confirm Action');

  const defaultConfirmText =
    confirmText ||
    (type === 'delete'
      ? 'Delete'
      : type === 'deactivate'
      ? 'Deactivate'
      : type === 'activate'
      ? 'Activate'
      : type === 'restore'
      ? 'Restore'
      : 'Confirm');

  return (
    <CommonModal
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onClose}
      maxWidth="sm"
      theme={theme}
      showCloseButton={!isLoading}
    >
      <div className="text-center">
        {/* Status Icon */}
        <div
          className={`w-12 h-12 rounded-[12px] flex items-center justify-center mx-auto mb-4 border transition-all ${
            isPositive
              ? isLight
                ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                : 'bg-[#34D399]/10 border-[#34D399]/25 text-[#34D399]'
              : isLight
              ? 'bg-rose-50 border-rose-200 text-rose-600'
              : 'bg-[#F87171]/10 border-[#F87171]/25 text-[#F87171]'
          }`}
        >
          {isPositive ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}
        </div>

        {/* Title */}
        <h3 className={`text-[16px] font-semibold tracking-[-0.01em] mb-1.5 ${isLight ? 'text-slate-900' : 'text-[#FAFAFA]'}`}>
          {defaultTitle}
        </h3>

        {/* Message */}
        <div className={`text-[14px] mb-6 leading-relaxed ${isLight ? 'text-slate-500' : 'text-[#A1A1AA]'}`}>
          {message ? (
            message
          ) : (
            <p>
              Are you sure you want to <span className="font-medium">{type}</span>{' '}
              {itemName && (
                <span className={`font-semibold ${isLight ? 'text-slate-900' : 'text-[#FAFAFA]'}`}>
                  "{itemName}"
                </span>
              )}
              ?
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className={`flex-1 h-10 rounded-[8px] font-medium text-[14px] transition-colors duration-[180ms] cursor-pointer border ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                : 'bg-[#27272A] hover:bg-[#323236] text-[#FAFAFA] border-[#3F3F46]'
            }`}
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 h-10 rounded-[8px] font-medium text-[14px] transition-colors duration-[180ms] cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 text-white ${
              isPositive
                ? isLight
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                  : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                : isLight
                ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/20'
                : 'bg-[#B91C1C] hover:bg-[#991B1B]'
            }`}
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isPositive ? (
              <>
                <Undo size={15} />
                <span>{defaultConfirmText}</span>
              </>
            ) : (
              <>
                <Trash2 size={15} />
                <span>{defaultConfirmText}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </CommonModal>
  );
};

export default CommonConfirmModal;
