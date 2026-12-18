import React from 'react';
import { Inbox, Edit2, Trash2, Undo, Eye } from 'lucide-react';

export interface Table<T = any> {
  header: string;
  accessor: string;
  render?: (item: T) => React.ReactNode;
}

export type TableColumn<T = any> = Table<T>;
export type Column<T = any> = Table<T>;

export interface CommonTableProps<T = any> {
  columns: Table<T>[];
  data: T[];
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  onRestore?: (item: T) => void;
  onView?: (item: T) => void;
  isActive?: boolean;
  theme?: 'dark' | 'light';
}

export function CommonTable<T extends { id?: string | number }>({
  columns,
  data,
  onEdit,
  onDelete,
  onRestore,
  onView,
  isActive = true,
  theme = 'light',
}: CommonTableProps<T>) {
  const isLight = theme === 'light';

  return (
    <div
      className={`w-full rounded-[12px] border overflow-hidden transition-all duration-[180ms] ${
        isLight
          ? 'bg-[#FFFFFF] border-[#E5E7EB] shadow-xs text-[#111827]'
          : 'bg-[#141416] border-[#27272A] text-[#D4D4D8]'
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[14px] border-collapse">
          {/* --- TABLE HEADER --- */}
          <thead
            className={`border-b text-[12px] font-medium uppercase tracking-wider ${
              isLight
                ? 'bg-[#F8FAFC] border-[#E5E7EB] text-[#64748B]'
                : 'bg-[#18181B] border-[#27272A] text-[#A1A1AA]'
            }`}
          >
            <tr>
              <th className="px-5 py-3.5 w-14 text-center">#</th>
              {columns.map((col, index) => (
                <th
                  key={index}
                  className={`px-5 py-3.5 font-medium ${
                    isLight ? 'text-[#64748B]' : 'text-[#A1A1AA]'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>

          {/* --- TABLE BODY --- */}
          <tbody
            className={`divide-y ${
              isLight
                ? 'divide-slate-100 bg-white'
                : 'divide-[#27272A] bg-[#141416]'
            }`}
          >
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className={`px-6 py-16 text-center ${
                    isLight ? 'text-slate-400' : 'text-[#909099]'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <div
                      className={`w-12 h-12 rounded-[12px] flex items-center justify-center border ${
                        isLight
                          ? 'bg-slate-100 text-slate-400 border-slate-200'
                          : 'bg-[#18181B] text-[#A1A1AA] border-[#27272A]'
                      }`}
                    >
                      <Inbox size={22} />
                    </div>
                    <p
                      className={`text-[15px] font-medium ${
                        isLight ? 'text-slate-800' : 'text-[#FAFAFA]'
                      }`}
                    >
                      No records found
                    </p>
                    <p
                      className={`text-[13px] ${
                        isLight ? 'text-slate-400' : 'text-[#909099]'
                      }`}
                    >
                      Try adjusting your filters or search terms
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((item, rowIndex) => (
                <tr
                  key={item.id ?? rowIndex}
                  className={`transition-colors duration-[150ms] group min-h-[52px] ${
                    isLight
                      ? 'hover:bg-[#F8FAFC]'
                      : 'hover:bg-[#1C1C1F]'
                  }`}
                >
                  {/* Row Number */}
                  <td
                    className={`px-5 py-3.5 text-center font-mono text-[13px] transition-colors duration-[150ms] ${
                      isLight
                        ? 'text-[#64748B] group-hover:text-[#4F46E5]'
                        : 'text-[#909099] group-hover:text-[#A78BFA]'
                    }`}
                  >
                    {rowIndex + 1}
                  </td>

                  {/* Render each column cell */}
                  {columns.map((col, colIndex) => {
                    if (col.render) {
                      return (
                        <td key={colIndex} className="px-5 py-3.5">
                          {col.render(item)}
                        </td>
                      );
                    }

                    if (col.accessor === 'actions') {
                      return (
                        <td key={colIndex} className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5 flex-nowrap">
                            {onView && (
                              <button
                                type="button"
                                onClick={() => onView(item)}
                                className={`h-8 w-8 rounded-[8px] transition-colors duration-[180ms] border cursor-pointer inline-flex items-center justify-center text-xs font-medium ${
                                  isLight
                                    ? 'text-[#64748B] hover:text-[#4F46E5] bg-white hover:bg-indigo-50 border-[#E5E7EB]'
                                    : 'text-[#A1A1AA] hover:text-[#FAFAFA] bg-[#18181B] hover:bg-[#232326] border-[#27272A] hover:border-[#3F3F46]'
                                }`}
                                title="View Details"
                              >
                                <Eye size={15} />
                              </button>
                            )}

                            {isActive ? (
                              <>
                                {onEdit && (
                                  <button
                                    type="button"
                                    onClick={() => onEdit(item)}
                                    className={`h-8 w-8 rounded-[8px] transition-colors duration-[180ms] border cursor-pointer inline-flex items-center justify-center text-xs font-medium ${
                                      isLight
                                        ? 'text-[#4F46E5] bg-indigo-50/70 hover:bg-indigo-100 border-indigo-200'
                                        : 'text-[#A78BFA] bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.2)] border-[rgba(139,92,246,0.25)]'
                                    }`}
                                    title="Edit Record"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                )}

                                {onDelete && (
                                  <button
                                    type="button"
                                    onClick={() => onDelete(item)}
                                    className={`h-8 w-8 rounded-[8px] transition-colors duration-[180ms] border cursor-pointer inline-flex items-center justify-center text-xs font-medium ${
                                      isLight
                                        ? 'text-rose-600 bg-rose-50/70 hover:bg-rose-100 border-rose-200'
                                        : 'text-[#F87171] bg-[#F87171]/10 hover:bg-[#F87171]/20 border-[#F87171]/25'
                                    }`}
                                    title="Delete Record"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </>
                            ) : (
                              (onRestore || onDelete) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRestore ? onRestore(item) : onDelete ? onDelete(item) : undefined
                                  }
                                  className={`h-8 w-8 rounded-[8px] transition-colors duration-[180ms] border cursor-pointer inline-flex items-center justify-center text-xs font-medium ${
                                    isLight
                                      ? 'text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100 border-emerald-200'
                                      : 'text-[#34D399] bg-[#34D399]/10 hover:bg-[#34D399]/20 border-[#34D399]/25'
                                  }`}
                                  title="Restore Record"
                                >
                                  <Undo size={14} />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      );
                    }

                    const cellValue = (item as any)[col.accessor];

                    return (
                      <td
                        key={colIndex}
                        className={`px-5 py-3.5 text-[14px] font-normal ${
                          isLight ? 'text-slate-700' : 'text-[#D4D4D8]'
                        }`}
                      >
                        {String(cellValue ?? '')}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CommonTable;
