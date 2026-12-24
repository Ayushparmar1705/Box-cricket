import { useState } from 'react';
import { decodeToken, loginUser, logoutUser, redirectByRole } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export const useLogin = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter email");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (!password.trim()) {
      toast.error("Please enter password");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await loginUser(email.trim(), password);
      if (data && data.token) {
        const decoded = decodeToken(data.token);
        const rawRoles = data.roles || (data.role ? [data.role] : null) || decoded?.roles || decoded?.role || [];
        const rolesList = (Array.isArray(rawRoles) ? rawRoles : [rawRoles])
          .map((r: unknown) => (typeof r === 'string' ? r : (r as { name?: string })?.name || '').toUpperCase().replace(/^ROLE_/, ''))
          .filter(Boolean);

        const hasAdminAccess = rolesList.some((r) => r === 'ADMIN' || r === 'SUPER_ADMIN' || r === 'SUPERADMIN');
        if (!hasAdminAccess) {
          logoutUser();
          const msg = 'Admin or Super Admin privileges are required to access this portal.';
          setError(msg);
          toast.error(msg);
          return;
        }

        localStorage.setItem('token', data.token);
        localStorage.setItem('roles', JSON.stringify(rolesList));

        const uId = data.userId || data.user?.id || data.id || decoded?.userid || decoded?.userId;
        if (uId) {
          localStorage.setItem('userId', String(uId));
        }
        localStorage.setItem(
          'boxcricket_user',
          JSON.stringify(
            data.user || {
              id: uId,
              email: email.trim(),
              username: email.trim().split('@')[0],
              roles: rolesList,
            }
          )
        );

        toast.success('Logged in successfully');
        navigate(redirectByRole(rolesList));
      } else {
        toast.error('Invalid credentials');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return {
    email, setEmail,
    password, setPassword,
    showPassword, setShowPassword,
    handleSubmit,
    isLoading, error
  };
};
