import React from 'react';
import { Plus, Filter, ChevronDown, Layers } from 'lucide-react';

export interface NavbarProps {
  pageName: string;
  subtitle?: string;
  buttonText: string;
  onButtonClick: () => void;
  dropdownValue: boolean;
  onDropdownChange: (value: boolean) => void;
  showDropdown?: boolean;
  showButton?: boolean;
  icon?: React.ReactNode;
  theme?: 'dark' | 'light';
}

export default function Navbar({
  pageName,
  subtitle,
  buttonText,
  onButtonClick,
  dropdownValue,
  onDropdownChange,
  showDropdown = true,
  showButton = true,
  icon,
  theme = 'light'
}: NavbarProps) {
  const isLight = theme === 'light';

  return (
    <div
      className={`w-full rounded-[12px] border p-5 sm:p-6 mb-6 transition-colors duration-[180ms] ${
        isLight
          ? 'bg-[#FFFFFF] border-[#E5E7EB] shadow-xs text-[#111827]'
          : 'bg-[#141416] border-[#27272A] text-[#D4D4D8]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Icon, Title & Subtitle */}
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-[10px] border flex items-center justify-center flex-shrink-0 mt-0.5 sm:mt-0 ${
              isLight
                ? 'bg-indigo-50 border-indigo-100 text-[#4F46E5]'
                : 'bg-[rgba(139,92,246,0.12)] border-[rgba(139,92,246,0.25)] text-[#A78BFA]'
            }`}
          >
            {icon || <Layers size={20} className={isLight ? 'text-[#4F46E5]' : 'text-[#A78BFA]'} />}
          </div>

          <div>
            <h1
              className={`tracking-[-0.02em] ${
                isLight
                  ? 'text-lg sm:text-xl font-bold text-[#111827]'
                  : 'text-[26px] font-semibold leading-tight text-[#FAFAFA]'
              }`}
            >
              {pageName}
            </h1>
            {subtitle ? (
              <p className={`text-[14px] mt-1 ${isLight ? 'text-[#64748B]' : 'text-[#A1A1AA]'}`}>
                {subtitle}
              </p>
            ) : (
              <p className={`text-[14px] mt-1 ${isLight ? 'text-[#64748B]' : 'text-[#A1A1AA]'}`}>
                Manage and configure records for {pageName.toLowerCase()}
              </p>
            )}
          </div>
        </div>

        {/* Right: Status Filter & Action Button */}
        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
          {/* Status Filter Dropdown */}
          {showDropdown && (
            <div className="relative flex-1 sm:flex-initial min-w-[150px]">
              <div
                className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none ${
                  isLight ? 'text-[#64748B]' : 'text-[#A1A1AA]'
                }`}
              >
                <Filter size={14} />
              </div>
              <select
                aria-label="Filter status"
                value={dropdownValue.toString()}
                onChange={(e) => {
                  onDropdownChange(e.target.value === 'true');
                }}
                className={`w-full text-[13px] font-medium pl-8 pr-8 rounded-[8px] border focus:outline-none focus:ring-2 transition-all duration-[180ms] appearance-none cursor-pointer ${
                  isLight
                    ? 'py-2 bg-[#F8FAFC] hover:bg-white text-[#111827] border-[#E5E7EB] focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] focus:bg-white'
                    : 'h-10 bg-[#18181B] hover:border-[#3F3F46] text-[#E4E4E7] border-[#27272A] focus:ring-[#8B5CF6]/20 focus:border-[#A78BFA]'
                }`}
              >
                <option value="true" className={isLight ? 'bg-white text-[#111827]' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>
                  Active Only
                </option>
                <option value="false" className={isLight ? 'bg-white text-[#111827]' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>
                  Inactive Only
                </option>
              </select>
              <div
                className={`absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none ${
                  isLight ? 'text-[#64748B]' : 'text-[#A1A1AA]'
                }`}
              >
                <ChevronDown size={14} />
              </div>
            </div>
          )}

          {/* Add / Action Button */}
          {showButton && (
            <button
              type="button"
              onClick={onButtonClick}
              className={`inline-flex items-center justify-center gap-2 text-white px-4 rounded-[8px] font-medium text-[14px] transition-colors duration-[180ms] focus:outline-none focus-visible:ring-2 flex-shrink-0 cursor-pointer ${
                isLight
                  ? 'py-2 bg-[#4F46E5] hover:bg-indigo-700 shadow-xs focus-visible:ring-[#4F46E5]/40'
                  : 'h-10 bg-[#7C3AED] hover:bg-[#6D28D9] focus-visible:ring-[#A78BFA]/40'
              }`}
            >
              <Plus size={16} strokeWidth={2} />
              <span>{buttonText}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
