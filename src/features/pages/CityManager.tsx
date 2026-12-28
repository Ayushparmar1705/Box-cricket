import React, { useEffect, useState } from 'react';
import { MapPin, AlertTriangle, Building2 } from 'lucide-react';
import CommonModal from '../../Components/Common/CommonModal';
import CommonForm from '../../Components/Common/CommonForm';
import type { FormField } from '../../Components/Common/CommonForm';
import { CommonTable } from '../../Components/Common/CommonTable';
import type { TableColumn } from '../../Components/Common/CommonTable';
import Navbar from '../../Components/Common/Navbar';
import { fetchStatesApi } from '../services/stateService';
import { createCityApi, updateCityApi, changeCityStatusApi, fetchCitiesApi } from '../services/cityService';
import toast from 'react-hot-toast';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';

interface CityData {
  id: number | string;
  name: string;
  countryName?: string;
  is_active: boolean;
  stateName?: string;
  [key: string]: any;
}

const CityManager: React.FC = () => {
  const [cities, setCities] = useState<CityData[]>([]);
  const [states, setStates] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [apiError, setApiError] = useState<string>('');
  const [isModalOpen, setIsModelOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [cityToDelete, setcityToDelete] = useState<CityData | null>(null);
  const [filterActive, setfilterActive] = useState(true);
  const [formData, setFormData] = useState<{
    id: number;
    name: string;
    stateId: number;
    is_active: boolean | string;
  }>({
    id: 0,
    name: '',
    stateId: 0,
    is_active: true
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleFormChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    setFormErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const cancelDelete = () => {
    setcityToDelete(null);
  };

  const confirmDelete = async () => {
    if (!cityToDelete) return;
    try {
      const result = await changeCityStatusApi(cityToDelete.id);
      if (result && (result.status === 200 || result.success)) {
        toast.success(result.message || 'Status updated');
        setcityToDelete(null);
        fetchCities(filterActive);
      } else {
        toast.error(result?.error || 'Failed to update status');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const fetchState = async () => {
    try {
      const res = await fetchStatesApi();
      const list = Array.isArray(res) ? res : (res?.data || []);
      setStates(list);
    } catch (err) {
      console.error("Error fetching states:", err);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  const openAddModel = () => {
    setEditingId(null);
    setFormErrors({});
    setFormData({
      id: 0,
      name: '',
      stateId: states.length > 0 ? states[0].id : 0,
      is_active: true
    });
    setIsModelOpen(true);
  };

  const closeModal = () => {
    setFormErrors({});
    setIsModelOpen(false);
  };

  const fetchCities = async (status: boolean = filterActive) => {
    setLoadingData(true);
    setApiError('');
    try {
      const res = await fetchCitiesApi(status);
      const rawList = Array.isArray(res) ? res : (res?.data || []);
      const mappedList: CityData[] = rawList.map((item: any) => ({
        id: item.id,
        name: item.city_name || item.name || '',
        countryName: item.countryName || item.country_name || '',
        stateName: item.stateName || item.state_name || (item.state?.state_name) || '',
        is_active: item.is_active !== undefined ? item.is_active : true,
      }));
      setCities(mappedList);
    } catch (error) {
      console.error("Error while fetching cities:", error);
      setApiError("Failed to fetch cities");
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchCities(filterActive);
  }, []);

  const handleSubmit = async () => {
    const trimmedName = formData.name.trim();
    const nextErrors: Record<string, string> = {};
    if (!Number(formData.stateId)) {
      nextErrors.stateId = 'Please select a parent state';
    }
    if (!trimmedName) {
      nextErrors.name = 'City name is required';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'City name must be at least 2 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }
    setFormErrors({});

    const isActiveBool = typeof formData.is_active === 'string'
      ? formData.is_active === 'Active'
      : Boolean(formData.is_active);

    const payload = {
      state: Number(formData.stateId),
      city_name: trimmedName,
      city_code: trimmedName.replace(/\s+/g, '').substring(0, 3).toUpperCase() || 'CTY',
      is_active: isActiveBool
    };

    try {
      const result = editingId
        ? await updateCityApi(editingId, payload)
        : await createCityApi(payload);

      if (result) {
        toast.success(editingId ? "City updated successfully" : "City added successfully");
        closeModal();
        await fetchCities(filterActive);
      } else {
        toast.error(editingId ? "Error updating city" : "Error while adding city");
      }
    } catch (err: any) {
      toast.error(err.message || (editingId ? "Error updating city" : "Error while adding city"));
    }
  };

  const handleFilterDropdown = async (value: boolean) => {
    setfilterActive(value);
    await fetchCities(value);
  };

  const formFields: FormField[] = [
    {
      name: 'stateId',
      label: 'Select State',
      type: 'select',
      options: states.map((s: any) => ({
        value: s.id,
        label: s.state_name || s.name,
      })),
      required: true,
      placeholder: 'Choose governing state'
    },
    {
      name: 'name',
      label: 'City Name',
      type: 'text',
      placeholder: 'e.g. Mumbai, Ahmedabad, Bengaluru, Pune',
      required: true,
      icon: <MapPin size={16} />
    },
    {
      name: 'is_active',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'Active', label: 'Active' },
        { value: 'Inactive', label: 'Inactive' }
      ],
      required: true
    },
  ];

  const handleEditClick = (city: CityData) => {
    setEditingId(city.id);
    setFormErrors({});
    const foundState = states.find((s: any) =>
      s.id === city.stateId ||
      s.id === city.state?.id ||
      (s.state_name || s.name)?.toLowerCase() === (city.stateName || city.state_name)?.toLowerCase()
    );
    setFormData({
      id: typeof city.id === 'number' ? city.id : parseInt(String(city.id), 10) || 0,
      name: city.name || '',
      stateId: foundState ? foundState.id : (states.length > 0 ? states[0].id : 0),
      is_active: city.is_active
    });
    setIsModelOpen(true);
  };

  const handleDeleteClick = (item: CityData) => {
    setcityToDelete(item);
  };

  const tableColumns: TableColumn<CityData>[] = [
    { header: 'ID', accessor: 'id' },
    {
      header: 'City Name',
      accessor: 'name',
      render: (item: CityData) => (
        <span className="font-medium text-[#FAFAFA]">{item.name}</span>
      )
    },
    {
      header: 'State',
      accessor: 'stateName',
      render: (item: CityData) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#18181B] border border-[#27272A] text-[#E4E4E7] text-[12px] font-medium">
          <Building2 size={12} className="text-[#A1A1AA]" />
          <span>{item.stateName || 'State Region'}</span>
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (item: CityData) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium ${item.is_active
            ? 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25'
            : 'bg-[#F87171]/10 text-[#F87171] border border-[#F87171]/25'
            }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${item.is_active ? 'bg-[#34D399]' : 'bg-[#F87171]'
              }`}
          />
          {item.is_active ? 'Active' : 'Inactive'}
        </span>
      )
    },
    { header: 'Actions', accessor: 'actions' }
  ];

  return (
    <div className="w-full text-[#D4D4D8] space-y-6 pb-12">
      {/* Top Navbar */}
      <Navbar
        pageName="Cities"
        subtitle="Manage municipal areas, turf booking clusters, and metropolitan operations."
        buttonText="Add New City"
        onButtonClick={openAddModel}
        dropdownValue={filterActive}
        onDropdownChange={handleFilterDropdown}
        icon={<MapPin size={20} className="text-[#A78BFA]" />}
        theme="dark"
      />

      {/* Error Banner */}
      {apiError && (
        <div className="mb-6 p-4 bg-[#F87171]/10 border border-[#F87171]/25 rounded-[12px] text-[#F87171] text-[14px] font-medium flex items-center gap-3">
          <AlertTriangle size={18} className="shrink-0" />
          <span>API Error: {apiError}</span>
        </div>
      )}

      {/* Table Card */}
      <div className="bg-[#141416] rounded-[12px] border border-[#27272A] overflow-hidden relative">
        {/* Table Header Row */}
        <div className="p-5 sm:p-6 border-b border-[#27272A] flex items-center justify-between bg-[#18181B]">
          <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#FAFAFA] flex items-center gap-2.5">
            <span>All Cities</span>
            <span className="text-[12px] bg-[#141416] border border-[#27272A] text-[#A1A1AA] px-2.5 py-0.5 rounded-full font-medium">
              {cities.length} Total
            </span>
          </h2>
          {loadingData && (
            <span className="text-[12px] font-medium text-[#A78BFA] flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-[#8B5CF6] rounded-full animate-ping" />
              Loading data...
            </span>
          )}
        </div>

        {/* Data Table */}
        <div className="p-4">
          {loadingData ? (
            <div className="py-12">
              <CommonLoadingBar />
            </div>
          ) : (
            <CommonTable
              columns={tableColumns}
              data={cities}
              onDelete={handleDeleteClick}
              onEdit={handleEditClick}
              isActive={filterActive}
              theme="dark"
            />
          )}
        </div>
      </div>

      {/* Add / Edit City Modal */}
      <CommonModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit City' : 'Add New City'}
        subtitle={
          editingId
            ? 'Update the city details below.'
            : 'Fill in the details below to add a new city.'
        }
        theme="dark"
        maxWidth="md"
      >
        <CommonForm
          fields={formFields}
          formData={{
            ...formData,
            is_active: formData.is_active ? 'Active' : 'Inactive',
          }}
          onChange={handleFormChange}
          onSubmit={handleSubmit}
          errors={formErrors}
          submitText={editingId ? 'Update City' : 'Save City'}
          onCancel={closeModal}
          theme="dark"
        />
      </CommonModal>

      {/* Delete / Restore Confirmation Modal */}
      <CommonModal
        isOpen={Boolean(cityToDelete)}
        onClose={cancelDelete}
        title={cityToDelete?.is_active ? 'Confirm Deletion' : 'Confirm Restoration'}
        theme="dark"
        maxWidth="sm"
      >
        {cityToDelete && (
          <div className="text-center space-y-4">
            <div
              className={`w-12 h-12 ${
                cityToDelete.is_active
                  ? 'bg-[#F87171]/10 border-[#F87171]/25 text-[#F87171]'
                  : 'bg-[#34D399]/10 border-[#34D399]/25 text-[#34D399]'
              } rounded-[12px] flex items-center justify-center mx-auto border`}
            >
              <AlertTriangle size={24} />
            </div>

            <p className="text-[#A1A1AA] text-[14px] leading-relaxed">
              Are you sure you want to {cityToDelete.is_active ? 'deactivate' : 'restore'}{' '}
              <span className="text-[#FAFAFA] font-semibold">{cityToDelete.name}</span>?
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={cancelDelete}
                className="flex-1 h-10 bg-[#27272A] hover:bg-[#323236] border border-[#3F3F46] text-[#FAFAFA] rounded-[8px] font-medium text-[14px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className={`flex-1 h-10 ${
                  cityToDelete.is_active
                    ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                    : 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                } text-white rounded-[8px] font-medium text-[14px] transition-colors cursor-pointer`}
              >
                {cityToDelete.is_active ? 'Delete' : 'Restore'}
              </button>
            </div>
          </div>
        )}
      </CommonModal>
    </div>
  );
};

export default CityManager;
