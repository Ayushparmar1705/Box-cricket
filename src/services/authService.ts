import AsyncStorage from '@react-native-async-storage/async-storage';
import LIVE_URL from '../../Api';
import { decodeJwtPayload, DecodedToken, getValidToken } from '../utils/auth';

export interface LoginFormData {
  email: string;
  password: string;
}

export interface SignupFormData {
  name: string;
  email: string;
  phone: string;
  password: string;
  roles?: string[];
}

export interface LoginResponse {
  message?: string;
  token?: string;
  data?: any;
  user?: any;
  decodedToken?: DecodedToken | null;
  [key: string]: any;
}

const fetchWithRetry = async (url: string, options: RequestInit, retries = 1): Promise<Response> => {
  try {
    return await fetch(url, options);
  } catch (err: any) {
    const msg = String(err?.message || '');
    const isNetworkErr =
      msg.includes('Network request failed') ||
      msg.includes('UnknownHostException') ||
      msg.includes('Unable to resolve host');
    if (retries > 0 && isNetworkErr) {
      await new Promise((r) => setTimeout(r, 1200));
      return fetchWithRetry(url, options, retries - 1);
    }
    if (isNetworkErr) {
      throw new Error('Cannot reach server. Please check your internet connection and try again.');
    }
    throw err;
  }
};

export const login = async (formData: LoginFormData): Promise<LoginResponse> => {
  try {
    const response = await fetchWithRetry(`${LIVE_URL.auth_service}/api/users/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: formData.email.trim(),
        password: formData.password,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Login failed');
    }

    // Extract JWT token
    const token = result.token || result.data?.token;
    let decoded: DecodedToken | null = null;

    if (token) {
      decoded = decodeJwtPayload(token);

      // Store tokens in AsyncStorage
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('authToken', token);

      if (decoded) {
        await AsyncStorage.setItem('decodedToken', JSON.stringify(decoded));
      }

      // Safely extract user fields
      const userId =
        decoded?.userid ||
        decoded?.userId ||
        decoded?.id ||
        result?.user?.id ||
        result?.data?.id ||
        result?.id;

      const email =
        decoded?.email ||
        decoded?.sub ||
        result?.user?.email ||
        result?.data?.email ||
        formData.email;

      const rawRole =
        result?.role ||
        decoded?.role ||
        decoded?.roles ||
        result?.user?.role ||
        result?.data?.role ||
        'PLAYER';

      const role = String(Array.isArray(rawRole) ? rawRole[0] : rawRole || 'PLAYER').toUpperCase();

      const enhancedUserData = {
        ...result,
        id: userId,
        email,
        role,
        decodedToken: decoded,
        user: {
          ...(result.user || result.data || {}),
          id: userId,
          email,
          role,
        },
      };

      await AsyncStorage.setItem('userData', JSON.stringify(enhancedUserData));
    }

    return {
      ...result,
      decodedToken: decoded,
    };
  } catch (error) {
    console.error('Login API Error:', error);
    throw error;
  }
};

export const signup = async (formData: SignupFormData) => {
  try {
    const payload = {
      name: formData.name.trim(),
      fullName: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      password: formData.password,
      roles: formData.roles && formData.roles.length > 0 ? formData.roles : ['PLAYER'],
    };

    const response = await fetch(`${LIVE_URL.auth_service}/api/users/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message ||
        result.error ||
        (result.errors && Object.values(result.errors).join(', ')) ||
        'Registration failed'
      );
    }

    return result;
  } catch (error) {
    console.error('Signup API Error:', error);
    throw error;
  }
};

export const updateProfile = async (payload: { name: string; phone?: string }) => {
  const token = await getValidToken();
  if (!token) {
    throw new Error('Session expired. Please login again.');
  }

  const response = await fetch(`${LIVE_URL.auth_service}/api/users/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result?.message || result?.error || 'Could not update profile');
  }
  return result;
};

export default login;
