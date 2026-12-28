// ============================================================================
// File: CourtManager.tsx
// Description: Comprehensive Court & Ground Specifications Manager
// Database Columns:
//   - venue_id: FK -> venues (Parent venue)
//   - category_id: FK -> categories (Sport category)
//   - court_name: VARCHAR (Court name/label)
//   - surface_type: ENUM('TURF','MAT','CONCRETE')
//   - max_players: INTEGER (Player capacity)
//   - description: TEXT (Description)
// Supports multiple court images upload via Cloudinary & http://localhost:3040/api/court/create
// ============================================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Layers,
  Plus,
  Search,
  RefreshCw,
  Filter,
  Building2,
  Edit2,
  Trash2,
  ArrowLeft,
  Eye,
  Users,
  Tag,
  CheckCircle2,
  X,
  Trophy,
  Upload,
  Image as ImageIcon,
  Camera,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';

// Services
import {
  fetchCourtsApi,
  createCourtApi,
  updateCourtApi,
  changeCourtStatusApi,
  deleteCourtApi,
  type CourtItem,
  type CourtPayload,
  type SurfaceType,
} from '../services/courtService';
import { fetchMyVenuesApi, type VenueItem } from '../services/venueService';
import { getCurrentUserId } from '../services/authService';

// Common Components
import CommonModal from '../../Components/Common/CommonModal';
import CommonConfirmModal from '../../Components/Common/CommonConfirmModal';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';
import { create, view, type CategoryItem } from '../services/categoryService';

interface CourtManagerProps {
  onCourtsUpdated?: (count: number) => void;
  showTitle?: boolean;
  standalone?: boolean;
}

