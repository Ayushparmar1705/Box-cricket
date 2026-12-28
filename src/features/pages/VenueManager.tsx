import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Clock,
  ExternalLink,
  Filter,
  Globe2
} from 'lucide-react';
import toast from 'react-hot-toast';

// ── API Services ────────────────────────────────────────────────────────────
// All venue endpoints communicate with facility-service at http://localhost:3040/api/venues
import {
  createVenueApi,
  updateVenueApi,
  fetchMyVenuesApi,
  fetchAdminVenuesPaginatedApi,
  searchVenueApi,
  updateVenueStatusApi,
  type VenueItem
} from '../services/venueService';
import { fetchCitiesApi, type CityItem } from '../services/cityService';
import { fetchCountriesApi, type CountryItem } from '../services/countryService';
import { getCurrentUserId } from '../services/authService';

// ── Reusable Common Components ──────────────────────────────────────────────
import CommonTable, { type TableColumn } from '../../Components/Common/CommonTable';
import CommonModal from '../../Components/Common/CommonModal';
import CommonConfirmModal from '../../Components/Common/CommonConfirmModal';
import CommonForm, { type FormField } from '../../Components/Common/CommonForm';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';
import VenueLocationPicker from '../../Components/Common/VenueLocationPicker';

// ── Default Initial Form State (12 Venue Fields) ───────────────────────────
const initialVenueForm = {
  country_id: '' as number | string,                                    // FK → country table (India only, locked)
  city_id: '' as number | string,                                       // FK → cities table (loaded from API)
  venue_name: '',                                                      // VARCHAR(150)
  description: '',                                                     // TEXT
  address: '',                                                         // TEXT (Street address)
  latitude: 23.04009,                                                  // DECIMAL (GPS Lat)
  longitude: 72.52904,                                                 // DECIMAL (GPS Lng)
  google_map_link: 'https://www.google.com/maps?q=23.04009,72.52904',  // TEXT
  contact_number: '',                                                  // VARCHAR
  email: '',                                                           // VARCHAR
  opening_time: '06:00:00',                                            // TIME
  closing_time: '23:00:00',                                            // TIME
  cancellation_policy: 'Free cancellation up to 4 hours before slot time', // TEXT
  image: null as File | null,                                          // Venue photo
};

interface VenueManagerProps {
  onVenuesUpdated?: () => void;
  showTitle?: boolean;
}

