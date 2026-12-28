import React from 'react';
import { ChevronDown } from 'lucide-react';
import CommonLoadingBar from './CommonLoadingBar';

export interface FormField {
  name: string;
  label: string;
  type?:
    | 'text'
    | 'email'
    | 'password'
    | 'number'
    | 'tel'
    | 'time'
    | 'date'
    | 'select'
    | 'radio'
    | 'checkbox'
    | 'textarea'
    | 'file'
    | 'custom';
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  options?: { value: string | number; label: string }[];
  rows?: number;
  accept?: string;
  colSpan?: 1 | 2;
  renderCustom?: (
    formData: Record<string, any>,
    onChange: (fieldName: string, value: any) => void
  ) => React.ReactNode;
}

export interface CommonFormProps {
  title?: string;
  subtitle?: string;
  fields: FormField[];
  formData: Record<string, any>;
  onChange: (fieldName: string, value: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitText?: string;
  isLoading?: boolean;
  error?: string | null;
  errors?: Record<string, string>;
  theme?: 'dark' | 'light';
  gridCols?: 1 | 2;
  children?: React.ReactNode;
  onCancel?: () => void;
  cancelText?: string;
}

export const CommonForm: React.FC<CommonFormProps> = ({
  title,
  subtitle,
  fields,
  formData,
  onChange,
  onSubmit,
  submitText = 'Submit',
  isLoading = false,
  error = null,
  errors = {},
  theme = 'light',
  gridCols = 1,
  children,
  onCancel,
  cancelText = 'Cancel',
}) => {
  const isLight = theme === 'light';

  // Base styling for form controls
  const inputClass = `w-full rounded-[8px] border text-[14px] font-normal transition-all duration-[180ms] focus:outline-none focus:ring-2 ${
    isLight
      ? 'py-2 bg-[#F8FAFC] border-[#E5E7EB] text-[#111827] placeholder-[#64748B] focus:bg-white focus:ring-[#4F46E5]/15 focus:border-[#4F46E5]'
      : 'h-[42px] bg-[#18181B] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] placeholder-[#909099] focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]'
  }`;

  const labelColor = isLight ? 'text-slate-700' : 'text-[#E4E4E7]';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(e);
  };

