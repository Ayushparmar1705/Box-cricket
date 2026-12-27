import React, { useCallback, useEffect, useState } from 'react';
import { Globe2, RefreshCw, AlertTriangle, Lock } from 'lucide-react';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';
import { fetchCountriesApi, type CountryItem } from '../services/countryService';

const isIndiaCountry = (item: CountryItem): boolean => {
  const code = (item.country_code || '').trim().toUpperCase();
  const name = (item.country_name || item.name || '').trim().toLowerCase();
  return code === 'IN' || name === 'india';
};

const CountryView: React.FC = () => {
  const [indiaCountry, setIndiaCountry] = useState<CountryItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadIndiaCountry = useCallback(async (showSpinner: boolean = true) => {
    if (showSpinner) {
      setLoading(true);
    }
    setApiError(null);
    try {
      const res = await fetchCountriesApi(true);
      const list = Array.isArray(res) ? res : res?.data || [];
      const match = list.find(isIndiaCountry) || null;
      setIndiaCountry(match);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load India country record';
      setApiError(message);
      setIndiaCountry(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadIndiaCountry(false);
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadIndiaCountry]);

  return (
    <div className="w-full text-[#D4D4D8] space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[12px] bg-[#141416] border border-[#27272A] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-[10px] bg-[rgba(139,92,246,0.12)] border border-[rgba(139,92,246,0.25)] text-[#A78BFA] flex items-center justify-center shrink-0">
            <Globe2 size={20} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#FAFAFA]">
                Country
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#18181B] border border-[#27272A] text-[11px] font-medium text-[#A1A1AA]">
                <Lock size={10} />
                <span>Read-Only · India Only</span>
              </span>
            </div>
            <p className="text-[13px] text-[#A1A1AA]">
              This platform operates exclusively in India. Country records cannot be added, edited, or deleted.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadIndiaCountry(true)}
          disabled={loading}
          className="h-10 px-4 rounded-[8px] bg-[#18181B] border border-[#27272A] hover:border-[#3F3F46] hover:bg-[#232326] text-[13px] font-medium text-[#E4E4E7] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin text-[#A78BFA]' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error Banner */}
      {apiError && (
        <div className="p-4 bg-[#F87171]/10 border border-[#F87171]/25 rounded-[12px] text-[#F87171] text-[14px] font-medium flex items-center gap-3">
          <AlertTriangle size={18} className="shrink-0" />
          <span>API Error: {apiError}</span>
        </div>
      )}

      {/* Read-Only Country Table */}
      <div className="bg-[#141416] rounded-[12px] border border-[#27272A] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#27272A] flex items-center justify-between bg-[#18181B]">
          <h2 className="text-[16px] font-semibold text-[#FAFAFA] flex items-center gap-2">
            <span>Supported Country</span>
            <span className="text-[12px] bg-[#141416] border border-[#27272A] text-[#A1A1AA] px-2.5 py-0.5 rounded-full font-medium">
              {indiaCountry ? '1 Active' : '0 Found'}
            </span>
          </h2>
        </div>

        <div className="p-4 sm:p-5 overflow-x-auto">
          {loading ? (
            <div className="py-10">
              <CommonLoadingBar />
            </div>
          ) : !indiaCountry ? (
            <div className="py-10 text-center space-y-1">
              <p className="text-[14px] font-medium text-[#FAFAFA]">India record not found</p>
              <p className="text-[13px] text-[#909099]">
                No active India (IN) country record was returned by the location service.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#27272A] text-[12px] uppercase tracking-wider text-[#909099]">
                  <th className="py-3 px-4 font-medium">ID</th>
                  <th className="py-3 px-4 font-medium">Country Name</th>
                  <th className="py-3 px-4 font-medium">Code</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#27272A]/60 last:border-b-0">
                  <td className="py-4 px-4 text-[13px] text-[#A1A1AA] font-mono">
                    {indiaCountry.id}
                  </td>
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center gap-2 font-medium text-[14px] text-[#FAFAFA]">
                      <Globe2 size={15} className="text-[#A78BFA]" />
                      <span>{indiaCountry.country_name || indiaCountry.name || 'India'}</span>
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-[#18181B] border border-[#27272A] text-[#E4E4E7] font-mono text-[12px] font-medium">
                      {(indiaCountry.country_code || 'IN').toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                        indiaCountry.is_active !== false
                          ? 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25'
                          : 'bg-[#F87171]/10 text-[#F87171] border border-[#F87171]/25'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          indiaCountry.is_active !== false ? 'bg-[#34D399]' : 'bg-[#F87171]'
                        }`}
                      />
                      {indiaCountry.is_active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default CountryView;
