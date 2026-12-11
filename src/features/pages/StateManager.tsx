import React, { useEffect, useState } from 'react';
import { Building2, AlertTriangle, Globe2 } from 'lucide-react';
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
  country: '',
  state_name: '',
  state_code: '',
  is_active: true
};

const StateManager: React.FC = () => {
  const [states, setStates] = useState<StateItem[]>([]);
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [filterActive, setFilterActive] = useState<boolean>(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [formData, setFormData] = useState<StatePayload>(initialFormState);
  const [stateToDelete, setStateToDelete] = useState<StateItem>();

  // Fetch States and Countries
  const loadData = async (status: boolean = true) => {
    setLoadingData(true);
    setApiError(null);

    try {
      const [statesRes, countriesRes] = await Promise.all([
        filterState(status), // Calls http://localhost:3035/api/state/status?status={true/false}
        fetchCountriesApi(true)
      ]);

      // Extract states list from API response
      const stateList = Array.isArray(statesRes)
        ? statesRes
        : (statesRes?.data || (statesRes as any)?.content || []);
      setStates(stateList);

      // Extract countries list for the dropdown
      const countryList = Array.isArray(countriesRes)
        ? countriesRes
        : (countriesRes?.data || []);
      setCountries(countryList);
    } catch (err: any) {
      console.error('Error fetching data:', err);
      setApiError(err?.message || 'Failed to fetch states');
      toast.error(err?.message || 'Failed to load states');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadData(filterActive);
  }, [filterActive]);

  const handleFormChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      country: countries.length > 0 ? countries[0].id : '',
      state_name: '',
      state_code: '',
      is_active: true
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(initialFormState);
  };

  const handleEditClick = (item: StateItem) => {
    setEditingId(item.id);
    const matchedCountry = countries.find(
      (c) =>
        (c.country_name && item.country_name && c.country_name.trim().toLowerCase() === item.country_name.trim().toLowerCase()) ||
        (c.country_name && item.country?.country_name && c.country_name.trim().toLowerCase() === item.country?.country_name.trim().toLowerCase()) ||
        String(c.id) === String(item.country?.id || item.country || item.countryId)
    );
    setFormData({
      country: matchedCountry ? matchedCountry.id : (item.country?.id || item.country || (countries.length > 0 ? countries[0].id : '')),
      state_name: item.state_name || item.name || '',
      state_code: item.state_code || '',
      is_active: item.is_active ?? true
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload: StatePayload = {
        country: Number(formData.country),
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
      name: 'country',
      label: 'Select Country',
      type: 'select',
      options: countries.map((c) => ({
        value: String(c.id),
        label: `${c.country_code ? `[${c.country_code}] ` : ''}${c.country_name || c.name}`
      })),
      required: true,
      placeholder: 'Select target country'
    },
    {
      name: 'state_name',
      label: 'State Name',
      type: 'text',
      placeholder: 'e.g. Gujarat, Maharashtra, California',
      required: true,
      icon: <Building2 size={16} />
    },
    {
      name: 'state_code',
      label: 'State Code',
      type: 'text',
      placeholder: 'e.g. GJ, MH, CA',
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
        <span className="font-semibold text-[#111827]">{item.state_name || item.name}</span>
      )
    },
    {
      header: 'Code',
      accessor: 'state_code',
      render: (item) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827] font-mono text-xs font-semibold">
          {item.state_code || 'N/A'}
        </span>
      )
    },
    {
      header: 'Country',
      accessor: 'country_name',
      render: (item) => {
        const countryName =
          item.country_name ||
          item.country?.country_name ||
          (typeof item.country === 'string' ? item.country : null) ||
          countries.find((c) => String(c.id) === String(item.country?.id || item.countryId || item.country))?.country_name ||
          'N/A';

        const countryCode =
          item.country?.country_code ||
          countries.find(
            (c) =>
              (c.country_name && c.country_name.toLowerCase() === countryName.toLowerCase()) ||
              String(c.id) === String(item.country?.id || item.countryId || item.country)
          )?.country_code;

        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold">
            <Globe2 size={12} className="text-slate-500" />
            <span>{countryCode ? `[${countryCode}] ` : ''}{countryName}</span>
          </span>
        );
      }
    },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (item) => {
        const isActive = item.is_active === false ? false : true;
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${isActive
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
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
    <div className="w-full text-slate-800 space-y-6 pb-12">
      {/* Top Navbar */}
      <Navbar
        pageName="States"
        subtitle="Manage regional states, territories, and linked countries."
        buttonText="Add New State"
        onButtonClick={openAddModal}
        dropdownValue={filterActive}
        onDropdownChange={(val) => setFilterActive(Boolean(val))}
        icon={<Building2 size={20} className="text-emerald-600" />}
      />

      {/* Error Banner */}
      {apiError && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs sm:text-sm font-medium flex items-center gap-3 shadow-xs">
          <AlertTriangle size={18} className="shrink-0" />
          <span>API Error: {apiError}</span>
        </div>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden relative">
        {/* Table Header Row */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
            <span>All States</span>
            <span className="text-xs bg-white border border-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full font-bold shadow-xs">
              {states.length} Total
            </span>
          </h2>
          {loadingData && (
            <span className="text-xs font-semibold text-emerald-600 animate-pulse flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              Loading data...
            </span>
          )}
        </div>

        {/* Data Table */}
        <div className="p-3">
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
              theme="light"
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
        theme="light"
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
          isLoading={isSubmitting}
          submitText={editingId ? 'Update State' : 'Save State'}
          onCancel={closeModal}
          theme="light"
        />
      </CommonModal>

      {/* Delete Confirmation Modal */}
      <CommonModal
        isOpen={Boolean(stateToDelete)}
        onClose={cancelDelete}
        title="Confirm Deletion"
        theme="light"
        maxWidth="sm"
      >
        {stateToDelete && (
          <div className="text-center space-y-4">
            <div className="w-14 h-14 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto border border-rose-100 text-rose-600">
              <AlertTriangle size={28} />
            </div>

            <p className="text-slate-600 text-xs leading-relaxed">
              Are you sure you want to delete <span className="text-slate-900 font-bold">{stateToDelete.name || stateToDelete.state_name || 'this state'}</span>? This action cannot be undone.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={cancelDelete}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl font-bold text-xs transition-all shadow-xs cursor-pointer"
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
