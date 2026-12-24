import React, { useEffect, useState } from 'react';
import { AlertTriangle, Globe2 } from 'lucide-react';
import CommonModal from '../../Components/Common/CommonModal';
import CommonForm from '../../Components/Common/CommonForm';
import type { FormField } from '../../Components/Common/CommonForm';
import { CommonTable, type Table } from '../../Components/Common/CommonTable';
import Navbar from '../../Components/Common/Navbar';
import CommonLoadingBar from '../../Components/Common/CommonLoadingBar';
import {
  createCountryApi,
  updateCountryApi,
  changeCountryStatusApi,
  filterCountry
} from '../services/countryService';
import toast from 'react-hot-toast';

export interface Country {
  id: number | string;
  country_name: string;
  country_code: string;
  is_active?: boolean;
  [key: string]: any;
}

const initialFormState = {
  country_name: '',
  country_code: '',
  is_active: true
};

const CountryManager: React.FC = () => {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [filterActive, setFilterActive] = useState<boolean>(true);

  // Modal & Edit state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);

  // Delete Confirmation state
  const [countryToDelete, setCountryToDelete] = useState<Country | null>(null);

  // Form State
  const [formData, setFormData] = useState(initialFormState);

  const fetchCountries = async (filter: boolean) => {
    setLoadingData(true);
    setApiError(null);
    try {
      const result = await filterCountry(filter);
      const list = Array.isArray(result) ? result : (result?.data || (result as any)?.content || []);
      setCountries(list);
    } catch (err: any) {
      console.error('Error fetching countries:', err);
      setApiError(err?.message || 'Failed to fetch countries');
      toast.error('Failed to load countries');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchCountries(filterActive);
  }, [filterActive]);

  const handleFormChange = (fieldName: string, value: any) => {
    const normalized =
      fieldName === 'is_active'
        ? value === 'Active' || value === true
        : value;
    setFormData(prev => ({ ...prev, [fieldName]: normalized }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData(initialFormState);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(initialFormState);
  };

  const handleEditClick = (country: Country) => {
    setEditingId(country.id);
    setFormData({
      country_name: country.country_name || (country as any).name || '',
      country_code: country.country_code || (country as any).code || '',
      is_active: country.is_active ?? true
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.country_name.trim() || !formData.country_code.trim()) {
      toast.error('Country name and code are required');
      return;
    }
    setIsSubmitting(true);

    try {
      const payload = {
        country_name: formData.country_name.trim(),
        country_code: formData.country_code.trim().toUpperCase(),
        is_active: formData.is_active
      };

      if (editingId) {
        await updateCountryApi(editingId, payload);
        toast.success('Country updated successfully!');
      } else {
        await createCountryApi(payload);
        toast.success('Country added successfully!');
      }

      closeModal();
      await fetchCountries(filterActive);
    } catch (err: any) {
      console.error('Save failed:', err);
      setApiError(err?.message || 'Failed to save country');
      toast.error(err?.message || 'Failed to save country');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (country: Country) => {
    setCountryToDelete(country);
  };

  const cancelDelete = () => {
    setCountryToDelete(null);
  };

  const confirmDelete = async () => {
    if (!countryToDelete) return;

    try {
      const result = await changeCountryStatusApi(countryToDelete.id);
      toast.success(result.message);
      setCountryToDelete(null);
      await fetchCountries(filterActive);
    } catch (err: any) {
      console.error('Country status change failed:', err);
      toast.error(err?.message || 'Failed to change country status');
      setCountryToDelete(null);
    }
  };

  const formFields: FormField[] = [
    {
      name: 'country_name',
      label: 'Country Name',
      type: 'text',
      placeholder: 'e.g. India, Australia, United Arab Emirates',
      required: true,
      icon: <Globe2 size={16} />
    },
    {
      name: 'country_code',
      label: 'Country Code',
      type: 'text',
      placeholder: 'e.g. IN, AU, AE',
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

  const tableColumns: Table<Country>[] = [
    { header: 'ID', accessor: 'id' },
    {
      header: 'Country Name',
      accessor: 'country_name',
      render: (item) => (
        <span className="font-medium text-[#FAFAFA]">{item.country_name || item.name}</span>
      )
    },
    {
      header: 'Code',
      accessor: 'country_code',
      render: (item) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-[#18181B] border border-[#27272A] text-[#E4E4E7] font-mono text-[12px] font-medium">
          {item.country_code || item.code}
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

  const dropdownchange = (e: boolean) => {
    setFilterActive(e);
  };

  return (
    <div className="w-full text-[#D4D4D8] space-y-6 pb-12">
      {/* Top Navbar */}
      <Navbar
        pageName="Countries"
        subtitle="Manage supported countries, regional codes, and operational status."
        buttonText="Add New Country"
        onButtonClick={openAddModal}
        dropdownValue={filterActive}
        onDropdownChange={dropdownchange}
        icon={<Globe2 size={20} className="text-[#A78BFA]" />}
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
            <span>All Countries</span>
            <span className="text-[12px] bg-[#141416] border border-[#27272A] text-[#A1A1AA] px-2.5 py-0.5 rounded-full font-medium">
              {countries.length} Total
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
              data={countries}
              onEdit={handleEditClick}
              onDelete={handleDeleteClick}
              isActive={filterActive}
              theme="dark"
            />
          )}
        </div>
      </div>

      {/* Add / Edit Country Modal */}
      <CommonModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit Country' : 'Add New Country'}
        subtitle={
          editingId
            ? 'Update the country details below.'
            : 'Fill in the details below to add a new country.'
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
          submitText={editingId ? 'Update Country' : 'Save Country'}
          isLoading={isSubmitting}
          onCancel={closeModal}
          theme="dark"
        />
      </CommonModal>

      {/* Delete Confirmation Modal */}
      <CommonModal
        isOpen={Boolean(countryToDelete)}
        onClose={cancelDelete}
        title="Confirm Deletion"
        theme="dark"
        maxWidth="sm"
      >
        {countryToDelete && (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-[#F87171]/10 rounded-[12px] flex items-center justify-center mx-auto border border-[#F87171]/25 text-[#F87171]">
              <AlertTriangle size={24} />
            </div>

            <p className="text-[#A1A1AA] text-[14px] leading-relaxed">
              Are you sure you want to delete{' '}
              <span className="text-[#FAFAFA] font-semibold">
                {countryToDelete.country_name || (countryToDelete as any).name}
              </span>
              ? This action cannot be undone.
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

export default CountryManager;
