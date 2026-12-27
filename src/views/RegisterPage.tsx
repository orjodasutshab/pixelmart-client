import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, Ticket, Upload, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthShowcaseShell } from '../components/AuthShowcaseShell';
import { BrandMark } from '../components/BrandMark';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { UserAvatar } from '../components/ProductArtwork';
import { useApp } from '../context/AppContext';
import {
  apiRequest,
  getDashboardPath,
  getSafeRedirectPath,
  validatePasswordRules,
} from '../lib/api';
import type { PublicUser } from '../types';

export function RegisterPage() {
  const { user, authLoading, setSession } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const intended = (location.state as { from?: string } | null)?.from || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photo, setPhoto] = useState('');
  const [referralCode, setReferralCode] = useState(() => {
    try {
      return (new URLSearchParams(location.search).get('ref') || '').trim().toUpperCase();
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      const target = getSafeRedirectPath(intended, getDashboardPath(user.role));
      navigate(target, { replace: true });
    }
  }, [authLoading, user, intended, navigate]);

  const checks = validatePasswordRules(password);
  const passwordValid = checks.valid;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    setUploadingPhoto(true);
    try {
      const res = await apiRequest<{ url: string }>('/api/uploads/avatar-public', {
        method: 'POST',
        body: form,
      });
      setPhoto(res.url);
      toast.success('Profile photo uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!passwordValid) {
      setError('Password must have at least 6 characters, one uppercase letter, and one lowercase letter.');
      toast.error('Please satisfy all password requirements.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      toast.error('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: PublicUser; token: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          photo: photo.trim(),
          password,
          ...(referralCode.trim() ? { referralCode: referralCode.trim().toUpperCase() } : {}),
        },
      });
      setSession(res.user, res.token);
      toast.success('Account created! Welcome to PixelMart.');
      const target = getSafeRedirectPath(intended, '/dashboard/buyer');
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShowcaseShell
      cardClassName="max-w-full md:max-w-[458px]"
      desktopCardClassName="lg:max-w-[468px]"
      cardPaddingClassName="p-5 sm:p-6 lg:p-6 xl:p-7"
    >
      <div className="flex justify-center">
        <BrandMark />
      </div>

      <h2 className="mt-2.5 text-center font-display text-[1.48rem] sm:text-[1.56rem] xl:text-[1.66rem] leading-[1.14] font-bold tracking-[-0.025em] text-[#0A0D14]">
        Create your account
      </h2>
      <p className="mt-1 text-center text-[12px] text-[#525B76] leading-snug">
        Start as a buyer and apply to sell digital assets anytime.
      </p>

      {error && (
        <div className="mt-2.5 p-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-[12px] text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="mt-3.5">
        <GoogleSignInButton
          intended={intended}
          label="Sign up with Google"
          onError={setError}
          className="w-full h-11 lg:h-10 px-4 text-[13.5px] lg:text-[13px] font-semibold text-[#0F172A] bg-white border border-[#D8DEED] rounded-xl shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)] hover:bg-[#F8F9FE] hover:border-[#BCC6E0] active:scale-[0.99] disabled:opacity-60 transition-all inline-flex items-center justify-center gap-2.5"
        />
      </div>

      <div className="my-3 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E4E8F2]" />
        <span className="text-[11px] font-medium text-[#525B76] whitespace-nowrap">
          or register with email
        </span>
        <div className="h-px flex-1 bg-[#E4E8F2]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 lg:space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-2.5">
          <div>
            <label htmlFor="reg-name" className="block text-[12px] lg:text-[11.5px] font-semibold text-[#0F172A] mb-1">
              Full Name
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="reg-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Amina Chowdhury"
                className="w-full h-11 lg:h-9.5 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl pl-9 lg:pl-8.5 pr-3 text-[13.5px] lg:text-[12.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-[12px] lg:text-[11.5px] font-semibold text-[#0F172A] mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 lg:h-9.5 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl pl-9 lg:pl-8.5 pr-3 text-[13.5px] lg:text-[12.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-2.5">
          <div>
            <label htmlFor="reg-password" className="block text-[12px] lg:text-[11.5px] font-semibold text-[#0F172A] mb-1">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create password"
                className="w-full h-11 lg:h-9.5 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl pl-9 lg:pl-8.5 pr-10 lg:pr-8.5 text-[13.5px] lg:text-[12.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 lg:p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#EEF2FF] transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4 lg:w-3.5 lg:h-3.5" /> : <Eye className="w-4 h-4 lg:w-3.5 lg:h-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-[12px] lg:text-[11.5px] font-semibold text-[#0F172A] mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-11 lg:h-9.5 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl pl-9 lg:pl-8.5 pr-3 text-[13.5px] lg:text-[12.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] lg:text-[10.5px]">
          {[
            { ok: checks.length, label: '6+ chars' },
            { ok: checks.upper, label: 'Uppercase (A–Z)' },
            { ok: checks.lower, label: 'Lowercase (a–z)' },
          ].map((rule) => (
            <span
              key={rule.label}
              className={`inline-flex items-center gap-1 ${rule.ok ? 'text-[#15803D] font-semibold' : 'text-[#64748B]'}`}
            >
              <Check className={`w-3 h-3 ${rule.ok ? 'opacity-100' : 'opacity-40'}`} aria-hidden="true" />
              <span>{rule.label}</span>
            </span>
          ))}
          {confirmPassword.length > 0 && confirmPassword !== password && (
            <span className="font-semibold text-[#B91C1C]">Passwords don&apos;t match</span>
          )}
        </div>

        <div>
          <label htmlFor="reg-photo" className="block text-[12px] lg:text-[11.5px] font-semibold text-[#0F172A] mb-1">
            Profile Photo <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <div className="flex items-center gap-2">
            <UserAvatar src={photo} name={name || 'New User'} size="sm" />
            <input
              id="reg-photo"
              type="url"
              value={photo.startsWith('/public-uploads/') ? '' : photo}
              onChange={(e) => setPhoto(e.target.value)}
              placeholder={photo.startsWith('/public-uploads/') ? 'Uploaded image ready' : 'Image URL'}
              className="flex-1 min-w-0 h-10 lg:h-9 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl px-3 text-[12.5px] lg:text-[12px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
            />
            <label className="inline-flex items-center gap-1.5 h-10 lg:h-9 px-3 text-[12px] lg:text-[11.5px] font-semibold text-[#0F172A] bg-white border border-[#D4DAE8] rounded-xl hover:border-[#6366F1]/60 hover:text-[#5B21F6] cursor-pointer whitespace-nowrap shrink-0 transition-all">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{uploadingPhoto ? 'Uploading...' : 'Upload'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="reg-referral" className="block text-[12px] lg:text-[11.5px] font-semibold text-[#0F172A] mb-1">
            Referral Code <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <div className="relative">
            <Ticket
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-[15px] h-[15px] text-[#64748B]"
              aria-hidden="true"
            />
            <input
              id="reg-referral"
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              placeholder="PM-ABC123"
              className="w-full h-10 lg:h-9 bg-[#FBFCFF] border border-[#D4DAE8] rounded-xl pl-9 lg:pl-8.5 pr-3 text-[13px] lg:text-[12.5px] font-mono uppercase text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingPhoto}
          className="mt-1 w-full h-11 lg:h-10.5 px-5 inline-flex items-center justify-center gap-2 text-[14px] lg:text-[13.5px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] rounded-xl shadow-[0_14px_30px_-10px_rgba(91,33,246,0.58)] hover:brightness-105 hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.99] disabled:opacity-60 transition-all"
        >
          <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
          {!submitting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
        </button>
      </form>

      <p className="mt-3 text-center text-[11px] text-[#64748B]">
        By registering, you agree to our{' '}
        <Link to="/terms" className="text-[#4F46E5] hover:underline font-medium">
          Terms
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="text-[#4F46E5] hover:underline font-medium">
          Privacy Policy
        </Link>
        .
      </p>

      <p className="mt-2.5 text-center text-[12.5px] text-[#434B61]">
        Already have an account?{' '}
        <Link
          to="/login"
          state={intended ? { from: intended } : undefined}
          className="font-semibold text-[#5B21F6] hover:text-[#2563EB] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShowcaseShell>
  );
}