export default function VenueManager({ onVenuesUpdated, showTitle = true }: VenueManagerProps) {
  const location = useLocation();
  const isOwnerPanel = location.pathname.startsWith('/owner-');
  const currentOwnerId = isOwnerPanel ? getCurrentUserId() : null;
  const isLight = isOwnerPanel;
  const tableTheme: 'light' | 'dark' = isLight ? 'light' : 'dark';

  // ============================================================================
  // SECTION 1: COMPONENT STATE
  // Beginner note: useState holds current data that React displays on screen.
  // ============================================================================

  // 1. Venues fetched from backend (http://localhost:3040/api/venues)
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [isLoadingVenues, setIsLoadingVenues] = useState<boolean>(true);

  // 2. Dropdown list of cities & locked India country fetched from location-service
  const [indiaCountry, setIndiaCountry] = useState<CountryItem | null>(null);
  const [isLoadingCountry, setIsLoadingCountry] = useState<boolean>(false);
  const [countryError, setCountryError] = useState<string | null>(null);
  const [availableCities, setAvailableCities] = useState<CityItem[]>([]);
  const [isLoadingCities, setIsLoadingCities] = useState<boolean>(false);
  const [citiesError, setCitiesError] = useState<string | null>(null);

  // 3. Search, filter, and admin pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState<boolean>(true); // true = Active, false = Deactivated
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const pageSize = 10;

  // 4. Form state for adding / editing a venue
  const [venueForm, setVenueForm] = useState(initialVenueForm);
  const [editingVenue, setEditingVenue] = useState<VenueItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // 5. Modals visibility state
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [selectedVenue, setSelectedVenue] = useState<VenueItem | null>(null); // For View Details modal
  const [venueToDelete, setVenueToDelete] = useState<VenueItem | null>(null); // For Confirm Delete modal
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // ============================================================================
  // SECTION 2: API CALLS (VERY LOW TOUGHNESS / BEGINNER FRIENDLY)
  // ============================================================================

  /**
   * API CALL #1: Load Owner's Venues (or Paginated Venues for Admin)
   */
  const loadVenues = async (status: boolean = filterActive, pageToLoad: number = currentPage) => {
    setIsLoadingVenues(true);
    try {
      if (!isOwnerPanel) {
        const res = await fetchAdminVenuesPaginatedApi(status, pageToLoad, pageSize, searchQuery);
        setVenues(res.data || []);
        setCurrentPage(res.currentPage);
        setTotalPages(Math.max(1, res.totalPages));
        setTotalItems(res.totalItems);
      } else {
        const response = await fetchMyVenuesApi(status, currentOwnerId);
        const list = Array.isArray(response) ? response : (response?.data || []);
        const filteredList = currentOwnerId
          ? list.filter((v: VenueItem) => Number(v.owner_id) === Number(currentOwnerId))
          : list;
        setVenues(filteredList);
        setTotalItems(filteredList.length);
      }
      if (onVenuesUpdated) onVenuesUpdated();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load venues');
      setVenues([]);
    } finally {
      setIsLoadingVenues(false);
    }
  };

  /**
   * API CALL #1A: Fetch India country record for the disabled Country dropdown
   * Stored in database (venues.country_id) on venue create/update.
   */
  const loadCountry = useCallback(async (showErrorToast: boolean = false) => {
    setIsLoadingCountry(true);
    setCountryError(null);
    try {
      const res = await fetchCountriesApi(true);
      const list = Array.isArray(res) ? res : (res?.data || []);
      const india = list.find(
        (c) =>
          (c.country_code || '').trim().toUpperCase() === 'IN' ||
          (c.country_name || c.name || '').trim().toLowerCase() === 'india'
      ) || null;
      setIndiaCountry(india);
      if (india?.id) {
        setVenueForm((prev) => ({ ...prev, country_id: Number(india.id) }));
      } else {
        setCountryError('India country record not found');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load country';
      setCountryError(message);
      if (showErrorToast) {
        toast.error(message);
      }
    } finally {
      setIsLoadingCountry(false);
    }
  }, []);

  /**
   * API CALL #1B: Fetch active cities for the Select City dropdown
   * Called on mount and whenever the Add/Edit Venue modal opens.
   */
  const loadCities = useCallback(async (selectFirstIfEmpty: boolean = false, showErrorToast: boolean = false) => {
    setIsLoadingCities(true);
    setCitiesError(null);
    try {
      const res = await fetchCitiesApi(true);
      const cityList = Array.isArray(res) ? res : (res?.data || []);
      setAvailableCities(cityList);
      if (selectFirstIfEmpty && cityList.length > 0) {
        setVenueForm((prev) => {
          const currentValid = cityList.some((c) => String(c.id) === String(prev.city_id));
          return currentValid ? prev : { ...prev, city_id: Number(cityList[0].id) };
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load cities';
      setCitiesError(message);
      if (showErrorToast) {
        toast.error(message);
      }
    } finally {
      setIsLoadingCities(false);
    }
  }, []);

  /**
   * Run once on page load:
   * 1. Fetch India country and cities for dropdowns
   * 2. Load the active venues table
   */
  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadCountry(false);
      void loadCities(true, false);
      void loadVenues(filterActive);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  /**
   * API CALL #2: Add New Venue
   * Calls: POST http://localhost:3040/api/venues
   */
  const [venueFormErrors, setVenueFormErrors] = useState<Record<string, string>>({});

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: Record<string, string> = {};
    const venueName = venueForm.venue_name.trim();
    if (!venueName) {
      nextErrors.venue_name = 'Please enter a Venue Name';
    } else if (venueName.length < 3) {
      nextErrors.venue_name = 'Venue Name must be at least 3 characters';
    } else if (venueName.length > 150) {
      nextErrors.venue_name = 'Venue Name cannot exceed 150 characters';
    }

    const resolvedCountryId = Number(venueForm.country_id || indiaCountry?.id || 0);
    if (!resolvedCountryId) {
      nextErrors.country_id = 'Country (India) could not be loaded. Please click Retry and try again.';
    }

    if (!venueForm.city_id || Number(venueForm.city_id) <= 0) {
      nextErrors.city_id = 'Please select a City from the dropdown';
    }

    const address = venueForm.address.trim();
    if (!address) {
      nextErrors.address = 'Please enter the street address';
    } else if (address.length < 5) {
      nextErrors.address = 'Please enter a complete address (at least 5 characters)';
    }

    const lat = Number(venueForm.latitude);
    const lng = Number(venueForm.longitude);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      nextErrors.latitude = 'Please enter a valid Latitude between -90 and 90';
    }
    if (isNaN(lng) || lng < -180 || lng > 180) {
      nextErrors.longitude = 'Please enter a valid Longitude between -180 and 180';
    }

    const contactNumber = venueForm.contact_number.trim();
    const cleanPhone = contactNumber.replace(/\D/g, '');
    if (!contactNumber) {
      nextErrors.contact_number = 'Please enter a contact phone number';
    } else if (cleanPhone.length < 10) {
      nextErrors.contact_number = 'Phone number must have at least 10 digits';
    }

    const email = venueForm.email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      nextErrors.email = 'Please enter a contact email address';
    } else if (!emailRegex.test(email)) {
      nextErrors.email = 'Please enter a valid email address (e.g. owner@example.com)';
    }

    if (!venueForm.opening_time) {
      nextErrors.opening_time = 'Please set an opening time';
    }
    if (!venueForm.closing_time) {
      nextErrors.closing_time = 'Please set a closing time';
    } else if (venueForm.opening_time && venueForm.opening_time === venueForm.closing_time) {
      nextErrors.closing_time = 'Opening time and closing time cannot be the same';
    } else if (venueForm.opening_time && venueForm.opening_time > venueForm.closing_time) {
      nextErrors.closing_time = 'Opening time must be earlier than closing time';
    }

    if (Object.keys(nextErrors).length > 0) {
      setVenueFormErrors(nextErrors);
      return;
    }

    setVenueFormErrors({});
    setIsSubmitting(true);
    try {
      const payload = {
        venue_name: venueForm.venue_name.trim().slice(0, 150),
        name: venueForm.venue_name.trim().slice(0, 150),
        country_id: resolvedCountryId,
        country: resolvedCountryId,
        city_id: Number(venueForm.city_id),
        city: Number(venueForm.city_id),
        description: venueForm.description || `${venueForm.venue_name} - Box cricket arena`,
        address: venueForm.address,
        latitude: Number(venueForm.latitude) || 23.04009,
        longitude: Number(venueForm.longitude) || 72.52904,
        google_map_link: venueForm.google_map_link,
        contact_number: venueForm.contact_number,
        phone_number: venueForm.contact_number,
        email: venueForm.email,
        opening_time: venueForm.opening_time,
        closing_time: venueForm.closing_time,
        cancellation_policy: venueForm.cancellation_policy,
        image: venueForm.image,
      };

      if (editingVenue) {
        const response = await updateVenueApi(editingVenue.id, payload);
        toast.success(response.message || `🎉 ${venueForm.venue_name} updated successfully!`);
      } else {
        const response = await createVenueApi(payload);
        toast.success(response.message || `🎉 ${venueForm.venue_name} created successfully!`);
      }

      await loadVenues(filterActive);

      setShowAddModal(false);
      setEditingVenue(null);
      setVenueForm({
        ...initialVenueForm,
        country_id: indiaCountry?.id ? Number(indiaCountry.id) : '',
        city_id: availableCities.length > 0 ? Number(availableCities[0].id) : '',
      });
    } catch (err: any) {
      toast.error(err.message || 'Failed to save venue');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingVenue(null);
    setVenueForm({
      ...initialVenueForm,
      country_id: indiaCountry?.id ? Number(indiaCountry.id) : '',
      city_id: availableCities.length > 0 ? Number(availableCities[0].id) : '',
    });
    setShowAddModal(true);
    void loadCountry(true);
    void loadCities(true, true);
  };

  const handleOpenEdit = (venue: VenueItem) => {
    setEditingVenue(venue);
    setVenueForm({
      country_id: Number(venue.country_id || venue.country || indiaCountry?.id) || '',
      city_id: Number(venue.city_id || venue.city) || '',
      venue_name: venue.venue_name || venue.name || '',
      description: venue.description || '',
      address: venue.address || '',
      latitude: Number(venue.latitude) || 23.04009,
      longitude: Number(venue.longitude) || 72.52904,
      google_map_link: venue.google_map_link || '',
      contact_number: venue.contact_number || venue.phone_number || '',
      email: venue.email || '',
      opening_time: venue.opening_time || '06:00:00',
      closing_time: venue.closing_time || '23:00:00',
      cancellation_policy: venue.cancellation_policy || '',
      image: null,
    });
    setShowAddModal(true);
    void loadCountry(true);
    void loadCities(false, true);
  };

  /**
   * API CALL #3: Toggle Venue Status (Deactivate / Soft Delete OR Restore)
   * Calls: PUT http://localhost:3040/api/venues?venueid=ID&status=true/false
   */
  const handleConfirmStatusChange = async () => {
    if (!venueToDelete) return;
    setIsDeleting(true);
    try {
      if (venueToDelete.is_active === false) {
        // Activate (Restore): Pass true
        await updateVenueStatusApi(venueToDelete.id, true);
        toast.success(`🎉 Venue "${venueToDelete.name}" activated!`);
      } else {
        // Deactivate (Delete): Pass false
        await updateVenueStatusApi(venueToDelete.id, false);
        toast.success(`⚠️ Venue "${venueToDelete.name}" deactivated.`);
      }
      setVenueToDelete(null);
      await loadVenues(filterActive);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update venue status');
    } finally {
      setIsDeleting(false);
    }
  };
  const searchVenue = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (!value.trim()) {
      await loadVenues(filterActive);
      return;
    }
    try {
      const response = await searchVenueApi(value, currentOwnerId);
      const list = Array.isArray(response) ? response : (response?.data || []);
      const filteredList = currentOwnerId
        ? list.filter((v: VenueItem) => Number(v.owner_id) === Number(currentOwnerId))
        : list;
      setVenues(filteredList);
    } catch (err: any) {
      console.warn('Search failed:', err);
    }
  };

  // ============================================================================
  // SECTION 3: TABLE COLUMNS CONFIGURATION
  // ============================================================================
  const venueColumns: TableColumn<VenueItem>[] = [
    {
      header: 'Venue & Address',
      accessor: 'name',
      render: (item: VenueItem) => {
        // Lookup city name using city_id
        const cityName =
          availableCities.find((c) => String(c.id) === String(item.city_id || item.city))
            ?.city_name || `City #${item.city_id || item.city}`;
        const venueTitle = item.venue_name || item.name;

        return (
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 font-bold overflow-hidden border ${
                isLight
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-700 shadow-xs'
                  : 'bg-[rgba(139,92,246,0.12)] border-[rgba(139,92,246,0.25)] text-[#A78BFA]'
              }`}
            >
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={venueTitle} className="w-full h-full object-cover" />
              ) : (
                <Building2 size={18} />
              )}
            </div>
            <div>
              <div
                className={`font-medium text-[14px] ${
                  isLight ? 'text-slate-900 font-bold text-xs sm:text-sm' : 'text-[#FAFAFA]'
                }`}
              >
                {venueTitle}
              </div>
              <div
                className={`text-[12px] flex items-center gap-1 mt-0.5 ${
                  isLight ? 'text-slate-500 text-[11px]' : 'text-[#909099]'
                }`}
              >
                <MapPin size={11} className={isLight ? 'text-emerald-500 shrink-0' : 'text-[#A78BFA] shrink-0'} />
                <span
                  className={`font-medium px-1.5 py-0.5 rounded border ${
                    isLight
                      ? 'text-emerald-800 bg-emerald-50 border-emerald-100'
                      : 'text-[#A78BFA] bg-[rgba(139,92,246,0.12)] border-[rgba(139,92,246,0.25)]'
                  }`}
                >
                  {cityName}
                </span>
                {item.address && (
                  <span className="truncate max-w-[180px]" title={item.address}>
                    • {item.address}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Timings',
      accessor: 'opening_time',
      render: (item: VenueItem) => (
        <div className="text-xs">
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              isLight ? 'text-slate-700 font-semibold' : 'text-[#E4E4E7]'
            }`}
          >
            <Clock size={12} className={isLight ? 'text-amber-500' : 'text-[#FBBF24]'} />
            {item.opening_time} - {item.closing_time}
          </span>
          <span
            className={`block text-[11px] ${
              isLight ? 'text-slate-400 text-[10px] font-medium' : 'text-[#909099]'
            }`}
          >
            Daily Slots
          </span>
        </div>
      ),
    },
    {
      header: 'Contact Info',
      accessor: 'phone_number',
      render: (item: VenueItem) => (
        <div className="text-xs space-y-0.5">
          <div
            className={`font-medium flex items-center gap-1 ${
              isLight ? 'text-slate-800 font-semibold' : 'text-[#E4E4E7]'
            }`}
          >
            <Phone size={12} className={isLight ? 'text-emerald-500' : 'text-[#A78BFA]'} />
            <span>{item.contact_number || item.phone_number}</span>
          </div>
          <div
            className={`text-[12px] truncate max-w-xs flex items-center gap-1 ${
              isLight ? 'text-slate-500 text-[11px]' : 'text-[#909099]'
            }`}
          >
            <Mail size={12} className={isLight ? 'text-slate-400' : 'text-[#909099]'} />
            <span>{item.email}</span>
          </div>
        </div>
      ),
    },
    {
      header: 'GPS & Map',
      accessor: 'google_map_link',
      render: (item: VenueItem) => (
        <div className="text-xs space-y-0.5">
          <div
            className={`text-[12px] font-mono flex items-center gap-1 ${
              isLight ? 'text-slate-500 text-[11px]' : 'text-[#A1A1AA]'
            }`}
          >
            <MapPin size={11} className={isLight ? 'text-emerald-500' : 'text-[#A78BFA]'} />
            <span>
              {Number(item.latitude || 0).toFixed(4)}, {Number(item.longitude || 0).toFixed(4)}
            </span>
          </div>
          {item.google_map_link && (
            <a
              href={item.google_map_link}
              target="_blank"
              rel="noreferrer"
              className={`font-medium underline text-[12px] inline-flex items-center gap-0.5 ${
                isLight ? 'text-emerald-500 hover:text-emerald-400 font-semibold text-[11px]' : 'text-[#A78BFA] hover:text-[#FAFAFA]'
              }`}
            >
              Open in Maps <ExternalLink size={10} />
            </a>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (item: VenueItem) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
            item.is_active !== false
              ? isLight
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[11px] py-1'
                : 'bg-[#34D399]/10 border border-[#34D399]/25 text-[#34D399]'
              : isLight
              ? 'bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[11px] py-1'
              : 'bg-[#F87171]/10 border border-[#F87171]/25 text-[#F87171]'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              item.is_active !== false ? (isLight ? 'bg-emerald-500' : 'bg-[#34D399]') : (isLight ? 'bg-rose-500' : 'bg-[#F87171]')
            }`}
          />
          <span>{item.is_active !== false ? 'Active' : 'Inactive'}</span>
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: 'actions',
    },
  ];

  const handleVenueFormChange = (fieldName: string, value: any) => {
    setVenueForm((prev) => ({ ...prev, [fieldName]: value }));
    setVenueFormErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const venueFormFields: FormField[] = [
    {
      name: 'venue_name',
      label: 'Venue Name (venue_name)',
      type: 'text',
      placeholder: 'e.g. Apex Box Cricket Arena',
      required: true,
      icon: <Building2 size={15} />,
      colSpan: 2,
    },
    {
      name: 'country_id',
      label: 'Country (India Only)',
      type: 'select',
      required: true,
      disabled: true,
      icon: <Globe2 size={15} />,
      colSpan: 1,
      options: indiaCountry
        ? [
            {
              value: String(indiaCountry.id),
              label: `${indiaCountry.country_name || indiaCountry.name || 'India'} (${(indiaCountry.country_code || 'IN').toUpperCase()})`,
            },
          ]
        : [],
      placeholder: isLoadingCountry
        ? 'Loading country...'
        : 'India unavailable',
    },
    {
      name: 'city_id',
      label: 'City',
      type: 'select',
      required: true,
      colSpan: 1,
      options: availableCities.map((c) => {
        const cityName = c.city_name || c.name || `City #${c.id}`;
        const stateName = c.state_name || c.stateName || '';
        return {
          value: String(c.id),
          label: stateName ? `${cityName}, ${stateName}` : cityName,
        };
      }),
      placeholder: isLoadingCities
        ? 'Loading cities...'
        : availableCities.length === 0
        ? 'No active cities loaded'
        : 'Select city',
    },
    {
      name: 'address',
      label: 'Street Address (address)',
      type: 'text',
      placeholder: 'e.g. Plot 12, Link Road, Near Sports Complex, Andheri West',
      required: true,
      icon: <MapPin size={15} />,
      colSpan: 2,
    },
    {
      name: 'locationPicker',
      label: 'Venue Location Map & Coordinates Picker',
      type: 'custom',
      colSpan: 2,
      renderCustom: (formData, onChange) => (
        <div className={`p-3 rounded-[12px] border space-y-2 ${
          isLight ? 'bg-slate-50 border-slate-200/80' : 'bg-[#141416] border-[#27272A]'
        }`}>
          <VenueLocationPicker
            theme={tableTheme}
            value={{
              address: formData.address || '',
              latitude: Number(formData.latitude) || 23.04009,
              longitude: Number(formData.longitude) || 72.52904,
            }}
            onChange={(loc) => {
              onChange('address', loc.address);
              onChange('latitude', loc.latitude);
              onChange('longitude', loc.longitude);
              onChange(
                'google_map_link',
                `https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`
              );
            }}
          />
        </div>
      ),
    },
    {
      name: 'contact_number',
      label: 'Contact Phone (contact_number)',
      type: 'tel',
      placeholder: '+91 98765 43210',
      required: true,
      icon: <Phone size={15} />,
      colSpan: 1,
    },
    {
      name: 'email',
      label: 'Contact Email (email)',
      type: 'email',
      placeholder: 'owner@apexarena.com',
      required: true,
      icon: <Mail size={15} />,
      colSpan: 1,
    },
    {
      name: 'opening_time',
      label: 'Opening Time (opening_time)',
      type: 'time',
      icon: <Clock size={15} />,
      colSpan: 1,
    },
    {
      name: 'closing_time',
      label: 'Closing Time (closing_time)',
      type: 'time',
      icon: <Clock size={15} />,
      colSpan: 1,
    },
    {
      name: 'cancellation_policy',
      label: 'Cancellation Policy (cancellation_policy)',
      type: 'textarea',
      placeholder: 'e.g. Free cancellation up to 4 hours before slot time. No refund for no-shows.',
      rows: 2,
      colSpan: 2,
    },
    {
      name: 'description',
      label: 'Description (description)',
      type: 'textarea',
      placeholder: 'Ground dimensions (e.g. 100ft x 60ft), high-density turf, LED floodlights...',
      rows: 2,
      colSpan: 2,
    },
    {
      name: 'image',
      label: 'Venue Photo (Optional)',
      type: 'file',
      accept: 'image/*',
      colSpan: 2,
    },
  ];

  // ============================================================================
  // SECTION 4: USER INTERFACE (UI) RENDER
  // ============================================================================
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ── Toolbar Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {showTitle && (
          <div>
            <h2 className={`flex items-center gap-2.5 ${
              isLight ? 'text-lg font-bold text-slate-900' : 'text-[26px] font-semibold tracking-[-0.02em] text-[#FAFAFA]'
            }`}>
              <Building2 className={`w-5 h-5 ${isLight ? 'text-emerald-500' : 'text-[#A78BFA]'}`} />
              <span>
                {filterActive ? 'Active Venues' : 'Deactivated Venues'} ({venues.length})
              </span>
            </h2>
            <p className={`mt-1 ${isLight ? 'text-xs text-slate-500' : 'text-[14px] text-[#A1A1AA]'}`}>
              Manage your box cricket grounds and arena locations
            </p>
          </div>
        )}

        <div className="flex items-center gap-3 ml-auto flex-wrap sm:flex-nowrap">
          {/* Active / Inactive Filter */}
          <div className={`flex items-center gap-1.5 border rounded-[8px] px-3 text-[13px] ${
            isLight ? 'py-1.5 bg-white border-slate-200 shadow-xs' : 'h-10 bg-[#18181B] border-[#27272A] hover:border-[#3F3F46]'
          }`}>
            <Filter className={`w-3.5 h-3.5 ${isLight ? 'text-slate-400' : 'text-[#A1A1AA]'}`} />
            <select
              value={filterActive ? 'true' : 'false'}
              onChange={(e) => {
                const isAct = e.target.value === 'true';
                setFilterActive(isAct);
                loadVenues(isAct);
              }}
              className={`bg-transparent font-medium outline-none cursor-pointer ${
                isLight ? 'text-slate-700 font-bold' : 'text-[#E4E4E7]'
              }`}
            >
              <option value="true" className={isLight ? 'text-slate-900 bg-white' : 'text-[#FAFAFA] bg-[#1C1C1F]'}>
                Active Venues
              </option>
              <option value="false" className={isLight ? 'text-slate-900 bg-white' : 'text-[#FAFAFA] bg-[#1C1C1F]'}>
                Deactivated Venues
              </option>
            </select>
          </div>

          {/* Refresh Button */}
          <button
            onClick={() => loadVenues(filterActive)}
            disabled={isLoadingVenues}
            className={`rounded-[8px] border transition-colors duration-[180ms] cursor-pointer disabled:opacity-50 ${
              isLight
                ? 'p-2.5 bg-white border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs'
                : 'h-10 w-10 flex items-center justify-center bg-[#18181B] border-[#27272A] hover:border-[#3F3F46] hover:bg-[#232326] text-[#A1A1AA] hover:text-[#FAFAFA]'
            }`}
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingVenues ? (isLight ? 'animate-spin text-emerald-500' : 'animate-spin text-[#A78BFA]') : ''}`} />
          </button>

          {/* Open Add Venue Modal */}
          <button
            onClick={handleOpenAdd}
            className={`px-4 rounded-[8px] text-white transition-colors duration-[180ms] flex items-center gap-2 cursor-pointer shrink-0 ${
              isLight
                ? 'py-2.5 font-bold text-xs bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-600/20'
                : 'h-10 font-medium text-[14px] bg-[#7C3AED] hover:bg-[#6D28D9]'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>List New Venue</span>
          </button>
        </div>
      </div>

      {/* ── Search Input ── */}
      <div className="relative">
        <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${isLight ? 'text-slate-400' : 'text-[#909099]'}`} />
        <input
          type="text"
          placeholder="Search venue by name, phone, or email..."
          value={searchQuery}
          onChange={(e) => searchVenue(e)}
          className={`w-full border pl-10 pr-4 focus:outline-none transition-all duration-[180ms] ${
            isLight
              ? 'py-2.5 rounded-2xl text-xs bg-white border-slate-200 text-slate-800 placeholder-slate-400 focus:border-emerald-500 shadow-xs'
              : 'h-[42px] rounded-[8px] text-[14px] bg-[#18181B] border-[#27272A] hover:border-[#3F3F46] text-[#D4D4D8] placeholder-[#909099] focus:border-[#A78BFA] focus:ring-2 focus:ring-[#8B5CF6]/20'
          }`}
        />
      </div>

      {/* ── Venues Table View ── */}
      {isLoadingVenues ? (
        <div
          className={`p-12 text-center space-y-3 rounded-[12px] border ${
            isLight
              ? 'bg-white border-slate-200 shadow-sm'
              : 'bg-[#141416] border-[#27272A]'
          }`}
        >
          <CommonLoadingBar />
          <h3 className={`text-[14px] font-medium ${isLight ? 'text-slate-800 font-bold' : 'text-[#FAFAFA]'}`}>
            Loading Venues...
          </h3>
        </div>
      ) : (
        <div className="space-y-3">
          <CommonTable<VenueItem>
            columns={venueColumns}
            data={venues}
            onView={(item) => setSelectedVenue(item)}
            onEdit={(item) => handleOpenEdit(item)}
            onDelete={(item) => setVenueToDelete(item)}
            onRestore={(item) => setVenueToDelete(item)}
            isActive={filterActive}
            theme={tableTheme}
          />
          <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] px-1 ${
            isLight ? 'text-slate-500 text-xs' : 'text-[#A1A1AA]'
          }`}>
            <span>
              Showing {venues.length} {filterActive ? 'active' : 'deactivated'} venue(s)
              {!isOwnerPanel && totalItems > 0 ? ` out of ${totalItems} total` : ''}
            </span>
            {!isOwnerPanel && totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 0 || isLoadingVenues}
                  onClick={() => loadVenues(filterActive, currentPage - 1)}
                  className={`px-3 py-1.5 rounded-[8px] border font-medium disabled:opacity-40 cursor-pointer transition-colors ${
                    isLight
                      ? 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold'
                      : 'border-[#3F3F46] bg-[#27272A] hover:bg-[#323236] text-[#FAFAFA]'
                  }`}
                >
                  Previous
                </button>
                <span className={`font-medium ${isLight ? 'text-slate-700 font-semibold' : 'text-[#E4E4E7]'}`}>
                  Page {currentPage + 1} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage + 1 >= totalPages || isLoadingVenues}
                  onClick={() => loadVenues(filterActive, currentPage + 1)}
                  className={`px-3 py-1.5 rounded-[8px] border font-medium disabled:opacity-40 cursor-pointer transition-colors ${
                    isLight
                      ? 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold'
                      : 'border-[#3F3F46] bg-[#27272A] hover:bg-[#323236] text-[#FAFAFA]'
                  }`}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================================== */}
      {/* MODAL 1: ADD / EDIT TURF                                                 */}
      {/* ======================================================================== */}
      <CommonModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingVenue(null);
        }}
        title={editingVenue ? 'Edit Box Cricket Venue' : 'List New Box Cricket Turf'}
        subtitle={
          editingVenue
            ? `Update specifications for ${editingVenue.venue_name || editingVenue.name}`
            : 'Fill in ground specifications, timings, and select map coordinates'
        }
        icon={<Building2 className="w-5 h-5" />}
        maxWidth="2xl"
        theme={tableTheme}
      >
        {(isLoadingCountry || countryError || !indiaCountry || isLoadingCities || citiesError || availableCities.length === 0) && (
          <div
            className={`mb-4 px-3.5 py-2.5 rounded-[10px] border text-xs flex items-center justify-between gap-3 ${
              countryError || citiesError
                ? isLight
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-[#F87171]/10 border-[#F87171]/25 text-[#F87171]'
                : isLight
                ? 'bg-slate-50 border-slate-200 text-slate-600'
                : 'bg-[#141416] border-[#27272A] text-[#A1A1AA]'
            }`}
          >
            <span>
              {isLoadingCountry || isLoadingCities
                ? 'Loading country and cities from location service...'
                : countryError
                ? `Could not load country: ${countryError}`
                : citiesError
                ? `Could not load cities: ${citiesError}`
                : !indiaCountry
                ? 'India country record was not returned. Retry loading locations.'
                : 'No active cities found. Add a city in Admin Panel or retry.'}
            </span>
            {!isLoadingCountry && !isLoadingCities && (
              <button
                type="button"
                onClick={() => {
                  void loadCountry(true);
                  void loadCities(!editingVenue, true);
                }}
                className={`px-2.5 py-1 rounded-[6px] border font-semibold cursor-pointer shrink-0 transition-colors ${
                  isLight
                    ? 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100'
                    : 'bg-[#1C1C1F] border-[#3F3F46] text-[#FAFAFA] hover:bg-[#27272A]'
                }`}
              >
                Retry
              </button>
            )}
          </div>
        )}
        <CommonForm
          fields={venueFormFields}
          formData={venueForm}
          onChange={handleVenueFormChange}
          onSubmit={handleCreateVenue}
          errors={venueFormErrors}
          submitText={
            isSubmitting
              ? 'Saving Venue...'
              : editingVenue
              ? 'Update Box Cricket Venue'
              : 'Create Box Cricket Venue'
          }
          isLoading={isSubmitting}
          theme={tableTheme}
          gridCols={2}
          onCancel={() => {
            setShowAddModal(false);
            setEditingVenue(null);
          }}
        />
      </CommonModal>

      {/* ======================================================================== */}
      {/* MODAL 2: VIEW VENUE DETAILS                                             */}
      {/* ======================================================================== */}
      <CommonModal
        isOpen={!!selectedVenue}
        onClose={() => setSelectedVenue(null)}
        title={selectedVenue?.venue_name || selectedVenue?.name}
        subtitle={selectedVenue ? `Venue ID #${selectedVenue.id} • Owner #${selectedVenue.owner_id}` : undefined}
        icon={<Building2 className="w-5 h-5" />}
        maxWidth="2xl"
        theme={tableTheme}
      >
        {selectedVenue && (
          <div className="space-y-5 text-[13px]">
            {selectedVenue.imageUrl && (
              <div className={`w-full h-48 rounded-[12px] overflow-hidden border ${isLight ? 'border-slate-200' : 'border-[#27272A]'}`}>
                <img
                  src={selectedVenue.imageUrl}
                  alt={selectedVenue.venue_name || selectedVenue.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* 4 Details Grid Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`p-3.5 rounded-[10px] border space-y-1 ${
                  isLight ? 'bg-slate-50 border-slate-100' : 'bg-[#141416] border-[#27272A]'
                }`}
              >
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Country &amp; City</span>
                <p className={`font-medium text-[14px] ${isLight ? 'text-slate-900 font-bold' : 'text-[#FAFAFA]'}`}>
                  {availableCities.find((c) => String(c.id) === String(selectedVenue.city_id || selectedVenue.city))
                    ?.city_name || `City #${selectedVenue.city_id || selectedVenue.city}`}
                  {(selectedVenue.country_id || selectedVenue.country || indiaCountry) && (
                    <span className={`ml-1.5 text-xs font-normal ${isLight ? 'text-slate-500' : 'text-[#A1A1AA]'}`}>
                      • {indiaCountry && String(selectedVenue.country_id || selectedVenue.country || indiaCountry.id) === String(indiaCountry.id)
                        ? `${indiaCountry.country_name || 'India'} (${(indiaCountry.country_code || 'IN').toUpperCase()})`
                        : `Country #${selectedVenue.country_id || selectedVenue.country}`}
                    </span>
                  )}
                </p>
              </div>

              <div
                className={`p-3.5 rounded-[10px] border space-y-1 ${
                  isLight ? 'bg-slate-50 border-slate-100' : 'bg-[#141416] border-[#27272A]'
                }`}
              >
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Operating Timings</span>
                <p className={`font-medium text-[14px] ${isLight ? 'text-emerald-500 font-bold' : 'text-[#34D399]'}`}>
                  {selectedVenue.opening_time} - {selectedVenue.closing_time}
                </p>
              </div>

              <div
                className={`p-3.5 rounded-[10px] border space-y-1 ${
                  isLight ? 'bg-slate-50 border-slate-100' : 'bg-[#141416] border-[#27272A]'
                }`}
              >
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Phone</span>
                <p className={`font-medium text-[14px] ${isLight ? 'text-slate-900 font-bold' : 'text-[#FAFAFA]'}`}>
                  {selectedVenue.contact_number || selectedVenue.phone_number}
                </p>
              </div>

              <div
                className={`p-3.5 rounded-[10px] border space-y-1 ${
                  isLight ? 'bg-slate-50 border-slate-100' : 'bg-[#141416] border-[#27272A]'
                }`}
              >
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Email</span>
                <p className={`font-medium text-[14px] truncate ${isLight ? 'text-slate-900 font-bold' : 'text-[#FAFAFA]'}`}>{selectedVenue.email}</p>
              </div>
            </div>

            {/* Street Address */}
            {selectedVenue.address && (
              <div
                className={`p-3.5 rounded-[10px] border space-y-1 ${
                  isLight ? 'bg-slate-50 border-slate-100' : 'bg-[#141416] border-[#27272A]'
                }`}
              >
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Street Address</span>
                <p className={`font-normal ${isLight ? 'text-slate-800 font-medium' : 'text-[#D4D4D8]'}`}>{selectedVenue.address}</p>
              </div>
            )}

            {/* Description */}
            {selectedVenue.description && (
              <div
                className={`p-3.5 rounded-[10px] border space-y-1 ${
                  isLight ? 'bg-slate-50 border-slate-100' : 'bg-[#141416] border-[#27272A]'
                }`}
              >
                <span className={`text-[11px] font-medium uppercase ${isLight ? 'text-slate-400 font-bold text-[10px]' : 'text-[#909099]'}`}>Description</span>
                <p className={isLight ? 'text-slate-700' : 'text-[#A1A1AA]'}>{selectedVenue.description}</p>
              </div>
            )}

            {/* Close Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedVenue(null)}
                className={`h-10 px-5 rounded-[8px] font-medium cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold'
                    : 'bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] text-[#FAFAFA]'
                }`}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </CommonModal>

      {/* ======================================================================== */}
      {/* MODAL 3: CONFIRM DELETE / RESTORE                                        */}
      {/* ======================================================================== */}
      <CommonConfirmModal
        isOpen={!!venueToDelete}
        onClose={() => setVenueToDelete(null)}
        onConfirm={handleConfirmStatusChange}
        type={venueToDelete?.is_active === false ? 'activate' : 'deactivate'}
        title={venueToDelete?.is_active === false ? 'Confirm Activation' : 'Confirm Deactivation'}
        message={
          <p>
            Are you sure you want to{' '}
            <span className={`font-medium ${isLight ? 'text-slate-800 font-semibold' : 'text-[#D4D4D8]'}`}>
              {venueToDelete?.is_active === false ? 'activate' : 'deactivate'}
            </span>{' '}
            venue{' '}
            <span className={`font-semibold ${isLight ? 'text-slate-900 font-bold' : 'text-[#FAFAFA]'}`}>
              "{venueToDelete?.venue_name || venueToDelete?.name}"
            </span>
            ?
          </p>
        }
        confirmText={venueToDelete?.is_active === false ? 'Activate' : 'Deactivate'}
        isLoading={isDeleting}
        theme={tableTheme}
      />
    </div>
  );
}
