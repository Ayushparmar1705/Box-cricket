import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { createAccount, loginUser, logoutUser, redirectByRole } from '../services/authService';

export const usePlayerAuth = () => {

  // Shared state
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Signup fields (only name, email, phone, password)
  const [signupFormData, setSignupFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  })

  const [loginFormData, setLoginFormData] = useState({
    email: "",
    password: "",
  })
  const navigate = useNavigate();

  const handleAuthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSignupFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSignup = async () => {
    const trimmedName = signupFormData.name.trim();
    const trimmedEmail = signupFormData.email.trim();
    const digitsPhone = signupFormData.phone.replace(/\D/g, '');
    const password = signupFormData.password;

    if (!trimmedName) {
      toast.error('Please enter your full name');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (digitsPhone.length < 10 || digitsPhone.length > 15) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }
    if (!password || password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (isLoading) return;

    setIsLoading(true);
    try {
      const result = await createAccount({
        ...signupFormData,
        name: trimmedName,
        email: trimmedEmail,
        phone: digitsPhone,
      });

      if (result.success || result.status === 200 || result.status === 201) {
        toast.success(result.message || 'Account created successfully!');
        navigate('/owner-login');
      } else {
        toast.error(result.message || 'Registration failed');
      }
    } catch (err: any) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  }


  const handleLoginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLoginFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleLogin = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) {
      e.preventDefault();
    }

    if (!loginFormData.email.trim()) {
      toast.error('Please enter your email or phone number');
      return;
    }
    if (!loginFormData.password.trim()) {
      toast.error('Please enter your password');
      return;
    }

    setIsLoading(true);
    try {
      const result = await loginUser(loginFormData.email, loginFormData.password);

      const isSuccess = Boolean(
        result?.success ||
        result?.sucess ||
        result?.token ||
        result?.status === 200 ||
        result?.status === 'SUCCESS'
      );

      if (isSuccess) {
        const rawRoles = result?.roles || result?.role || result?.user?.roles || result?.user?.role || ['PLAYER'];
        const roles = (Array.isArray(rawRoles) ? rawRoles : [rawRoles])
          .map((r: unknown) =>
            (typeof r === 'string' ? r : (r as { name?: string })?.name || '')
              .toUpperCase()
              .replace(/^ROLE_/, '')
              .trim()
          )
          .filter(Boolean);

        const isAllowedWebPortalRole = roles.some((r: string) =>
          ['OWNER', 'TURF_OWNER', 'ADMIN', 'SUPERADMIN', 'SUPER_ADMIN'].includes(r)
        );

        if (!isAllowedWebPortalRole) {
          logoutUser();
          toast.error(
            'This web portal is for Turf Owners only. Players can book on the mobile app, or wait for Owner KYC approval.',
            { id: 'owner-only-login' }
          );
          return;
        }

        if (result?.token) {
          localStorage.setItem('token', result.token);
        }

        localStorage.setItem('roles', JSON.stringify(roles));

        const uId = result?.userId || result?.user?.id || result?.id;
        if (uId) {
          localStorage.setItem('userId', String(uId));
        }

        if (result?.user) {
          localStorage.setItem('boxcricket_user', JSON.stringify(result.user));
        } else {
          localStorage.setItem(
            'boxcricket_user',
            JSON.stringify({
              email: loginFormData.email,
              username: loginFormData.email.split('@')[0],
              roles
            })
          );
        }

        toast.success(result?.message || 'Login successful!');
        const targetPath = redirectByRole(roles);
        navigate(targetPath);
      } else {
        toast.error(result?.message || 'Invalid credentials');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error(error?.message || 'Failed to connect to authentication server');
    } finally {
      setIsLoading(false);
    }
  };
  return {
    isLoading,
    showPassword,
    setShowPassword,
    // Login
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    rememberMe,
    setRememberMe,
    handleSignup,
    handleAuthChange,
    signupFormData,
    handleLoginChange,
    loginFormData,
    setLoginFormData,
    handleLogin
  };
};
