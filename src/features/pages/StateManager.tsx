import React, { useEffect, useState } from 'react';
import { Building2, AlertTriangle } from 'lucide-react';
import CommonModal from '../../Components/Common/CommonModal';
import CommonForm from '../../Components/Common/CommonForm';
import type { FormField } from '../../Components/Common/CommonForm';
import { CommonTable, type Table } from '../../Components/Common/CommonTable';
import Navbar from '../../Components/Common/Navbar';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';
import {
  filterState,
  createStateApi,
  updateStateApi,
  type StateItem,
  type StatePayload,
  deleteStateApi
} from '../services/stateService';
import { fetchCountriesApi, type CountryItem } from '../services/countryService';
import toast from 'react-hot-toast';

const initialFormState: StatePayload = {
  state_name: '',
  state_code: '',
  is_active: true
};

const StateManager: React.FC = () => {
  const [states, setStates] = useState<StateItem[]>([]);
  const [indiaCountryId, setIndiaCountryId] = useState<number>(0);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [filterActive, setFilterActive] = useState<boolean>(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [formData, setFormData] = useState<StatePayload>(initialFormState);
  const [stateToDelete, setStateToDelete] = useState<StateItem>();

  // Fetch Indian states (silently resolve India's country ID for backend compatibility)
  const loadData = async (status: boolean = true) => {
    setLoadingData(true);
    setApiError(null);

    try {
      const [statesRes, countriesRes] = await Promise.all([
        filterState(status),
        fetchCountriesApi(true).catch(() => ({ data: [] as CountryItem[] }))
      ]);

      // Extract states list from API response
      const stateList = Array.isArray(statesRes)
        ? statesRes
        : (statesRes?.data || (statesRes as { content?: StateItem[] })?.content || []);
      setStates(stateList);

      // Silently resolve India's ID so requests work with both current and updated location-service
      const countryList = Array.isArray(countriesRes)
        ? countriesRes
        : (countriesRes?.data || []);
      const india = countryList.find(
        (c) =>
          (c.country_code || '').trim().toUpperCase() === 'IN' ||
          (c.country_name || c.name || '').trim().toLowerCase() === 'india'
      );
      if (india?.id) {
        setIndiaCountryId(Number(india.id));
      } else if (countryList.length > 0 && countryList[0]?.id) {
        setIndiaCountryId(Number(countryList[0].id));
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch states';
      setApiError(message);
      toast.error(message);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadData(filterActive);
  }, [filterActive]);

  const handleFormChange = (fieldName: string, value: any) => {
    const normalized =
      fieldName === 'is_active'
        ? value === 'Active' || value === true
        : value;
    setFormData((prev) => ({ ...prev, [fieldName]: normalized }));
    setFormErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const openAddModal = () => {
    setEditingId(null);
    setFormErrors({});
    setFormData({
      state_name: '',
      state_code: '',
      is_active: true
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormErrors({});
    setFormData(initialFormState);
  };

  const handleEditClick = (item: StateItem) => {
    setEditingId(item.id);
    setFormErrors({});
    setFormData({
      country: Number(item.country?.id || item.countryId || item.country || indiaCountryId) || undefined,
      state_name: item.state_name || item.name || '',
      state_code: item.state_code || '',
      is_active: item.is_active ?? true
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const trimmedName = formData.state_name.trim();
    const trimmedCode = formData.state_code.trim().toUpperCase();

    if (!trimmedName) {
      nextErrors.state_name = 'State name is required';
    } else if (trimmedName.length < 2) {
      nextErrors.state_name = 'State name must be at least 2 characters';
    }

    if (!trimmedCode) {
      nextErrors.state_code = 'State code is required';
    } else if (!/^[A-Z]{2,5}$/.test(trimmedCode)) {
      nextErrors.state_code = 'State code must be 2–5 letters (e.g. GJ, MH)';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }
    setFormErrors({});
    setIsSubmitting(true);

    try {
      const resolvedCountryId = Number(formData.country) || indiaCountryId || 0;
      const payload: StatePayload = {
        ...(resolvedCountryId > 0 ? { country: resolvedCountryId } : {}),
        state_name: formData.state_name.trim(),
        state_code: formData.state_code.trim().toUpperCase(),
        is_active: formData.is_active
      };

      if (editingId) {
        await updateStateApi(editingId, payload);
        toast.success('State updated successfully!');
      } else {
        await createStateApi(payload);
        toast.success('State added successfully!');
      }

      closeModal();
      await loadData(filterActive);
    } catch (err: any) {
      console.error('Save state failed:', err);
      toast.error(err?.message || 'Failed to save state');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formFields: FormField[] = [
    {
      name: 'state_name',
      label: 'State Name',
      type: 'text',
      placeholder: 'e.g. Gujarat, Maharashtra, Karnataka',
      required: true,
      icon: <Building2 size={16} />
    },
    {
      name: 'state_code',
      label: 'State Code',
      type: 'text',
      placeholder: 'e.g. GJ, MH, KA',
      required: true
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
    }
  ];

  const cancelDelete = () => {
    setStateToDelete(undefined);
  };

  const confirmDelete = async () => {
    if (!stateToDelete) return;
    try {
      const result = await deleteStateApi(Number(stateToDelete.id));
      toast.success(result.message || 'Status updated successfully');
      setStateToDelete(undefined);
      await loadData(filterActive);
    } catch (err: any) {
      console.error('Delete state failed:', err);
      toast.error(err?.message || 'Failed to delete state');
    }
  };

  const handleDeleteClick = async (item: StateItem) => {
    setStateToDelete(item);
  };

  const tableColumns: Table<StateItem>[] = [
    { header: 'ID', accessor: 'id' },
    {
      header: 'State Name',
      accessor: 'state_name',
      render: (item) => (
        <span className="font-medium text-[#FAFAFA]">{item.state_name || item.name}</span>
      )
    },
    {
      header: 'Code',
      accessor: 'state_code',
      render: (item) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-[#18181B] border border-[#27272A] text-[#E4E4E7] font-mono text-[12px] font-medium">
          {item.state_code || 'N/A'}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (item) => {
        const isActive = item.is_active === false ? false : true;
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium ${isActive
              ? 'bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25'
              : 'bg-[#F87171]/10 text-[#F87171] border border-[#F87171]/25'
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#34D399]' : 'bg-[#F87171]'
                }`}
            />
            {isActive ? 'Active' : 'Inactive'}
          </span>
        );
      }
    },
    { header: 'Actions', accessor: 'actions' }
  ];

  return (
    <div className="w-full text-[#D4D4D8] space-y-6 pb-12">
      {/* Top Navbar */}
      <Navbar
        pageName="States"
        subtitle="Manage Indian states and union territories."
        buttonText="Add New State"
        onButtonClick={openAddModal}
        dropdownValue={filterActive}
        onDropdownChange={(val) => setFilterActive(Boolean(val))}
        icon={<Building2 size={20} className="text-[#A78BFA]" />}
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
            <span>All States</span>
            <span className="text-[12px] bg-[#141416] border border-[#27272A] text-[#A1A1AA] px-2.5 py-0.5 rounded-full font-medium">
              {states.length} Total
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
              data={states}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
              isActive={filterActive}
              theme="dark"
            />
          )}
        </div>
      </div>

      {/* Add / Edit State Modal */}
      <CommonModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit State' : 'Add New State'}
        subtitle={
          editingId
            ? 'Update the state details below.'
            : 'Fill in the details below to add a new state.'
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
          isLoading={isSubmitting}
          submitText={editingId ? 'Update State' : 'Save State'}
          onCancel={closeModal}
          theme="dark"
        />
      </CommonModal>

      {/* Delete Confirmation Modal */}
      <CommonModal
        isOpen={Boolean(stateToDelete)}
        onClose={cancelDelete}
        title="Confirm Deletion"
        theme="dark"
        maxWidth="sm"
      >
        {stateToDelete && (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-[#F87171]/10 rounded-[12px] flex items-center justify-center mx-auto border border-[#F87171]/25 text-[#F87171]">
              <AlertTriangle size={24} />
            </div>

            <p className="text-[#A1A1AA] text-[14px] leading-relaxed">
              Are you sure you want to delete <span className="text-[#FAFAFA] font-semibold">{stateToDelete.name || stateToDelete.state_name || 'this state'}</span>? This action cannot be undone.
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
                className="flex-1 h-10 bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-[8px] font-medium text-[14px] transition-colors cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </CommonModal>
    </div>
  );
};

export default StateManager;
