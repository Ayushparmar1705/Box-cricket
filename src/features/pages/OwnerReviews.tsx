// ============================================================================
// File: OwnerReviews.tsx
// Description: Owner View of Venue Ratings & Player Reviews
// ============================================================================

import { useEffect, useMemo, useState } from 'react';
import { Star, MessageSquare, RefreshCw, Building2, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchMyVenuesApi,
  fetchVenueReviewsApi,
  type VenueItem,
  type OwnerVenueReviewItem
} from '../services/venueService';
import { getCurrentUserId, isOwner } from '../services/authService';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';

interface EnrichedReview extends OwnerVenueReviewItem {
  venueName: string;
}

export default function OwnerReviews() {
  const [isLoading, setIsLoading] = useState(true);
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>('ALL');
  const [reviews, setReviews] = useState<EnrichedReview[]>([]);

  const loadReviews = async () => {
    setIsLoading(true);
    try {
      const ownerId = isOwner() ? getCurrentUserId() : null;
      const venuesRes = await fetchMyVenuesApi(true, ownerId).catch(() => ({ data: [] }));
      const venueList: VenueItem[] = Array.isArray(venuesRes) ? venuesRes : venuesRes?.data || [];
      setVenues(venueList);

      const summaries = await Promise.all(
        venueList.map(async (v) => {
          const summary = await fetchVenueReviewsApi(v.id);
          const vName = v.venue_name || v.name || `Venue #${v.id}`;
          return (summary.reviews || []).map((r) => ({
            ...r,
            venueName: vName,
          }));
        })
      );

      const merged = summaries.flat().sort((a, b) => {
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return db - da;
      });
      setReviews(merged);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load venue reviews');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const filteredReviews = useMemo(() => {
    if (selectedVenueId === 'ALL') return reviews;
    return reviews.filter((r) => String(r.venueId) === String(selectedVenueId));
  }, [reviews, selectedVenueId]);

  const stats = useMemo(() => {
    const total = filteredReviews.length;
    const sum = filteredReviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    const avg = total > 0 ? (sum / total).toFixed(1) : '0.0';
    const fiveStar = filteredReviews.filter((r) => Number(r.rating) === 5).length;
    return { total, avg, fiveStar };
  }, [filteredReviews]);

  if (isLoading) {
    return (
      <div className="py-20">
        <CommonLoadingBar />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <span>Venue Ratings & Player Reviews</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor player feedback and star ratings submitted from the BoxCricket mobile app.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={selectedVenueId}
            onChange={(e) => setSelectedVenueId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500 shadow-xs"
          >
            <option value="ALL">All Venues ({venues.length})</option>
            {venues.map((v) => (
              <option key={v.id} value={String(v.id)}>
                {v.venue_name || v.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadReviews}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer shadow-xs"
            title="Refresh reviews"
          >
            <RefreshCw className="w-4 h-4 text-emerald-600" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Average Star Rating
          </div>
          <div className="text-2xl font-extrabold text-slate-900 flex items-center gap-1.5">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <span>{stats.avg} / 5.0</span>
          </div>
          <p className="text-[11px] text-slate-500">Across selected venue(s)</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Total Player Reviews
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 flex items-center gap-1.5">
            <MessageSquare className="w-5 h-5 text-emerald-600" />
            <span>{stats.total}</span>
          </div>
          <p className="text-[11px] text-slate-500">Verified player submissions</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <div className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">
            5-Star Reviews
          </div>
          <div className="text-2xl font-extrabold text-amber-700 flex items-center gap-1.5">
            <Award className="w-5 h-5 text-amber-500" />
            <span>{stats.fiveStar}</span>
          </div>
          <p className="text-[11px] text-slate-500">Top-rated player experiences</p>
        </div>
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-2 shadow-xs">
          <MessageSquare className="w-9 h-9 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No Reviews Yet</h3>
          <p className="text-xs text-slate-500">
            Player ratings and comments from the mobile app will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReviews.map((rev) => (
            <div
              key={`${rev.venueId}-${rev.id}`}
              className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center font-extrabold text-sm">
                    {(rev.userName || 'P').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">
                      {rev.userName || `Player #${rev.userId}`}
                    </div>
                    <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <Building2 className="w-3 h-3" />
                      <span>{rev.venueName}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="flex items-center gap-0.5 justify-end">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'text-amber-500 fill-amber-500' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.createdAt && (
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                </div>
              </div>

              {rev.comment && (
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  {rev.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