  const renderField = (field: FormField) => {
    switch (field.type) {
      case 'custom':
        return field.renderCustom ? field.renderCustom(formData, onChange) : null;

      case 'textarea':
        return (
          <textarea
            id={field.name}
            name={field.name}
            value={formData[field.name] ?? ''}
            onChange={(e) => onChange(field.name, e.target.value)}
            required={field.required}
            placeholder={field.placeholder}
            rows={field.rows || 3}
            className={`${inputClass} ${isLight ? 'px-3.5' : '!h-auto py-2.5 px-3.5'} resize-none`}
          />
        );

      case 'file':
        return (
          <input
            id={field.name}
            type="file"
            accept={field.accept || 'image/*'}
            onChange={(e) => onChange(field.name, e.target.files?.[0] || null)}
            className={`w-full text-[13px] cursor-pointer ${
              isLight
                ? 'text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-500/10 file:text-emerald-500 hover:file:bg-emerald-500/20'
                : 'text-[#A1A1AA] file:mr-3 file:py-2 file:px-4 file:rounded-[8px] file:border file:border-[rgba(139,92,246,0.25)] file:text-[13px] file:font-medium file:bg-[rgba(139,92,246,0.12)] file:text-[#A78BFA] hover:file:bg-[rgba(139,92,246,0.2)]'
            }`}
          />
        );

      case 'select':
        return (
          <div className="relative">
            {field.icon && (
              <span className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${isLight ? 'text-slate-400' : 'text-[#909099]'}`}>
                {field.icon}
              </span>
            )}
            <select
              id={field.name}
              name={field.name}
              value={formData[field.name] ?? ''}
              onChange={(e) => onChange(field.name, e.target.value)}
              required={field.required}
              disabled={field.disabled}
              className={`${inputClass} ${field.icon ? 'pl-10' : 'pl-3.5'} pr-10 appearance-none ${
                field.disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
              }`}
            >
              <option value="" disabled className={isLight ? 'bg-white text-slate-400' : 'bg-[#1C1C1F] text-[#909099]'}>
                {field.placeholder || 'Select an option'}
              </option>
              {field.options?.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className={isLight ? 'bg-white text-slate-800' : 'bg-[#1C1C1F] text-[#FAFAFA]'}
                >
                  {opt.label}
                </option>
              ))}
            </select>
            <span className={`absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none ${isLight ? 'text-slate-400' : 'text-[#909099]'}`}>
              <ChevronDown className="w-4 h-4" />
            </span>
          </div>
        );

      case 'radio':
        return (
          <div className="flex flex-wrap gap-4 mt-1.5">
            {field.options?.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={field.name}
                  value={opt.value}
                  checked={String(formData[field.name]) === String(opt.value)}
                  onChange={(e) => onChange(field.name, e.target.value)}
                  required={field.required}
                  className={`w-4 h-4 cursor-pointer ${isLight ? 'text-emerald-600 focus:ring-emerald-500' : 'accent-[#7C3AED] focus:ring-[#8B5CF6]'}`}
                />
                <span className={`text-[13px] font-medium ${labelColor}`}>{opt.label}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <label className="flex items-center gap-2 cursor-pointer mt-1">
            <input
              type="checkbox"
              id={field.name}
              name={field.name}
              checked={Boolean(formData[field.name])}
              onChange={(e) => onChange(field.name, e.target.checked)}
              required={field.required}
              className={`w-4 h-4 rounded cursor-pointer ${isLight ? 'text-emerald-600 focus:ring-emerald-500' : 'accent-[#7C3AED] focus:ring-[#8B5CF6]'}`}
            />
            <span className={`text-[13px] font-medium ${labelColor}`}>{field.label}</span>
          </label>
        );

      default:
        return (
          <div className="relative">
            {field.icon && (
              <span className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${isLight ? 'text-slate-400' : 'text-[#909099]'}`}>
                {field.icon}
              </span>
            )}
            <input
              id={field.name}
              type={field.type || 'text'}
              name={field.name}
              value={formData[field.name] ?? ''}
              onChange={(e) => onChange(field.name, e.target.value)}
              required={field.required}
              placeholder={field.placeholder}
              className={`${inputClass} ${field.icon ? 'pl-10' : 'pl-3.5'} pr-3.5`}
            />
          </div>
        );
    }
  };

  return (
    <div className={`w-full ${isLight ? 'text-slate-800' : 'text-[#D4D4D8]'}`}>
      {(title || subtitle) && (
        <div className="mb-5">
          {title && (
            <h2 className={`text-[18px] font-semibold tracking-[-0.015em] mb-1 ${isLight ? 'text-slate-900' : 'text-[#FAFAFA]'}`}>
              {title}
            </h2>
          )}
          {subtitle && <p className={`text-[13px] leading-relaxed ${isLight ? 'text-slate-400' : 'text-[#909099]'}`}>{subtitle}</p>}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div className={`p-3 rounded-[8px] text-[13px] font-medium border ${
            isLight
              ? 'bg-rose-500/10 border-rose-500/20 text-rose-500'
              : 'bg-[#F87171]/10 border-[#F87171]/25 text-[#F87171]'
          }`}>
            {error}
          </div>
        )}

        <div className={gridCols === 2 ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'space-y-4'}>
          {fields.map((field) => (
            <div
              key={field.name}
              className={`${field.colSpan === 2 && gridCols === 2 ? 'sm:col-span-2' : ''} ${
                field.type !== 'checkbox' ? 'space-y-2' : ''
              }`}
            >
              {field.type !== 'checkbox' && (
                <label htmlFor={field.name} className={`text-[13px] font-medium block ${labelColor}`}>
                  {field.label} {field.required && <span className={isLight ? 'text-rose-500' : 'text-[#F87171]'}>*</span>}
                </label>
              )}
              {renderField(field)}
              {errors[field.name] && (
                <p className={`text-[11px] font-medium ${isLight ? 'text-rose-600' : 'text-[#F87171]'}`}>
                  {errors[field.name]}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Optional custom children */}
        {children && <div className="pt-1">{children}</div>}

        {/* Action buttons */}
        <div className={`pt-4 border-t flex items-center justify-end gap-3 ${isLight ? 'border-slate-100' : 'border-[#27272A]'}`}>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={`h-10 px-4 rounded-[8px] font-medium text-[14px] transition-colors duration-[180ms] cursor-pointer ${
                isLight
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  : 'bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] text-[#FAFAFA]'
              }`}
            >
              {cancelText}
            </button>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className={`h-10 flex items-center justify-center px-4 rounded-[8px] text-[14px] font-medium text-white transition-colors duration-[180ms] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
              isLight
                ? 'bg-[#4F46E5] hover:bg-indigo-700 shadow-xs'
                : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
            }`}
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <CommonLoadingBar size="w-4 h-4" />
                <span>Saving...</span>
              </div>
            ) : (
              submitText
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CommonForm;
