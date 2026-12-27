// countryService.ts
// Read-only API helper for viewing the supported country (India only)

import baseUrl from '../../api/Api';

export interface CountryItem {
  id: number | string;
  country_name: string;
  country_code: string;
  is_active?: boolean;
  name?: string;
}

export interface CountryApiResponse<T = CountryItem[]> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/**
 * Fetch active countries (filtered to India only in the UI and updated backend).
 * Endpoint: GET /api/country?status={status}&id=0
 */
export const fetchCountriesApi = async (
  status: string | boolean = true
): Promise<CountryApiResponse<CountryItem[]>> => {
  const response = await fetch(`${baseUrl.location}/api/country?status=${status}&id=0`, {
    method: 'GET',
    headers: getHeaders(),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to fetch country details');
  }

  return await response.json();
};
