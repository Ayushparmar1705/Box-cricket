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
  icon
}: NavbarProps) {
  return (
    <div className="w-full bg-[#FFFFFF] rounded-xl border border-[#E5E7EB] shadow-xs p-5 mb-6 text-[#111827]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Left: Icon, Title & Subtitle */}
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#4F46E5] flex-shrink-0 mt-0.5 sm:mt-0">
            {icon || <Layers size={20} className="text-[#4F46E5]" />}
          </div>

          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight">
              {pageName}
            </h1>
            {subtitle ? (
              <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">{subtitle}</p>
            ) : (
              <p className="text-xs text-[#64748B] mt-0.5">
                Manage and configure records for {pageName.toLowerCase()}
              </p>
            )}
          </div>
        </div>

        {/* Right: Status Filter & Action Button */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          {/* Status Filter Dropdown */}
          {showDropdown && (
            <div className="relative flex-1 sm:flex-initial min-w-[140px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#64748B]">
                <Filter size={13} />
              </div>
              <select
                aria-label="Filter status"
                value={dropdownValue.toString()}
                onChange={(e) => {
                  onDropdownChange(e.target.value === 'true');
                }}
                className="w-full bg-[#F8FAFC] hover:bg-white text-[#111827] text-xs font-semibold pl-8 pr-8 py-2 rounded-lg border border-[#E5E7EB] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] focus:bg-white transition-all appearance-none cursor-pointer"
              >
                <option value="true" className="bg-white text-[#111827]">Active Only</option>
                <option value="false" className="bg-white text-[#111827]">Inactive Only</option>
              </select>
              <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-[#64748B]">
                <ChevronDown size={14} />
              </div>
            </div>
          )}

          {/* Add / Action Button */}
          {showButton && (
            <button
              type="button"
              onClick={onButtonClick}
              className="inline-flex items-center justify-center gap-1.5 bg-[#4F46E5] hover:bg-indigo-700 active:scale-[0.99] text-white px-4 py-2 rounded-lg font-semibold text-xs sm:text-sm transition-all shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40 flex-shrink-0 cursor-pointer"
            >
              <Plus size={15} strokeWidth={2.2} />
              <span>{buttonText}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
