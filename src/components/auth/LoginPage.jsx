import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import { useCivic } from '../../context/CivicContext';
import { CivicLogo } from '../CivicLogo';
import { cn } from '../../utils/cn';
import { LoginBrandingPanel } from './LoginBrandingPanel';
import { authApi, normalizeUserFromApi, setCsrfToken } from '../../lib/authApi';

const PASSWORD_MIN_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REMEMBER_IDENTIFIER_KEY = 'civictrace_remember_id_v1';

function loadRememberedIdentifier() {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(REMEMBER_IDENTIFIER_KEY) || '';
  } catch {
    return '';
  }
}

function AuthInputField({
  id,
  name,
  label,
  type = 'text',
  autoComplete,
  value,
  onChange,
  placeholder,
  icon: Icon,
  error,
  showPasswordToggle = false,
  isPasswordVisible = false,
  onTogglePassword,
  passwordToggleLabel,
}) {
  const errorId = error ? `${id}-message` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[13px] font-semibold text-[#172033]">
        {label}
      </label>
      <div className="relative">
        <Icon
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B]"
          strokeWidth={1.85}
          aria-hidden="true"
        />
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          className={cn(
            'h-[52px] w-full rounded-[14px] border bg-white pl-11 text-sm text-[#172033] transition-all duration-150 placeholder:text-[#94A3B8] focus:outline-none focus:ring-4',
            showPasswordToggle ? 'pr-12' : 'pr-4',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
              : 'border-[#DBEAFE] hover:border-[#BFDBFE] focus:border-[#2563EB] focus:ring-[#2563EB]/15',
          )}
        />
        {showPasswordToggle && (
          <button
            type="button"
            onClick={onTogglePassword}
            aria-label={passwordToggleLabel}
            aria-pressed={isPasswordVisible}
            className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[10px] text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#10243A]"
          >
            {isPasswordVisible ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {/* Fixed-height slot: showing an error never changes the card size */}
      <p
        id={`${id}-message`}
        role={error ? 'alert' : undefined}
        className="mt-1.5 flex min-h-[16px] items-center gap-1.5 text-xs font-medium text-red-600"
      >
        {error && (
          <>
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </>
        )}
      </p>
    </div>
  );
}

export const LoginPage = () => {
  const { navigateToLanding, loginUser } = useCivic();
  const prefersReducedMotion = useReducedMotion();

  const initialParams = useMemo(() => {
    if (typeof window === 'undefined') return { resetToken: '', authError: null };
    const params = new URLSearchParams(window.location.search);
    return {
      resetToken: params.get('reset_token') || '',
    };
  }, []);

  const [authMode, setAuthMode] = useState(initialParams.resetToken ? 'reset' : 'login'); // login | register | forgot | reset
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState(() => loadRememberedIdentifier());
  const [rememberMe, setRememberMe] = useState(() => Boolean(loadRememberedIdentifier()));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formBanner, setFormBanner] = useState(null);
  const [devResetUrl, setDevResetUrl] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = useCallback((key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleSwitchMode = (nextMode) => {
    setAuthMode(nextMode);
    setFieldErrors({});
    setFormBanner(null);
    setDevResetUrl('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);

    if (typeof window !== 'undefined' && window.location.search.includes('reset_token')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('reset_token');
      url.searchParams.delete('auth_error');
      url.searchParams.delete('auth_error_message');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
  };

  const applyServerFieldErrors = (error) => {
    const fields = error?.fieldErrors || {};
    const mapped = {};
    if (fields.email_or_username) mapped.identifier = fields.email_or_username;
    if (fields.email) mapped.identifier = fields.email;
    if (fields.name) mapped.fullName = fields.name;
    if (fields.password) mapped.password = fields.password;
    if (fields.username) mapped.identifier = fields.username;
    return mapped;
  };

  const validateLoginForm = () => {
    const errors = {};
    const cleanIdentifier = identifier.trim();

    if (!cleanIdentifier) {
      errors.identifier = 'Email atau username wajib diisi.';
    } else if (cleanIdentifier.length < 3) {
      errors.identifier = 'Masukkan minimal 3 karakter.';
    }

    if (!password) {
      errors.password = 'Password wajib diisi.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRegisterForm = () => {
    const errors = {};
    const cleanName = fullName.trim();
    const cleanIdentifier = identifier.trim();

    if (!cleanName) {
      errors.fullName = 'Nama lengkap wajib diisi.';
    } else if (cleanName.length < 2) {
      errors.fullName = 'Nama minimal 2 karakter.';
    }

    if (!cleanIdentifier) {
      errors.identifier = 'Email wajib diisi.';
    } else if (!EMAIL_PATTERN.test(cleanIdentifier)) {
      errors.identifier = 'Pendaftaran memerlukan alamat email yang valid.';
    }

    if (!password) {
      errors.password = 'Password wajib diisi.';
    } else if (password.length < PASSWORD_MIN_LENGTH) {
      errors.password = `Password minimal ${PASSWORD_MIN_LENGTH} karakter.`;
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Konfirmasi password wajib diisi.';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Konfirmasi password tidak cocok.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFormBanner(null);
    if (!validateLoginForm()) return;

    setIsSubmitting(true);
    try {
      const cleanId = identifier.trim();
      const result = await authApi.login({
        identifier: cleanId,
        password,
        rememberMe,
      });
      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBER_IDENTIFIER_KEY, cleanId);
        } else {
          window.localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
        }
      } catch {
        // storage unavailable
      }
      setCsrfToken(result.csrfToken);
      loginUser(normalizeUserFromApi(result.user));
    } catch (error) {
      setFieldErrors((prev) => ({ ...prev, ...applyServerFieldErrors(error) }));
      if (error.message) {
        setFormBanner({ type: 'error', message: error.message });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFormBanner(null);
    if (!validateRegisterForm()) return;

    setIsSubmitting(true);
    try {
      const result = await authApi.register({
        name: fullName.trim(),
        email: identifier.trim().toLowerCase(),
        password,
      });
      setCsrfToken(result.csrfToken);
      loginUser(normalizeUserFromApi(result.user));
    } catch (error) {
      setFieldErrors((prev) => ({ ...prev, ...applyServerFieldErrors(error) }));
      setFormBanner({
        type: 'error',
        message: error.message || 'Pendaftaran gagal. Silakan periksa kembali data Anda.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFormBanner(null);
    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setFieldErrors({ identifier: 'Email atau username wajib diisi.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authApi.forgotPassword({
        identifier: cleanIdentifier,
      });
      setFormBanner({ type: 'info', message: result.message });
      setDevResetUrl(result.devResetUrl || '');
    } catch (error) {
      setFieldErrors((prev) => ({ ...prev, ...applyServerFieldErrors(error) }));
      setFormBanner({ type: 'error', message: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFormBanner(null);
    const errors = {};
    if (!password) errors.password = 'Password baru wajib diisi.';
    else if (password.length < PASSWORD_MIN_LENGTH)
      errors.password = `Password minimal ${PASSWORD_MIN_LENGTH} karakter.`;
    if (!confirmPassword) errors.confirmPassword = 'Konfirmasi password wajib diisi.';
    else if (confirmPassword !== password)
      errors.confirmPassword = 'Konfirmasi password tidak cocok.';

    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setIsSubmitting(true);
    try {
      await authApi.resetPassword({ token: initialParams.resetToken, password });
      handleSwitchMode('login');
      setFormBanner({
        type: 'info',
        message: 'Password berhasil diubah. Silakan masuk dengan password baru Anda.',
      });
    } catch (error) {
      setFieldErrors((prev) => ({ ...prev, ...applyServerFieldErrors(error) }));
      setFormBanner({ type: 'error', message: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRegister = authMode === 'register';
  const isForgot = authMode === 'forgot';
  const isReset = authMode === 'reset';

  const heading = isReset
    ? 'Buat Password Baru'
    : isForgot
      ? 'Lupa Password?'
      : isRegister
        ? 'Buat Akun CivicTrace'
        : 'Selamat Datang Kembali!';

  const subheading = isReset
    ? 'Masukkan password baru untuk akun CivicTrace Anda.'
    : isForgot
      ? 'Masukkan email atau username untuk menerima tautan reset password.'
      : isRegister
        ? 'Lengkapi data di bawah untuk mengakses dashboard.'
        : 'Masuk untuk melanjutkan ke dashboard.';

  const cardMotion = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
      };

  const primaryButtonClass =
    'inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#10243A] px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgba(16,36,58,0.55)] transition-all duration-200 hover:bg-[#1A3A5C] hover:shadow-[0_14px_28px_-12px_rgba(16,36,58,0.5)] active:translate-y-[0.5px] disabled:opacity-70';

  return (
    <div className="font-inter relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#F4F9FF] px-4 py-8 text-[#172033] sm:px-6 lg:px-8 lg:py-10">
      <div
        aria-hidden="true"
        className="login-canvas pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -right-24 top-[10%] h-[440px] w-[440px] rounded-full bg-[#BFDBFE]/45 blur-3xl" />
        <div className="absolute left-[10%] bottom-[8%] h-72 w-72 rounded-full bg-[#60A5FA]/12 blur-3xl" />
      </div>

      <div className="relative z-10 grid w-full max-w-6xl overflow-hidden rounded-[26px] border border-white/80 bg-white/85 shadow-[0_30px_80px_-40px_rgba(16,36,58,0.35)] backdrop-blur-xl lg:grid-cols-2">
        <LoginBrandingPanel onBackToHome={navigateToLanding} />

        <main className="relative flex min-w-0 flex-col justify-center px-4 py-8 sm:px-8 lg:px-10 xl:px-12">
          <div className="relative z-10 mx-auto flex w-full max-w-[440px] flex-col">
            <div className="relative mb-6 h-32 w-full overflow-hidden rounded-[16px] sm:h-40 lg:hidden">
              <img
                src="/images/Banjar.jpg"
                alt="Gerbang Kota Banjar"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#10243A]/60 via-transparent to-transparent"
              />
              <button
                type="button"
                onClick={navigateToLanding}
                className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#10243A] shadow-sm backdrop-blur-md transition-colors hover:bg-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Beranda</span>
              </button>
            </div>

            <div className="w-full">
            <div className="mb-8 text-center">
              <div className="flex justify-center">
                <CivicLogo variant="light" size="md" />
              </div>
              <h2 className="mt-5 text-[25px] font-bold leading-tight tracking-[-0.03em] text-[#10243A] sm:text-[28px] lg:text-[30px]">
                {heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{subheading}</p>
            </div>

            {devResetUrl && (
              <div className="mb-5 rounded-xl border border-dashed border-[#93C5FD] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#344054]">
                <p className="font-semibold text-[#101828]">Mode pengembangan</p>
                <p className="mt-1 break-all">
                  Email belum dikirim. Buka tautan reset ini untuk menguji alur:{' '}
                  <a className="font-semibold text-[#2563EB] underline" href={devResetUrl}>
                    {devResetUrl}
                  </a>
                </p>
              </div>
            )}

            <AnimatePresence mode="wait">
              {authMode === 'login' && (
                <motion.div key="auth-login-form" {...cardMotion}>
                  <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                    <AuthInputField
                      id="login-identifier"
                      name="identifier"
                      label="Email atau Username"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        clearFieldError('identifier');
                      }}
                      placeholder="Masukkan email atau username"
                      icon={Mail}
                      error={fieldErrors.identifier}
                    />

                    <AuthInputField
                      id="login-password"
                      name="password"
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError('password');
                      }}
                      placeholder="Masukkan password"
                      icon={Lock}
                      error={fieldErrors.password}
                      showPasswordToggle
                      isPasswordVisible={showPassword}
                      onTogglePassword={() => setShowPassword((prev) => !prev)}
                      passwordToggleLabel={
                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                      }
                    />

                    <div className="-mt-1 flex items-center justify-between gap-3">
                      <label
                        htmlFor="login-remember-me"
                        className="inline-flex cursor-pointer select-none items-center gap-2 text-[13px] font-medium text-[#475569]"
                      >
                        <input
                          id="login-remember-me"
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 accent-[#0E2F5A] focus:ring-2 focus:ring-[#2563EB]/20"
                        />
                        <span>Ingat saya</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('forgot')}
                        className="text-[13px] font-semibold text-[#2563EB] transition-colors hover:text-[#10243A] hover:underline"
                      >
                        Lupa password?
                      </button>
                    </div>

                    <div className="pt-1">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className={primaryButtonClass}
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Memproses...</span>
                          </>
                        ) : (
                          <>
                            <span>Masuk</span>
                            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  <p className="mt-6 text-center text-sm text-[#64748B]">
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('register')}
                      className="font-semibold text-[#2563EB] transition-colors hover:text-[#10243A] hover:underline"
                    >
                      Daftar Sekarang
                    </button>
                  </p>
                </motion.div>
              )}

              {authMode === 'register' && (
                <motion.div key="auth-register-form" {...cardMotion}>
                  <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
                    <AuthInputField
                      id="register-name"
                      name="fullName"
                      label="Nama Lengkap"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFieldError('fullName');
                      }}
                      placeholder="Masukkan nama lengkap"
                      icon={User}
                      error={fieldErrors.fullName}
                    />

                    <AuthInputField
                      id="register-identifier"
                      name="identifier"
                      label="Email"
                      type="email"
                      autoComplete="email"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        clearFieldError('identifier');
                      }}
                      placeholder="nama@email.com"
                      icon={Mail}
                      error={fieldErrors.identifier}
                    />

                    <AuthInputField
                      id="register-password"
                      name="password"
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError('password');
                      }}
                      placeholder={`Buat password (min. ${PASSWORD_MIN_LENGTH} karakter)`}
                      icon={Lock}
                      error={fieldErrors.password}
                      showPasswordToggle
                      isPasswordVisible={showPassword}
                      onTogglePassword={() => setShowPassword((prev) => !prev)}
                      passwordToggleLabel={
                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                      }
                    />

                    <AuthInputField
                      id="register-confirm-password"
                      name="confirmPassword"
                      label="Konfirmasi Password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError('confirmPassword');
                      }}
                      placeholder="Ulangi password Anda"
                      icon={Lock}
                      error={fieldErrors.confirmPassword}
                      showPasswordToggle
                      isPasswordVisible={showConfirmPassword}
                      onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
                      passwordToggleLabel={
                        showConfirmPassword
                          ? 'Sembunyikan konfirmasi password'
                          : 'Tampilkan konfirmasi password'
                      }
                    />

                    <div className="pt-1">
                      <button type="submit" disabled={isSubmitting} className={primaryButtonClass}>
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Mendaftarkan akun...</span>
                          </>
                        ) : (
                          <>
                            <span>Daftar Sekarang</span>
                            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  <p className="mt-6 text-center text-sm text-[#64748B]">
                    Sudah punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('login')}
                      className="font-semibold text-[#2563EB] transition-colors hover:text-[#10243A] hover:underline"
                    >
                      Masuk
                    </button>
                  </p>
                </motion.div>
              )}

              {authMode === 'forgot' && (
                <motion.div key="auth-forgot-form" {...cardMotion}>
                  <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
                    <AuthInputField
                      id="forgot-identifier"
                      name="identifier"
                      label="Email atau Username"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        clearFieldError('identifier');
                      }}
                      placeholder="Masukkan email atau username"
                      icon={Mail}
                      error={fieldErrors.identifier}
                    />

                    <div className="pt-1">
                      <button type="submit" disabled={isSubmitting} className={primaryButtonClass}>
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Mengirim...</span>
                          </>
                        ) : (
                          <>
                            <span>Kirim tautan reset</span>
                            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  <button
                    type="button"
                    onClick={() => handleSwitchMode('login')}
                    className="mx-auto mt-6 flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] transition-colors hover:text-[#10243A] hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Kembali ke halaman masuk
                  </button>
                </motion.div>
              )}

              {authMode === 'reset' && (
                <motion.div key="auth-reset-form" {...cardMotion}>
                  <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
                    <AuthInputField
                      id="reset-password"
                      name="password"
                      label="Password Baru"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError('password');
                      }}
                      placeholder={`Buat password (min. ${PASSWORD_MIN_LENGTH} karakter)`}
                      icon={Lock}
                      error={fieldErrors.password}
                      showPasswordToggle
                      isPasswordVisible={showPassword}
                      onTogglePassword={() => setShowPassword((prev) => !prev)}
                      passwordToggleLabel={
                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                      }
                    />

                    <AuthInputField
                      id="reset-confirm-password"
                      name="confirmPassword"
                      label="Konfirmasi Password Baru"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError('confirmPassword');
                      }}
                      placeholder="Ulangi password baru Anda"
                      icon={Lock}
                      error={fieldErrors.confirmPassword}
                      showPasswordToggle
                      isPasswordVisible={showConfirmPassword}
                      onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
                      passwordToggleLabel={
                        showConfirmPassword
                          ? 'Sembunyikan konfirmasi password'
                          : 'Tampilkan konfirmasi password'
                      }
                    />

                    <div className="pt-1">
                      <button type="submit" disabled={isSubmitting} className={primaryButtonClass}>
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Menyimpan...</span>
                          </>
                        ) : (
                          <>
                            <span>Simpan password baru</span>
                            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  <button
                    type="button"
                    onClick={() => handleSwitchMode('login')}
                    className="mx-auto mt-6 flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] transition-colors hover:text-[#10243A] hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Kembali ke halaman masuk
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          </div>
        </main>
      </div>

      {/* Message toast: floats above the card so the login card keeps its size */}
      <AnimatePresence>
        {formBanner && (
          <div className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center sm:inset-x-6">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              role={formBanner.type === 'error' ? 'alert' : 'status'}
              className={cn(
                'pointer-events-auto flex w-full max-w-[460px] items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed shadow-[0_16px_40px_-18px_rgba(16,36,58,0.35)]',
                formBanner.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-[#93C5FD]/70 bg-[#EFF6FF] text-[#1D2939]',
              )}
            >
              {formBanner.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
              )}
              <span className="flex-1">{formBanner.message}</span>
              <button
                type="button"
                onClick={() => setFormBanner(null)}
                aria-label="Tutup pesan"
                className="shrink-0 rounded-md p-0.5 opacity-60 transition-opacity hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LoginPage;