export default function CourtManager({
  onCourtsUpdated,
  showTitle = true,
  standalone = false,
}: CourtManagerProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isOwnerPanel = location.pathname.startsWith('/owner-');
  const currentOwnerId = isOwnerPanel ? getCurrentUserId() : null;
  const isLight = isOwnerPanel;
  const modalTheme: 'light' | 'dark' = isLight ? 'light' : 'dark';

  // Data state
  const [courts, setCourts] = useState<CourtItem[]>([]);
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [selectedVenueFilter, setSelectedVenueFilter] = useState<string>('ALL');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [isFiltering, setIsFiltering] = useState<boolean>(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingCourt, setEditingCourt] = useState<CourtItem | null>(null);
  const [viewingCourt, setViewingCourt] = useState<CourtItem | null>(null);
  const [courtToDelete, setCourtToDelete] = useState<CourtItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [togglingStatusCourtId, setTogglingStatusCourtId] = useState<string | number | null>(null);

  // Inline Category Addition inside Court Form Modal
  const [showAddCategoryInline, setShowAddCategoryInline] = useState<boolean>(false);
  const [newCatName, setNewCatName] = useState<string>('');
  const [isAddingCategory, setIsAddingCategory] = useState<boolean>(false);

  // Court Image Upload State
  const [files, setFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const [activePhotoIdx, setActivePhotoIdx] = useState<number>(0);

  // Function called when files are selected for upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    const validFiles: File[] = [];
    const newPreviews: string[] = [];

    selected.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" is not a valid image file`);
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds 10MB limit`);
        return;
      }
      validFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    });

    setFiles((prev) => [...prev, ...validFiles]);
    setFilePreviews((prev) => [...prev, ...newPreviews]);
    e.target.value = '';
  };

  // Function called when removing a selected file
  const removeSelectedFiles = (index: number) => {
    if (filePreviews[index]) {
      URL.revokeObjectURL(filePreviews[index]);
    }
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Clear all selected files
  const clearSelectedFiles = () => {
    filePreviews.forEach((url) => URL.revokeObjectURL(url));
    setFiles([]);
    setFilePreviews([]);
  };

  // Form State matching the database columns
  const initialForm: CourtPayload = {
    venue_id: '',
    venue_name: '',
    category_id: '',
    category_name: '',
    court_name: '',
    surface_type: 'TURF',
    max_players: 14,
    description: '',
    status: 'ACTIVE',
  };

  const [formData, setFormData] = useState<CourtPayload>(initialForm);

  const isFirstFilterRun = useRef(true);
  const filterAbortRef = useRef<AbortController | null>(null);
  const venuesRef = useRef<VenueItem[]>([]);

  // Fetch courts from backend using active filters: venueId, ownerId, categoryId, isActive, search
  const fetchFilteredCourts = useCallback(async (
    vFilter = selectedVenueFilter,
    cFilter = selectedCategoryFilter,
    sFilter = statusFilter,
    searchVal = searchTerm
  ) => {
    filterAbortRef.current?.abort();
    const controller = new AbortController();
    filterAbortRef.current = controller;
    setIsFiltering(true);

    try {
      const activeParam = sFilter === 'ALL' ? undefined : sFilter === 'ACTIVE';
      const venueParam = vFilter !== 'ALL' ? vFilter : undefined;
      const categoryParam =
        cFilter !== 'ALL' && /^\d+$/.test(cFilter) && Number(cFilter) > 0
          ? Number(cFilter)
          : undefined;
      const searchParam = searchVal.trim() || undefined;
      const ownerParam = isOwnerPanel && currentOwnerId ? currentOwnerId : undefined;

      const fetched = await fetchCourtsApi(
        {
          venueId: venueParam,
          ownerId: ownerParam,
          categoryId: categoryParam,
          isActive: activeParam,
          search: searchParam,
        },
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;

      const venueMap = new Map(venuesRef.current.map((v) => [String(v.id), v.venue_name || v.name]));
      const enriched = fetched.map((c) => {
        const mappedName = venueMap.get(String(c.venue_id));
        if (mappedName && (!c.venue_name || c.venue_name === 'Arena Ground')) {
          return { ...c, venue_name: mappedName };
        }
        return c;
      });

      setCourts(enriched);
      if (onCourtsUpdated) {
        onCourtsUpdated(enriched.length);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('Error fetching filtered courts from backend:', err);
      toast.error(err instanceof Error ? err.message : 'Failed to filter courts');
    } finally {
      if (filterAbortRef.current === controller) {
        setIsFiltering(false);
      }
    }
  }, [currentOwnerId, isOwnerPanel, onCourtsUpdated, searchTerm, selectedCategoryFilter, selectedVenueFilter, statusFilter]);

  // Abort any in-flight filter request when unmounting
  useEffect(() => {
    return () => {
      filterAbortRef.current?.abort();
    };
  }, []);

  // Debounce backend query on any filter dropdown or search change (skip initial mount since loadData() handles it)
  useEffect(() => {
    if (isFirstFilterRun.current) {
      isFirstFilterRun.current = false;
      return;
    }
    const timer = setTimeout(() => {
      void fetchFilteredCourts(selectedVenueFilter, selectedCategoryFilter, statusFilter, searchTerm);
    }, 250);
    return () => {
      clearTimeout(timer);
      isFirstFilterRun.current = true;
    };
  }, [selectedVenueFilter, selectedCategoryFilter, statusFilter, searchTerm, fetchFilteredCourts]);

  // Load venues, categories, and courts (preserving active filters)
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const ownerParam = isOwnerPanel && currentOwnerId ? currentOwnerId : undefined;
      const activeParam = statusFilter === 'ALL' ? undefined : statusFilter === 'ACTIVE';
      const venueParam = selectedVenueFilter !== 'ALL' ? selectedVenueFilter : undefined;
      const categoryParam =
        selectedCategoryFilter !== 'ALL' && /^\d+$/.test(selectedCategoryFilter) && Number(selectedCategoryFilter) > 0
          ? Number(selectedCategoryFilter)
          : undefined;
      const searchParam = searchTerm.trim() || undefined;

      const [fetchedCourts, venuesRes, fetchedCategories] = await Promise.all([
        fetchCourtsApi({
          ownerId: ownerParam,
          venueId: venueParam,
          categoryId: categoryParam,
          isActive: activeParam,
          search: searchParam,
        }).catch(() => []),
        fetchMyVenuesApi(true, currentOwnerId).catch(() => ({ data: [] })),
        view().catch(() => []),
      ]);

      const venueList = Array.isArray(venuesRes) ? venuesRes : (venuesRes?.data || []);
      venuesRef.current = venueList;
      setVenues(venueList);
      setCategories(fetchedCategories);

      const venueMap = new Map(venueList.map((v) => [String(v.id), v.venue_name || v.name]));
      const enriched = fetchedCourts.map((c) => {
        const mappedName = venueMap.get(String(c.venue_id));
        if (mappedName && (!c.venue_name || c.venue_name === 'Arena Ground')) {
          return { ...c, venue_name: mappedName };
        }
        return c;
      });

      setCourts(enriched);
      if (onCourtsUpdated) {
        onCourtsUpdated(enriched.length);
      }
    } finally {
      setIsLoading(false);
    }
  }, [currentOwnerId, isOwnerPanel, onCourtsUpdated, searchTerm, selectedCategoryFilter, selectedVenueFilter, statusFilter]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(id);
    // Initial load only; subsequent filter changes use debounced fetchFilteredCourts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filtered courts computation (mirrors backend filters to prevent stale flash during debounce)
  const filteredCourts = courts.filter((crt) => {
    // Status Filter
    if (statusFilter !== 'ALL' && crt.status !== statusFilter) return false;

    // Venue Filter (only enforce client-side when court carries venue_id)
    if (
      selectedVenueFilter !== 'ALL' &&
      crt.venue_id !== undefined &&
      crt.venue_id !== null &&
      String(crt.venue_id) !== String(selectedVenueFilter)
    ) {
      return false;
    }

    // Sports Category Filter (only enforce client-side when court carries category_id)
    if (
      selectedCategoryFilter !== 'ALL' &&
      crt.category_id !== undefined &&
      crt.category_id !== null &&
      String(crt.category_id) !== String(selectedCategoryFilter)
    ) {
      return false;
    }

    // Search Query
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      const matchedCatObj = categories.find((c) => String(c.id) === String(crt.category_id));
      const catName = matchedCatObj?.category_name || matchedCatObj?.name || crt.category_name || '';
      const matchName = (crt.court_name || crt.courtNumber || '').toLowerCase().includes(query);
      const matchVenue = (crt.venue_name || crt.turfName || '').toLowerCase().includes(query);
      const matchCat = catName.toLowerCase().includes(query);
      const matchSurface = (crt.surface_type || '').toLowerCase().includes(query);
      const matchDesc = (crt.description || '').toLowerCase().includes(query);
      return matchName || matchVenue || matchCat || matchSurface || matchDesc;
    }

    return true;
  });

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    selectedVenueFilter !== 'ALL' ||
    selectedCategoryFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSelectedVenueFilter('ALL');
    setSelectedCategoryFilter('ALL');
    setStatusFilter('ALL');
    setSearchTerm('');
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    if (isOwnerPanel && venues.length === 0) {
      toast.error('Please create a venue first before adding courts');
      return;
    }
    const defaultVenue = venues[0];
    const defaultCat = categories.find((c) => c.active !== false && c.is_active !== false) || categories[0];
    const catName = defaultCat ? (defaultCat.category_name || defaultCat.name || '') : '';
    setFormData({
      ...initialForm,
      venue_id: defaultVenue ? String(defaultVenue.id) : '',
      venue_name: defaultVenue ? (defaultVenue.venue_name || defaultVenue.name) : '',
      category_id: defaultCat ? String(defaultCat.id) : '',
      category_name: catName,
    });
    setEditingCourt(null);
    setShowAddCategoryInline(false);
    setNewCatName('');
    clearSelectedFiles();
    setShowAddModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (crt: CourtItem) => {
    setEditingCourt(crt);
    setFormData({
      venue_id: crt.venue_id || crt.turfId || '',
      venue_name: crt.venue_name || crt.turfName || '',
      category_id: crt.category_id || '',
      category_name: crt.category_name || '',
      court_name: crt.court_name || crt.courtNumber || '',
      surface_type: crt.surface_type || 'TURF',
      max_players: crt.max_players || 14,
      description: crt.description || '',
      status: crt.status || 'ACTIVE',
    });
    setShowAddCategoryInline(false);
    clearSelectedFiles();
    setShowAddModal(true);
  };

  const [courtErrors, setCourtErrors] = useState<Record<string, string>>({});
  const [categoryError, setCategoryError] = useState('');

  const clearCourtError = (field: string) => {
    setCourtErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Inline Category Creation inside Court Form Modal
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmedName = newCatName.trim();
    if (!trimmedName) {
      setCategoryError('Please enter a category name');
      return;
    }
    setCategoryError('');

    setIsAddingCategory(true);
    try {
      await create({
        category_name: trimmedName,
      });

      // Fetch updated categories list from backend
      const updatedCats = await view();
      if (Array.isArray(updatedCats) && updatedCats.length > 0) {
        setCategories(updatedCats);
        const matched = updatedCats.find(
          (c) => (c.category_name || c.name)?.toLowerCase() === trimmedName.toLowerCase()
        );
        if (matched) {
          setFormData((prev) => ({
            ...prev,
            category_id: String(matched.id),
            category_name: matched.category_name || matched.name || trimmedName,
          }));
        }
      } else {
        const fallbackCat = { id: `cat-${Date.now()}`, category_name: trimmedName, name: trimmedName };
        setCategories((prev) => [fallbackCat, ...prev]);
        setFormData((prev) => ({
          ...prev,
          category_id: String(fallbackCat.id),
          category_name: trimmedName,
        }));
      }

      toast.success(`🎉 Category "${trimmedName}" added & selected!`);
      setNewCatName('');
      setShowAddCategoryInline(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create category');
    } finally {
      setIsAddingCategory(false);
    }
  };

  // Submit Handler (Create or Edit Court with multipart images via http://localhost:3040/api/court/create)
  const handleSubmitCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!formData.venue_id) {
      nextErrors.venue_id = 'Please select a parent venue';
    }
    if (!formData.category_id) {
      nextErrors.category_id = 'Please select a sport category';
    }
    if (!formData.court_name.trim()) {
      nextErrors.court_name = 'Please enter court name/label';
    }
    if (!formData.max_players || Number(formData.max_players) < 2 || Number(formData.max_players) > 100) {
      nextErrors.max_players = 'Player capacity must be between 2 and 100';
    }

    if (Object.keys(nextErrors).length > 0) {
      setCourtErrors(nextErrors);
      return;
    }
    setCourtErrors({});

    setIsSubmitting(true);
    try {
      const matchedVenue = venues.find((v) => String(v.id) === String(formData.venue_id));
      const matchedCategory = categories.find((c) => String(c.id) === String(formData.category_id));

      const payload: CourtPayload = {
        ...formData,
        venue_name: matchedVenue ? (matchedVenue.venue_name || matchedVenue.name) : formData.venue_name,
        category_name: matchedCategory ? (matchedCategory.category_name || matchedCategory.name) : formData.category_name,
        max_players: Number(formData.max_players) || 12,
        files: files,
        images: files,
      };

      if (editingCourt) {
        await updateCourtApi(editingCourt.id, payload);
        toast.success(`🎉 ${payload.court_name} updated successfully!`);
      } else {
        // Calls POST http://localhost:3040/api/court/create
        await createCourtApi(payload);
        toast.success(
          files.length > 0
            ? `🎉 ${payload.court_name} created with ${files.length} images!`
            : `🎉 ${payload.court_name} added to arena!`
        );
      }

      clearSelectedFiles();
      setShowAddModal(false);
      setEditingCourt(null);
      await loadData();
    } catch (err: any) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Court Status (Active <-> Inactive)
  const handleToggleStatus = async (crt: CourtItem) => {
    const nextStatus = crt.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setTogglingStatusCourtId(crt.id);
    try {
      await changeCourtStatusApi(crt.id, nextStatus);
      toast.success(`${crt.court_name || crt.courtNumber} marked as ${nextStatus === 'ACTIVE' ? 'Active' : 'Inactive'}`);
      await fetchFilteredCourts();
    } catch (err: any) {
      toast.error('Failed to change status');
    } finally {
      setTogglingStatusCourtId(null);
    }
  };

  // Delete Court Handler
  const handleConfirmDelete = async () => {
    if (!courtToDelete) return;
    setIsSubmitting(true);
    try {
      await deleteCourtApi(courtToDelete.id);
      toast.success(`Court "${courtToDelete.court_name || courtToDelete.courtNumber}" removed.`);
      setCourtToDelete(null);
      await loadData();
    } catch (err: any) {
      toast.error('Failed to delete court');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Metrics
  const activeCourtsCount = courts.filter((c) => c.status === 'ACTIVE').length;
  const turfCourtsCount = courts.filter((c) => c.surface_type === 'TURF').length;
  const inactiveCourtsCount = courts.filter((c) => c.status === 'INACTIVE').length;

  // Surface badge styling helper
  const getSurfaceBadge = (type: SurfaceType | string) => {
    switch (type) {
      case 'TURF':
        return {
          label: 'TURF (Synthetic Grass)',
          badge: isLight
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/25',
        };
      case 'MAT':
        return {
          label: 'MAT (Rubber/Astro)',
          badge: isLight
            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
            : 'bg-[rgba(139,92,246,0.12)] text-[#A78BFA] border-[rgba(139,92,246,0.25)]',
        };
      case 'CONCRETE':
        return {
          label: 'CONCRETE (Hard Court)',
          badge: isLight
            ? 'bg-amber-50 text-amber-700 border-amber-200'
            : 'bg-[#FBBF24]/10 text-[#FBBF24] border-[#FBBF24]/25',
        };
      default:
        return {
          label: type || 'TURF',
          badge: isLight
            ? 'bg-slate-50 text-slate-700 border-slate-200'
            : 'bg-[#18181B] text-[#A1A1AA] border-[#27272A]',
        };
    }
  };

  return (
    <div className={`space-y-6 animate-in fade-in duration-200 ${standalone ? 'p-6 max-w-7xl mx-auto' : ''}`}>
      {/* ── Standalone Navigation Bar (when accessed directly) ── */}
      {standalone && (
        <div className={`flex items-center justify-between pb-4 border-b ${isLight ? 'border-slate-200' : 'border-[#27272A]'}`}>
          <button
            onClick={() => navigate('/owner-dashboard')}
            className={`flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer ${isLight ? 'text-slate-600 hover:text-emerald-600' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'}`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Owner Dashboard</span>
          </button>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-[#A78BFA] bg-[rgba(139,92,246,0.12)] border-[rgba(139,92,246,0.25)]'}`}>
            Box Cricket Arena Ground Operations
          </span>
        </div>
      )}

      {/* ── Toolbar Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {showTitle && (
          <div>
            <h2 className={`flex items-center gap-2.5 ${isLight ? 'text-lg font-bold text-slate-900' : 'text-[26px] font-semibold tracking-[-0.02em] text-[#FAFAFA]'}`}>
              <Layers className={`w-5 h-5 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
              <span>Courts & Ground Specifications ({courts.length})</span>
            </h2>
            <p className={`mt-1 ${isLight ? 'text-xs text-slate-500' : 'text-[14px] text-[#A1A1AA]'}`}>
              Manage parent venues, sport categories, surfaces (TURF, MAT, CONCRETE), capacities, and photos.
            </p>
          </div>
        )}

        <div className="flex items-center gap-3 ml-auto flex-wrap sm:flex-nowrap">
          {/* Status Filter */}
          <div className={`flex items-center gap-1.5 border rounded-[8px] px-3 text-[13px] ${
            isLight ? 'py-1.5 bg-white border-slate-200 shadow-xs' : 'h-10 bg-[#18181B] border-[#27272A] hover:border-[#3F3F46]'
          }`}>
            <Filter className={`w-3.5 h-3.5 ${isLight ? 'text-slate-400' : 'text-[#A1A1AA]'}`} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className={`bg-transparent outline-none cursor-pointer ${isLight ? 'font-bold text-slate-700' : 'font-medium text-[#E4E4E7]'}`}
            >
              <option value="ALL" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>All Statuses</option>
              <option value="ACTIVE" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>Active</option>
              <option value="INACTIVE" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>Inactive</option>
            </select>
          </div>

          {/* Venue Filter Dropdown */}
          {venues.length > 0 && (
            <div className={`flex items-center gap-1.5 border rounded-[8px] px-3 text-[13px] ${
              isLight ? 'py-1.5 bg-white border-slate-200 shadow-xs' : 'h-10 bg-[#18181B] border-[#27272A] hover:border-[#3F3F46]'
            }`}>
              <Building2 className={`w-3.5 h-3.5 ${isLight ? 'text-slate-400' : 'text-[#A1A1AA]'}`} />
              <select
                value={selectedVenueFilter}
                onChange={(e) => setSelectedVenueFilter(e.target.value)}
                className={`bg-transparent outline-none cursor-pointer max-w-[140px] truncate ${isLight ? 'font-bold text-slate-700' : 'font-medium text-[#E4E4E7]'}`}
              >
                <option value="ALL" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>All Venues</option>
                {venues.map((v) => (
                  <option key={v.id} value={String(v.id)} className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>
                    {v.venue_name || v.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sports Category Filter Dropdown (backed by courts.category_id -> categories.id) */}
          {categories.length > 0 && (
            <div className={`flex items-center gap-1.5 border rounded-[8px] px-3 text-[13px] ${
              isLight ? 'py-1.5 bg-white border-slate-200 shadow-xs' : 'h-10 bg-[#18181B] border-[#27272A] hover:border-[#3F3F46]'
            }`}>
              <Tag className={`w-3.5 h-3.5 ${isLight ? 'text-slate-400' : 'text-[#A1A1AA]'}`} />
              <select
                aria-label="Filter by sports category"
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className={`bg-transparent outline-none cursor-pointer max-w-[150px] truncate ${isLight ? 'font-bold text-slate-700' : 'font-medium text-[#E4E4E7]'}`}
              >
                <option value="ALL" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>All Sports</option>
                {categories.map((c) => {
                  const isInactive = c.active === false || c.is_active === false;
                  const label = `${c.category_name || c.name || `Sport #${c.id}`}${isInactive ? ' (Inactive)' : ''}`;
                  return (
                    <option key={c.id} value={String(c.id)} className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Clear Active Filters Button */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className={`px-3 rounded-[8px] border text-[12px] font-semibold transition-colors cursor-pointer ${
                isLight
                  ? 'py-2 bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                  : 'h-10 bg-[#18181B] border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-[#3F3F46]'
              }`}
            >
              Clear
            </button>
          )}

          {/* Refresh Button */}
          <button
            onClick={loadData}
            disabled={isLoading || isFiltering}
            className={`rounded-[8px] border transition-colors duration-[180ms] cursor-pointer disabled:opacity-50 ${
              isLight
                ? 'p-2.5 bg-white border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs'
                : 'h-10 w-10 flex items-center justify-center bg-[#18181B] border-[#27272A] hover:border-[#3F3F46] hover:bg-[#232326] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
            title="Refresh Courts"
          >
            <RefreshCw className={`w-4 h-4 ${(isLoading || isFiltering) ? (isLight ? 'animate-spin text-emerald-600' : 'animate-spin text-[#A78BFA]') : ''}`} />
          </button>

          {/* Add New Court Button */}
          <button
            onClick={handleOpenAdd}
            className={`px-4 rounded-[8px] text-white transition-colors duration-[180ms] flex items-center justify-center gap-2 cursor-pointer shrink-0 ${
              isLight
                ? 'py-2.5 font-bold text-xs bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-600/20'
                : 'h-10 font-medium text-[14px] bg-[#7C3AED] hover:bg-[#6D28D9]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Add New Court</span>
          </button>
        </div>
      </div>

      {/* ── Metric Summary Strip ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className={`p-5 rounded-[12px] border ${isLight ? 'bg-white border-slate-200/90 shadow-xs' : 'bg-[#141416] border-[#27272A]'}`}>
          <div className={`text-[12px] font-medium uppercase tracking-wider ${isLight ? 'text-slate-400 font-bold text-[11px]' : 'text-[#909099]'}`}>Total Courts</div>
          <div className={`mt-1.5 ${isLight ? 'text-xl font-extrabold text-slate-900' : 'text-[28px] font-semibold tracking-[-0.02em] text-[#FAFAFA]'}`}>{courts.length}</div>
        </div>
        <div className={`p-5 rounded-[12px] border ${isLight ? 'bg-white border-slate-200/90 shadow-xs' : 'bg-[#141416] border-[#27272A]'}`}>
          <div className={`text-[12px] font-medium uppercase tracking-wider ${isLight ? 'text-emerald-600 font-bold text-[11px]' : 'text-[#34D399]'}`}>Operational & Active</div>
          <div className={`mt-1.5 ${isLight ? 'text-xl font-extrabold text-emerald-700' : 'text-[28px] font-semibold tracking-[-0.02em] text-[#34D399]'}`}>{activeCourtsCount}</div>
        </div>
        <div className={`p-5 rounded-[12px] border ${isLight ? 'bg-white border-slate-200/90 shadow-xs' : 'bg-[#141416] border-[#27272A]'}`}>
          <div className={`text-[12px] font-medium uppercase tracking-wider ${isLight ? 'text-indigo-600 font-bold text-[11px]' : 'text-[#A78BFA]'}`}>Turf Grass Courts</div>
          <div className={`mt-1.5 ${isLight ? 'text-xl font-extrabold text-indigo-600' : 'text-[28px] font-semibold tracking-[-0.02em] text-[#FAFAFA]'}`}>{turfCourtsCount}</div>
        </div>
        <div className={`p-5 rounded-[12px] border ${isLight ? 'bg-white border-slate-200/90 shadow-xs' : 'bg-[#141416] border-[#27272A]'}`}>
          <div className={`text-[12px] font-medium uppercase tracking-wider ${isLight ? 'text-rose-500 font-bold text-[11px]' : 'text-[#F87171]'}`}>Inactive Courts</div>
          <div className={`mt-1.5 ${isLight ? 'text-xl font-extrabold text-rose-600' : 'text-[28px] font-semibold tracking-[-0.02em] text-[#F87171]'}`}>{inactiveCourtsCount}</div>
        </div>
      </div>

      {/* ── Search Bar ── */}
      <div className="relative">
        <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-[#909099]'}`} />
        <input
          type="text"
          placeholder="Search courts by court name, parent venue, sport category, or surface type..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={`w-full border pl-10 pr-4 focus:outline-none transition-all duration-[180ms] ${
            isLight
              ? 'bg-white border-slate-200 rounded-2xl py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 shadow-xs'
              : 'h-[42px] bg-[#18181B] border-[#27272A] hover:border-[#3F3F46] rounded-[8px] text-[14px] text-[#D4D4D8] placeholder-[#909099] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20'
          }`}
        />
      </div>

      {/* ── Active Filter Rounded Loading Indicator (All Dropdowns & Search) ── */}
      {isFiltering && !isLoading && (
        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12px] font-medium ${
          isLight
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : 'bg-[#141416] border-[#27272A] text-[#A78BFA]'
        }`}>
          <CommonLoadingBar size="w-5 h-5" />
          <span>Filtering courts from server...</span>
        </div>
      )}

      {/* ── Courts Grid Display ── */}
      {isLoading ? (
        <div className={`p-12 text-center space-y-3 rounded-[12px] border ${isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#141416] border-[#27272A]'}`}>
          <CommonLoadingBar />
          <h3 className={`text-[14px] font-medium ${isLight ? 'text-slate-800 font-bold' : 'text-[#FAFAFA]'}`}>Loading Courts & Arena Specifications...</h3>
        </div>
      ) : filteredCourts.length === 0 ? (
        <div className={`p-12 text-center space-y-3 rounded-[12px] border ${isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#141416] border-[#27272A]'}`}>
          <Layers className={`w-9 h-9 mx-auto ${isLight ? 'text-emerald-600' : 'text-[#62626B]'}`} />
          <h3 className={`text-[15px] font-medium ${isLight ? 'text-slate-800 font-bold' : 'text-[#FAFAFA]'}`}>No Courts Found</h3>
          <p className={`text-[13px] max-w-sm mx-auto ${isLight ? 'text-slate-500' : 'text-[#A1A1AA]'}`}>
            {hasActiveFilters
              ? 'No courts match your selected filters. Try resetting a dropdown or search term.'
              : 'Click "Add New Court" above to configure your first playing turf or ground.'}
          </p>
        </div>
      ) : (
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 transition-opacity duration-150 ${isFiltering ? 'opacity-65' : 'opacity-100'}`}>
          {filteredCourts.map((crt) => {
            const surfaceInfo = getSurfaceBadge(crt.surface_type);
            const displayName = crt.court_name || crt.courtNumber || 'Unnamed Court';
            const displayVenue = crt.venue_name || crt.turfName || 'Main Venue';
            const matchedCatObj = categories.find((c) => String(c.id) === String(crt.category_id));
            const displayCategory =
              (crt.category_name && crt.category_name !== 'Sport Category' ? crt.category_name : null) ||
              matchedCatObj?.category_name ||
              matchedCatObj?.name ||
              'Sport Category';
            const firstImage =
              crt.images && crt.images.length > 0
                ? crt.images[0].imageUrl || (crt.images[0] as any).image_url
                : null;

            return (
              <div
                key={crt.id}
                className={`relative rounded-[12px] border transition-colors duration-[180ms] flex flex-col justify-between overflow-hidden group ${
                  isLight
                    ? 'rounded-3xl bg-white border-slate-200/90 shadow-sm hover:border-emerald-300 hover:shadow-md'
                    : 'bg-[#141416] border-[#27272A] hover:border-[#3F3F46]'
                }`}
              >
                {/* Court Image Banner */}
                {firstImage ? (
                  <div className={`relative h-44 w-full overflow-hidden ${isLight ? 'bg-slate-100' : 'bg-[#09090B]'}`}>
                    <img
                      src={firstImage}
                      alt={displayName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25" />
                    <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/75 text-[#FAFAFA] border border-white/10 backdrop-blur-xs flex items-center gap-1">
                      <ImageIcon className={`w-3 h-3 ${isLight ? 'text-emerald-400' : 'text-[#A78BFA]'}`} />
                      <span>{crt.images!.length} {crt.images!.length === 1 ? 'Photo' : 'Photos'}</span>
                    </span>
                    <span
                      className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium uppercase shrink-0 backdrop-blur-xs ${
                        crt.status === 'ACTIVE'
                          ? (isLight ? 'bg-emerald-500/90 text-white shadow-xs' : 'bg-[#09090B]/85 text-[#34D399] border border-[#34D399]/35')
                          : (isLight ? 'bg-rose-500/90 text-white shadow-xs' : 'bg-[#09090B]/85 text-[#F87171] border border-[#F87171]/35')
                      }`}
                    >
                      {crt.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                ) : (
                  <div className={`relative h-20 w-full p-4 flex items-end justify-between border-b ${
                    isLight
                      ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 border-transparent'
                      : 'bg-[#18181B] border-[#27272A]'
                  }`}>
                    <div className={`flex items-center gap-1.5 text-[12px] font-medium ${isLight ? 'text-white/90 font-semibold' : 'text-[#A1A1AA]'}`}>
                      <Layers className={`w-4 h-4 ${isLight ? 'text-emerald-200' : 'text-[#A78BFA]'}`} />
                      <span>{surfaceInfo.label}</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium uppercase shrink-0 ${
                        crt.status === 'ACTIVE'
                          ? (isLight ? 'bg-emerald-400 text-emerald-950 font-bold' : 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25')
                          : (isLight ? 'bg-rose-400 text-rose-950 font-bold' : 'bg-[#F87171]/10 text-[#F87171] border border-[#F87171]/25')
                      }`}
                    >
                      {crt.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                )}

                <div className="p-5 sm:p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-[10px] border flex items-center justify-center shrink-0 ${
                          isLight
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-700 font-bold'
                            : 'bg-[rgba(139,92,246,0.12)] border-[rgba(139,92,246,0.25)] text-[#A78BFA]'
                        }`}>
                          <Layers className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className={`text-[15px] leading-tight ${isLight ? 'text-sm font-extrabold text-slate-900' : 'font-medium text-[#FAFAFA]'}`}>
                            {displayName}
                          </h3>
                          <p className={`text-[12px] flex items-center gap-1 mt-0.5 ${isLight ? 'text-slate-500' : 'text-[#909099]'}`}>
                            <Building2 className={`w-3 h-3 shrink-0 ${isLight ? 'text-slate-400' : 'text-[#909099]'}`} />
                            <span className="truncate max-w-[150px]">{displayVenue}</span>
                          </p>
                        </div>
                      </div>

                      {!firstImage && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium uppercase shrink-0 ${
                            crt.status === 'ACTIVE'
                              ? (isLight ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25')
                              : (isLight ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/25')
                          }`}
                        >
                          {crt.status}
                        </span>
                      )}
                    </div>

                    {/* Sport Category & Surface */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-[12px] font-medium border ${
                        isLight ? 'bg-slate-100 text-slate-700 border-slate-200 font-bold text-[11px]' : 'bg-[#18181B] text-[#E4E4E7] border-[#27272A]'
                      }`}>
                        <Trophy className={`w-3 h-3 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                        {displayCategory}
                      </span>

                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-[6px] text-[12px] font-medium border ${surfaceInfo.badge}`}
                      >
                        {surfaceInfo.label}
                      </span>
                    </div>

                    {/* Capacity & Description */}
                    <div className="space-y-2">
                      <div className={`p-3 rounded-[8px] border flex items-center justify-between text-[13px] ${
                        isLight ? 'bg-slate-50 border-slate-100 text-xs' : 'bg-[#18181B] border-[#27272A]'
                      }`}>
                        <span className={`flex items-center gap-1.5 ${isLight ? 'text-slate-500 font-medium' : 'text-[#A1A1AA]'}`}>
                          <Users className={`w-3.5 h-3.5 ${isLight ? 'text-slate-400' : 'text-[#909099]'}`} />
                          Player Capacity:
                        </span>
                        <span className={isLight ? 'font-extrabold text-slate-900' : 'font-medium text-[#FAFAFA]'}>
                          {crt.max_players ? `${crt.max_players} Players` : 'Standard'}
                        </span>
                      </div>

                      {crt.description && (
                        <p className={`text-[12px] line-clamp-2 leading-relaxed ${isLight ? 'text-slate-500 text-[11px]' : 'text-[#909099]'}`}>
                          {crt.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons Strip */}
                  <div className={`pt-3 border-t flex items-center justify-between gap-2 ${isLight ? 'border-slate-100' : 'border-[#27272A]'}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePhotoIdx(0);
                        setViewingCourt(crt);
                      }}
                      className={`px-2.5 py-1.5 rounded-[8px] text-[13px] font-medium flex items-center gap-1 cursor-pointer transition-colors ${
                        isLight
                          ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326]'
                      }`}
                      title="View Specifications"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={togglingStatusCourtId === crt.id}
                        onClick={() => handleToggleStatus(crt)}
                        className={`px-2.5 py-1.5 rounded-[8px] text-[12px] font-medium border transition-colors cursor-pointer flex items-center gap-1.5 ${
                          togglingStatusCourtId === crt.id
                            ? (isLight ? 'opacity-70 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-500' : 'opacity-70 cursor-not-allowed bg-[#18181B] border-[#27272A] text-[#909099]')
                            : crt.status === 'ACTIVE'
                            ? (isLight ? 'border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 font-bold' : 'border-[#F87171]/25 text-[#F87171] bg-[#F87171]/10 hover:bg-[#F87171]/20')
                            : (isLight ? 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold' : 'border-[#34D399]/25 text-[#34D399] bg-[#34D399]/10 hover:bg-[#34D399]/20')
                        }`}
                        title={crt.status === 'ACTIVE' ? 'Deactivate Court' : 'Activate Court'}
                      >
                        {togglingStatusCourtId === crt.id ? (
                          <>
                            <CommonLoadingBar size="w-4 h-4" />
                            <span>Updating...</span>
                          </>
                        ) : (
                          <span>{crt.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}</span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(crt)}
                        className={`p-1.5 rounded-[8px] border transition-colors cursor-pointer ${
                          isLight
                            ? 'text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 border-slate-200 hover:border-emerald-200'
                            : 'text-[#A78BFA] bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.2)] border-[rgba(139,92,246,0.25)]'
                        }`}
                        title="Edit Court"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setCourtToDelete(crt)}
                        className={`p-1.5 rounded-[8px] border transition-colors cursor-pointer ${
                          isLight
                            ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 border-slate-200 hover:border-rose-200'
                            : 'text-[#F87171] bg-[#F87171]/10 hover:bg-[#F87171]/20 border-[#F87171]/25'
                        }`}
                        title="Delete Court"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── MODAL: Add / Edit Court ── */}
      <CommonModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingCourt(null);
        }}
        title={editingCourt ? `Edit Court: ${editingCourt.court_name || editingCourt.courtNumber}` : 'Add New Court Ground'}
        subtitle="Specify parent venue, sport category, court label, surface material, player capacity, description, and photos."
        icon={<Layers className="w-5 h-5" />}
        maxWidth="xl"
        theme={modalTheme}
      >
        <form onSubmit={handleSubmitCourt} noValidate className="space-y-4 text-[13px]">
          {/* Parent Venue (venue_id FK -> venues) */}
          <div className="space-y-2">
            <label className={`block font-medium ${isLight ? 'text-slate-700 font-bold text-xs' : 'text-[#E4E4E7]'}`}>
              Parent Venue (venue_id) <span className={isLight ? 'text-rose-500' : 'text-[#F87171]'}>*</span>
            </label>
            <select
              value={formData.venue_id}
              onChange={(e) => {
                const selected = venues.find((v) => String(v.id) === e.target.value);
                setFormData({
                  ...formData,
                  venue_id: e.target.value,
                  venue_name: selected ? (selected.venue_name || selected.name) : '',
                });
                clearCourtError('venue_id');
              }}
              className={`w-full border rounded-[8px] px-3.5 focus:outline-none ${
                isLight
                  ? 'bg-slate-50 border-slate-200 rounded-xl py-2.5 text-slate-900 font-medium focus:border-emerald-500 focus:bg-white text-xs'
                  : 'h-[42px] bg-[#141416] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 text-[14px]'
              }`}
            >
              <option value="" disabled className={isLight ? '' : 'bg-[#1C1C1F] text-[#909099]'}>-- Select Parent Venue --</option>
              {venues.length > 0 ? (
                venues.map((t) => (
                  <option key={t.id} value={String(t.id)} className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>
                    {t.venue_name || t.name} (ID: #{t.id})
                  </option>
                ))
              ) : (
                <option value="1" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>Apex Arena Ground (Default Venue)</option>
              )}
            </select>
            {courtErrors.venue_id && <p className="text-[11px] font-medium text-rose-500">{courtErrors.venue_id}</p>}
          </div>

          {/* Sport Category (category_id FK -> categories) with inline Owner Add */}
          <div className={`space-y-2 p-3.5 rounded-[12px] border ${
            isLight ? 'bg-emerald-50/50 border-emerald-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'
          }`}>
            <div className="flex items-center justify-between">
              <label className={`font-medium flex items-center gap-1.5 ${isLight ? 'font-bold text-slate-800 text-xs' : 'text-[#E4E4E7]'}`}>
                <Trophy className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                <span>Sport Category (category_id)</span>
                <span className={isLight ? 'text-rose-500' : 'text-[#F87171]'}>*</span>
              </label>

              {!showAddCategoryInline && (
                <button
                  type="button"
                  onClick={() => setShowAddCategoryInline(true)}
                  className={`text-xs font-medium flex items-center gap-1 cursor-pointer px-2.5 py-1 rounded-[8px] border transition-all ${
                    isLight
                      ? 'font-bold text-emerald-600 hover:text-emerald-700 bg-white border-emerald-200 shadow-2xs hover:shadow-xs'
                      : 'text-[#A78BFA] hover:text-[#FAFAFA] bg-[rgba(139,92,246,0.12)] border-[rgba(139,92,246,0.25)]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Add New Sport Category</span>
                </button>
              )}
            </div>

            {/* Dropdown to select category */}
            <select
              value={formData.category_id}
              onChange={(e) => {
                const selected = categories.find((c) => String(c.id) === e.target.value);
                setFormData({
                  ...formData,
                  category_id: e.target.value,
                  category_name: selected ? (selected.category_name || selected.name || '') : '',
                });
                clearCourtError('category_id');
              }}
              className={`w-full border rounded-[8px] px-3.5 focus:outline-none ${
                isLight
                  ? 'bg-white border-slate-200 rounded-xl py-2.5 text-slate-900 font-medium focus:border-emerald-500 text-xs'
                  : 'h-[42px] bg-[#18181B] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 text-[14px]'
              }`}
            >
              <option value="" disabled className={isLight ? '' : 'bg-[#1C1C1F] text-[#909099]'}>-- Select Sport Category --</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)} className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>
                  {c.category_name || c.name}
                </option>
              ))}
            </select>
            {courtErrors.category_id && <p className="text-[11px] font-medium text-rose-500">{courtErrors.category_id}</p>}

            {/* Inline Category Creator */}
            {showAddCategoryInline && (
              <div className={`p-3 rounded-[10px] border space-y-3 mt-2 ${
                isLight ? 'bg-white border-emerald-200 shadow-xs' : 'bg-[#18181B] border-[#303034]'
              }`}>
                <div className={`flex items-center justify-between border-b pb-2 ${isLight ? 'border-emerald-100' : 'border-[#27272A]'}`}>
                  <span className={`font-medium text-xs flex items-center gap-1.5 ${isLight ? 'font-bold text-emerald-800' : 'text-[#FAFAFA]'}`}>
                    <Plus className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                    Add New Sport Category
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAddCategoryInline(false)}
                    className={`p-1 rounded-[6px] cursor-pointer ${isLight ? 'text-slate-400 hover:text-slate-600 hover:bg-slate-100' : 'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#232326]'}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label className={`block text-[12px] font-medium mb-1.5 ${isLight ? 'text-slate-600 font-semibold text-[11px]' : 'text-[#E4E4E7]'}`}>
                    Category Name <span className={isLight ? 'text-rose-500' : 'text-[#F87171]'}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pickleball, Box Cricket, Football"
                    value={newCatName}
                    onChange={(e) => {
                      setNewCatName(e.target.value);
                      if (categoryError) setCategoryError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreateCategory(e);
                      }
                    }}
                    className={`w-full border rounded-[8px] px-3 outline-none ${
                      isLight
                        ? 'bg-slate-50 border-slate-200 p-2.5 text-xs text-slate-800 focus:bg-white focus:border-emerald-500 font-medium'
                        : 'h-[40px] bg-[#141416] border-[#27272A] text-[13px] text-[#D4D4D8] placeholder-[#909099] focus:border-[#A78BFA]'
                    }`}
                    autoFocus
                  />
                  {categoryError && <p className="text-[11px] font-medium text-rose-500 mt-1">{categoryError}</p>}
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddCategoryInline(false)}
                    className={`px-3 py-1.5 rounded-[8px] font-medium cursor-pointer text-xs ${
                      isLight ? 'text-slate-600 hover:bg-slate-100 font-semibold' : 'bg-[#27272A] hover:bg-[#323236] text-[#FAFAFA] border border-[#3F3F46]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isAddingCategory || !newCatName.trim()}
                    onClick={handleCreateCategory}
                    className={`px-3.5 py-1.5 rounded-[8px] text-white font-medium cursor-pointer text-xs flex items-center gap-1.5 disabled:opacity-50 ${
                      isLight ? 'bg-emerald-600 hover:bg-emerald-500 font-bold shadow-2xs' : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                    }`}
                  >
                    {isAddingCategory ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3 h-3" />
                    )}
                    <span>Save & Select Category</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Court Name (court_name VARCHAR) */}
          <div className="space-y-2">
            <label className={`block font-medium ${isLight ? 'font-bold text-slate-700 text-xs' : 'text-[#E4E4E7]'}`}>
              Court Name / Label (court_name) <span className={isLight ? 'text-rose-500' : 'text-[#F87171]'}>*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Court #1 (Night Arena) or Pitch A"
              value={formData.court_name}
              onChange={(e) => {
                setFormData({ ...formData, court_name: e.target.value });
                clearCourtError('court_name');
              }}
              className={`w-full border rounded-[8px] px-3.5 focus:outline-none ${
                isLight
                  ? 'bg-slate-50 border-slate-200 rounded-xl py-2.5 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white font-medium text-xs'
                  : 'h-[42px] bg-[#141416] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] placeholder-[#909099] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 text-[14px]'
              }`}
            />
            {courtErrors.court_name && <p className="text-[11px] font-medium text-rose-500">{courtErrors.court_name}</p>}
          </div>

          {/* Surface Type ENUM & Max Players */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* surface_type ENUM('TURF','MAT','CONCRETE') */}
            <div className="space-y-2">
              <label className={`block font-medium ${isLight ? 'font-bold text-slate-700 text-xs' : 'text-[#E4E4E7]'}`}>
                Surface Type (surface_type) <span className={isLight ? 'text-rose-500' : 'text-[#F87171]'}>*</span>
              </label>
              <select
                value={formData.surface_type}
                onChange={(e) => setFormData({ ...formData, surface_type: e.target.value as SurfaceType })}
                className={`w-full border rounded-[8px] px-3.5 focus:outline-none ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 rounded-xl py-2.5 text-slate-900 focus:border-emerald-500 focus:bg-white font-medium text-xs'
                    : 'h-[42px] bg-[#141416] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 text-[14px]'
                }`}
              >
                <option value="TURF" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>TURF (Synthetic Turf Grass)</option>
                <option value="MAT" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>MAT (Shock Absorbing Mat)</option>
                <option value="CONCRETE" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>CONCRETE (Hard Concrete Pitch)</option>
              </select>
            </div>

            {/* max_players INTEGER */}
            <div className="space-y-2">
              <label className={`block font-medium ${isLight ? 'font-bold text-slate-700 text-xs' : 'text-[#E4E4E7]'}`}>
                Player Capacity (max_players) <span className={isLight ? 'text-rose-500' : 'text-[#F87171]'}>*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="2"
                  max="100"
                  placeholder="e.g. 14"
                  value={formData.max_players}
                  onChange={(e) => {
                    setFormData({ ...formData, max_players: parseInt(e.target.value) || 0 });
                    clearCourtError('max_players');
                  }}
                  className={`w-full border rounded-[8px] pl-3.5 pr-16 focus:outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 rounded-xl py-2.5 text-slate-900 focus:border-emerald-500 focus:bg-white font-medium text-xs'
                      : 'h-[42px] bg-[#141416] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 text-[14px]'
                  }`}
                />
                <span className={`absolute right-3 top-1/2 -translate-y-1/2 font-medium text-xs pointer-events-none ${isLight ? 'text-slate-400' : 'text-[#909099]'}`}>
                  Players
                </span>
              </div>
              {courtErrors.max_players && <p className="text-[11px] font-medium text-rose-500">{courtErrors.max_players}</p>}
            </div>
          </div>

          {/* Description (description TEXT) */}
          <div className="space-y-2">
            <label className={`block font-medium ${isLight ? 'font-bold text-slate-700 text-xs' : 'text-[#E4E4E7]'}`}>
              Court Description (description)
            </label>
            <textarea
              rows={3}
              placeholder="Provide court features, boundary dimensions, LED floodlights, or playing rules..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className={`w-full border rounded-[8px] py-2.5 px-3.5 focus:outline-none resize-none ${
                isLight
                  ? 'bg-slate-50 border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white font-medium text-xs'
                  : 'bg-[#141416] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] placeholder-[#909099] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 text-[14px]'
              }`}
            />
          </div>

          {/* Status */}
          <div className="space-y-2">
            <label className={`block font-medium ${isLight ? 'font-bold text-slate-700 text-xs' : 'text-[#E4E4E7]'}`}>Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
              className={`w-full border rounded-[8px] px-3.5 focus:outline-none ${
                isLight
                  ? 'bg-slate-50 border-slate-200 rounded-xl py-2.5 text-slate-900 focus:border-emerald-500 focus:bg-white font-medium text-xs'
                  : 'h-[42px] bg-[#141416] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20 text-[14px]'
              }`}
            >
              <option value="ACTIVE" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>Active</option>
              <option value="INACTIVE" className={isLight ? '' : 'bg-[#1C1C1F] text-[#FAFAFA]'}>Inactive</option>
            </select>
          </div>

          {/* ── Multiple Court Images Upload (Cloudinary via http://localhost:3040/api/court/create) ── */}
          <div className={`space-y-2.5 p-3.5 rounded-[12px] border ${
            isLight ? 'bg-emerald-50/40 border-emerald-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'
          }`}>
            <div className="flex items-center justify-between">
              <label className={`font-medium flex items-center gap-1.5 text-xs ${isLight ? 'font-bold text-slate-800' : 'text-[#E4E4E7]'}`}>
                <Camera className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                <span>Court Photos & Images</span>
                <span className={`text-[11px] font-normal ${isLight ? 'text-slate-500' : 'text-[#909099]'}`}>
                  (Upload multiple turf/pitch photos)
                </span>
              </label>
              {files.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelectedFiles}
                  className={`text-[11px] font-medium cursor-pointer ${isLight ? 'text-rose-600 hover:text-rose-700 font-semibold' : 'text-[#F87171] hover:text-[#FAFAFA]'}`}
                >
                  Clear All ({files.length})
                </button>
              )}
            </div>

            {/* Drop / Browse Upload Area */}
            <label className={`border-2 border-dashed rounded-[10px] p-4 flex flex-col items-center justify-center cursor-pointer transition-all group ${
              isLight
                ? 'border-emerald-300 hover:border-emerald-500 bg-white hover:bg-emerald-50/20 rounded-xl'
                : 'border-[#27272A] hover:border-[#A78BFA] bg-[#18181B] hover:bg-[#232326]'
            }`}>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className={`w-9 h-9 rounded-full flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform ${
                isLight ? 'bg-emerald-50 text-emerald-600' : 'bg-[rgba(139,92,246,0.12)] text-[#A78BFA]'
              }`}>
                <Upload className="w-4 h-4" />
              </div>
              <p className={`text-xs ${isLight ? 'font-bold text-slate-800' : 'font-medium text-[#FAFAFA]'}`}>
                Click to browse or drop court photos
              </p>
              <p className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-400 text-[10px]' : 'text-[#909099]'}`}>
                PNG, JPG, WebP up to 10MB per file (Saved to Cloudinary)
              </p>
            </label>

            {/* Selected New Previews Grid with removeSelectedFiles */}
            {filePreviews.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className={`text-[11px] font-medium block ${isLight ? 'font-bold text-emerald-800' : 'text-[#A78BFA]'}`}>
                  Selected Photos for Upload ({filePreviews.length})
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {filePreviews.map((url, idx) => (
                    <div
                      key={idx}
                      className={`relative group rounded-[8px] overflow-hidden aspect-video border ${
                        isLight ? 'bg-slate-100 border-slate-200 shadow-2xs rounded-xl' : 'bg-[#09090B] border-[#27272A]'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Court preview ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeSelectedFiles(idx)}
                        className="absolute top-1 right-1 p-1 rounded-full bg-[#B91C1C]/90 text-white hover:bg-[#991B1B] cursor-pointer opacity-90 hover:opacity-100 transition-opacity"
                        title="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-medium bg-black/75 text-white">
                        Photo #{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Existing Uploaded Images when Editing */}
            {editingCourt && editingCourt.images && editingCourt.images.length > 0 && (
              <div className={`space-y-1.5 pt-2 border-t ${isLight ? 'border-emerald-100' : 'border-[#27272A]'}`}>
                <span className={`text-[11px] font-medium block ${isLight ? 'font-bold text-slate-700' : 'text-[#A1A1AA]'}`}>
                  Current Photos in Arena ({editingCourt.images.length})
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {editingCourt.images.map((img, i) => {
                    const src = img.imageUrl || (img as any).image_url;
                    return (
                      <div
                        key={img.id || i}
                        className={`rounded-[8px] overflow-hidden aspect-video border ${isLight ? 'bg-slate-100 border-slate-200 rounded-xl' : 'bg-[#09090B] border-[#27272A]'}`}
                      >
                        <img src={src} alt="Court" className="w-full h-full object-cover" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Modal Action Buttons */}
          <div className={`pt-4 border-t flex justify-end gap-3 ${isLight ? 'border-slate-100' : 'border-[#27272A]'}`}>
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                setEditingCourt(null);
              }}
              className={`h-10 px-4 rounded-[8px] font-medium cursor-pointer transition-colors ${
                isLight
                  ? 'px-5 py-2.5 rounded-xl font-bold bg-slate-100 hover:bg-slate-200 text-slate-700'
                  : 'bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] text-[#FAFAFA] text-[14px]'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`h-10 px-5 rounded-[8px] font-medium text-white cursor-pointer disabled:opacity-50 transition-colors flex items-center gap-2 ${
                isLight
                  ? 'px-6 py-2.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-600/20'
                  : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-[14px]'
              }`}
            >
              {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
              <span>{editingCourt ? 'Save Changes' : 'Add Court Ground'}</span>
            </button>
          </div>
        </form>
      </CommonModal>

      {/* ── MODAL: View Court Details ── */}
      <CommonModal
        isOpen={!!viewingCourt}
        onClose={() => setViewingCourt(null)}
        title={viewingCourt?.court_name || viewingCourt?.courtNumber}
        subtitle={viewingCourt?.venue_name || viewingCourt?.turfName}
        icon={<Layers className="w-5 h-5" />}
        maxWidth="md"
        theme={modalTheme}
      >
        {viewingCourt && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-2 gap-3">
              <div className={`p-3.5 rounded-[10px] border space-y-1 ${isLight ? 'bg-slate-50 border-slate-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'}`}>
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Status</span>
                <p className={`font-semibold text-[14px] ${
                  viewingCourt.status === 'ACTIVE'
                    ? (isLight ? 'text-emerald-700' : 'text-[#34D399]')
                    : (isLight ? 'text-rose-600' : 'text-[#F87171]')
                }`}>
                  {viewingCourt.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                </p>
              </div>

              <div className={`p-3.5 rounded-[10px] border space-y-1 ${isLight ? 'bg-slate-50 border-slate-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'}`}>
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Sport Category</span>
                <p className={`font-medium text-[14px] flex items-center gap-1.5 ${isLight ? 'text-slate-900 font-bold' : 'text-[#FAFAFA]'}`}>
                  <Trophy className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                  {viewingCourt.category_name || 'Standard'}
                </p>
              </div>

              <div className={`p-3.5 rounded-[10px] border space-y-1 ${isLight ? 'bg-slate-50 border-slate-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'}`}>
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Surface Material</span>
                <p className={`font-medium text-[13px] ${isLight ? 'text-slate-900 font-bold text-xs' : 'text-[#FAFAFA]'}`}>
                  {getSurfaceBadge(viewingCourt.surface_type).label}
                </p>
              </div>

              <div className={`p-3.5 rounded-[10px] border space-y-1 ${isLight ? 'bg-slate-50 border-slate-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'}`}>
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Max Players</span>
                <p className={`font-medium text-[13px] flex items-center gap-1.5 ${isLight ? 'text-slate-900 font-bold text-xs' : 'text-[#FAFAFA]'}`}>
                  <Users className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                  {viewingCourt.max_players} Players
                </p>
              </div>
            </div>

            {/* Court Photos Gallery */}
            {viewingCourt.images && viewingCourt.images.length > 0 && (
              <div className={`space-y-2 p-3.5 rounded-[10px] border ${isLight ? 'bg-slate-50 border-slate-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'}`}>
                <span className={`text-[11px] font-medium uppercase flex items-center gap-1.5 ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>
                  <ImageIcon className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                  <span>Court Photos ({viewingCourt.images.length})</span>
                </span>

                {/* Main Large Image */}
                <div className={`relative rounded-[10px] overflow-hidden aspect-video ${isLight ? 'bg-slate-200 rounded-2xl' : 'bg-[#09090B]'}`}>
                  <img
                    src={
                      viewingCourt.images[activePhotoIdx]?.imageUrl ||
                      (viewingCourt.images[activePhotoIdx] as any)?.image_url ||
                      viewingCourt.images[0]?.imageUrl
                    }
                    alt="Court View"
                    className="w-full h-full object-cover"
                  />
                  {viewingCourt.images.length > 1 && (
                    <div className="absolute inset-0 flex items-center justify-between p-2 pointer-events-none">
                      <button
                        type="button"
                        onClick={() =>
                          setActivePhotoIdx((prev) =>
                            prev === 0 ? viewingCourt.images!.length - 1 : prev - 1
                          )
                        }
                        className="p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 pointer-events-auto cursor-pointer transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePhotoIdx((prev) =>
                            prev === viewingCourt.images!.length - 1 ? 0 : prev + 1
                          )
                        }
                        className="p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 pointer-events-auto cursor-pointer transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded text-[10px] font-medium bg-black/75 text-white">
                    {activePhotoIdx + 1} / {viewingCourt.images.length}
                  </span>
                </div>

                {/* Thumbnails strip */}
                {viewingCourt.images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1 pt-0.5">
                    {viewingCourt.images.map((img, idx) => {
                      const src = img.imageUrl || (img as any).image_url;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          className={`relative rounded-[8px] overflow-hidden shrink-0 w-16 h-12 border-2 transition-all cursor-pointer ${
                            activePhotoIdx === idx
                              ? (isLight ? 'border-emerald-500 scale-105 shadow-2xs' : 'border-[#8B5CF6]')
                              : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img src={src} alt="Thumb" className="w-full h-full object-cover" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {viewingCourt.description && (
              <div className={`p-3.5 rounded-[10px] border space-y-1 ${isLight ? 'bg-slate-50 border-slate-100 rounded-2xl' : 'bg-[#141416] border-[#27272A]'}`}>
                <span className={`text-[11px] font-medium uppercase block ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Court Description</span>
                <p className={`text-[13px] leading-relaxed whitespace-pre-line ${isLight ? 'text-slate-700 text-xs' : 'text-[#A1A1AA]'}`}>
                  {viewingCourt.description}
                </p>
              </div>
            )}

            <div className={`p-3.5 rounded-[10px] border flex items-center justify-between text-[13px] ${
              isLight ? 'bg-emerald-50 border-emerald-100 rounded-2xl text-xs' : 'bg-[rgba(139,92,246,0.12)] border-[rgba(139,92,246,0.25)]'
            }`}>
              <div className="flex items-center gap-2">
                <CheckCircle2 className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-600' : 'text-[#A78BFA]'}`} />
                <span className={`font-medium ${isLight ? 'text-emerald-950' : 'text-[#FAFAFA]'}`}>Synchronized with match booking engine</span>
              </div>
              <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                isLight ? 'text-emerald-800 bg-white border-emerald-200 text-[10px]' : 'text-[#A78BFA] bg-[#141416] border-[#27272A]'
              }`}>
                Port 3040
              </span>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingCourt(null)}
                className={`h-10 px-5 rounded-[8px] font-medium cursor-pointer transition-colors ${
                  isLight
                    ? 'py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold'
                    : 'bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] text-[#FAFAFA] text-[14px]'
                }`}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </CommonModal>

      {/* ── MODAL: Confirm Delete Court ── */}
      <CommonConfirmModal
        isOpen={!!courtToDelete}
        onClose={() => setCourtToDelete(null)}
        onConfirm={handleConfirmDelete}
        type="deactivate"
        title="Remove Court Ground"
        message={
          <p>
            Are you sure you want to remove court{' '}
            <span className={`font-semibold ${isLight ? 'font-bold text-slate-900' : 'text-[#FAFAFA]'}`}>
              "{courtToDelete?.court_name || courtToDelete?.courtNumber}"
            </span>{' '}
            from{' '}
            <span className={`font-medium ${isLight ? 'font-semibold text-slate-800' : 'text-[#D4D4D8]'}`}>
              {courtToDelete?.venue_name || courtToDelete?.turfName}
            </span>?
          </p>
        }
        confirmText="Yes, Remove Court"
        isLoading={isSubmitting}
        theme={modalTheme}
      />
    </div>
  );
}
