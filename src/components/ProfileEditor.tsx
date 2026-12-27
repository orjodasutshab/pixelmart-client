import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Store,
  Upload,
  UploadCloud,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { apiRequest, formatDate, validatePasswordRules } from '../lib/api';
import type { PublicUser } from '../types';
import { UserAvatar } from './ProductArtwork';
import { StatusText } from './StatusText';

const MAX_BIO_LENGTH = 500;

export function ProfileEditor({
  includeSellerFields = false,
  showBanner = true,
}: {
  includeSellerFields?: boolean;
  showBanner?: boolean;
}) {
  const { user, setSession, updateUserState, logoutAll } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [photo, setPhoto] = useState(user?.photo || '');
  const [storeName, setStoreName] = useState(user?.storeName || '');
  const [storeDescription, setStoreDescription] = useState(user?.storeDescription || '');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [revokingSessions, setRevokingSessions] = useState(false);

  useEffect(() => {
    if (!user) return;
    setPhoto(user.photo || '');
  }, [user?.photo]);

  if (!user) return null;

  const uploadPhotoFile = async (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Please select a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be 2MB or smaller.');
      return;
    }
    const form = new FormData();
    form.append('file', file);
    setUploading(true);
    try {
      const res = await apiRequest<{ url: string }>('/api/uploads/image', {
        method: 'POST',
        body: form,
      });
      setPhoto(res.url);
      toast.success('Photo uploaded. Click Save Profile to apply.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadPhotoFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadPhotoFile(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest<{ user: PublicUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: {
          name: name.trim(),
          phone: phone.trim(),
          bio: bio.trim().slice(0, MAX_BIO_LENGTH),
          photo: photo.trim(),
          ...(includeSellerFields
            ? { storeName: storeName.trim(), storeDescription: storeDescription.trim() }
            : {}),
        },
      });
      updateUserState(res.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const hasPassword = user.hasPassword !== false;
  const authLabel =
    user.authProvider === 'both'
      ? 'Google + Password'
      : user.authProvider === 'google'
        ? 'Google Sign-In'
        : 'Email & Password';

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const rules = validatePasswordRules(newPassword);
    if (!rules.valid) {
      toast.error('New password must be at least 6 characters with one uppercase and one lowercase letter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await apiRequest<{ user: PublicUser; token: string; message: string }>(
        '/api/auth/change-password',
        {
          method: 'POST',
          body: { currentPassword, newPassword },
        }
      );
      setSession(res.user, res.token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleLogoutAll = async () => {
    setRevokingSessions(true);
    try {
      await logoutAll();
    } finally {
      setRevokingSessions(false);
    }
  };

  const isUploadedPhoto = photo.startsWith('/public-uploads/');

  return (
    <div className="space-y-5 min-w-0">
      {showBanner && (
        <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#31119C] via-[#4F25E6] to-[#2563EB] px-6 py-5 sm:px-7 sm:py-6 shadow-[0_18px_40px_-18px_rgba(67,56,202,0.52)]">
          <div
            className="pointer-events-none absolute -top-12 right-16 w-48 h-48 rounded-full bg-white/10 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-44 bg-gradient-to-l from-white/10 to-transparent"
            aria-hidden="true"
          />
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-[1.45rem] sm:text-[1.72rem] leading-[1.12] font-bold tracking-[-0.02em] text-white">
                Manage Your Profile
              </h1>
              <p className="mt-1 text-[13px] sm:text-[13.5px] text-indigo-100/90">
                Keep your personal details and contact info up to date.
              </p>
            </div>
            <div
              className="hidden sm:flex shrink-0 w-12 h-12 rounded-2xl bg-white/14 border border-white/22 items-center justify-center text-white/85"
              aria-hidden="true"
            >
              <User className="w-6 h-6" />
            </div>
          </div>
        </div>
      )}

      {/* Main Profile Form Card */}
      <form
        onSubmit={handleSave}
        className="rounded-[24px] bg-white border border-[#E6E9F5] shadow-[0_16px_42px_-22px_rgba(30,27,75,0.18)] p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EBEEF7]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="rounded-2xl overflow-hidden shrink-0 ring-2 ring-[#EEF2FF]">
              <UserAvatar src={photo} name={name || user.name} size="lg" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[1.15rem] sm:text-[1.24rem] font-bold text-[#0A0D14] truncate">
                {user.name}
              </h2>
              <p className="text-[12.5px] text-[#646D85] mt-0.5 truncate">
                {user.email} <span aria-hidden="true">·</span> Joined {formatDate(user.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-[12.5px] shrink-0">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#334155] capitalize">
              <User className="w-3.5 h-3.5 text-[#5B21F6]" aria-hidden="true" />
              {user.role}
            </span>
            <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
            {user.status === 'active' ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                <BadgeCheck
                  className="w-4 h-4 text-[#16A34A] fill-[#DCFCE7] shrink-0"
                  aria-hidden="true"
                />
                <span>Active</span>
              </span>
            ) : (
              <StatusText status={user.status} />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-[12.5px] font-semibold text-[#0F172A] mb-1.5">
              Full Name *
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="prof-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-11 bg-[#FBFCFF] border border-[#D8DEED] rounded-xl pl-10 pr-3.5 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-email" className="block text-[12.5px] font-semibold text-[#475569] mb-1.5">
              Email (read-only)
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="prof-email"
                disabled
                value={user.email}
                className="w-full h-11 bg-[#F2F4FA] border border-[#E4E8F2] rounded-xl pl-10 pr-3.5 text-[13.5px] text-[#525B76] cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-[12.5px] font-semibold text-[#0F172A] mb-1.5">
              Phone
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="prof-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 0100"
                className="w-full h-11 bg-[#FBFCFF] border border-[#D8DEED] rounded-xl pl-10 pr-3.5 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-role" className="block text-[12.5px] font-semibold text-[#475569] mb-1.5">
              Role &amp; Account Status
            </label>
            <div className="relative">
              <Briefcase
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5B21F6]"
                aria-hidden="true"
              />
              <input
                id="prof-role"
                disabled
                value={`${user.role.charAt(0).toUpperCase() + user.role.slice(1)} · ${user.status.charAt(0).toUpperCase() + user.status.slice(1)}`}
                className="w-full h-11 bg-[#F2F4FA] border border-[#E4E8F2] rounded-xl pl-10 pr-3.5 text-[13px] font-semibold text-[#4F46E5] cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Profile Photo Dropzone + Optional URL */}
        <div className="space-y-2.5">
          <span className="block text-[12.5px] font-semibold text-[#0F172A]">
            Profile Photo
          </span>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-3.5 transition-colors ${
              dragActive
                ? 'border-[#5B21F6] bg-[#EEF2FF]'
                : 'border-[#C4B5FD] bg-[#F8F7FF]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white border border-[#E0E7FF] flex items-center justify-center text-[#5B21F6] shrink-0 shadow-[0_4px_12px_-6px_rgba(91,33,246,0.28)]">
                <UploadCloud className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                  {uploading
                    ? 'Uploading image...'
                    : isUploadedPhoto
                      ? 'Uploaded image ready'
                      : 'Drag and drop or upload a photo'}
                </p>
                <p className="text-[11.5px] text-[#64748B]">
                  JPG, PNG or WebP (max 2MB)
                </p>
              </div>
            </div>

            <label className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-[12.5px] font-semibold text-[#0F172A] bg-white border border-[#D8DEED] rounded-xl hover:border-[#6366F1] hover:text-[#5B21F6] cursor-pointer whitespace-nowrap shrink-0 transition-all shadow-[0_2px_8px_-4px_rgba(15,23,42,0.1)]">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="relative">
            <Link2
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              id="prof-photo"
              type="url"
              aria-label="Profile photo URL"
              value={isUploadedPhoto ? '' : photo}
              onChange={(e) => setPhoto(e.target.value)}
              placeholder={
                isUploadedPhoto
                  ? 'Uploaded image active — paste a URL to replace it'
                  : 'Or paste an image URL (https://...)'
              }
              className="w-full h-10 bg-[#FBFCFF] border border-[#E2E6F2] rounded-xl pl-9 pr-3.5 text-[12.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/10 focus:outline-none transition-all"
            />
          </div>
        </div>

        {includeSellerFields && (
          <div className="pt-5 border-t border-[#EBEEF7] space-y-4">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#0A0D14]">
              <Store className="w-4 h-4 text-[#5B21F6]" aria-hidden="true" />
              <span>Public Store Details</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-store" className="block text-[12.5px] font-semibold text-[#0F172A] mb-1.5">
                  Public Store Name
                </label>
                <input
                  id="prof-store"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full h-11 bg-[#FBFCFF] border border-[#D8DEED] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
                />
              </div>
              <div>
                <label htmlFor="prof-store-desc" className="block text-[12.5px] font-semibold text-[#0F172A] mb-1.5">
                  Store Tagline / Summary
                </label>
                <input
                  id="prof-store-desc"
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  className="w-full h-11 bg-[#FBFCFF] border border-[#D8DEED] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
                />
              </div>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="prof-bio" className="text-[12.5px] font-semibold text-[#0F172A]">
              Bio
            </label>
            <span className="text-[11.5px] text-[#64748B] tabular-nums">
              {bio.length}/{MAX_BIO_LENGTH}
            </span>
          </div>
          <textarea
            id="prof-bio"
            rows={3}
            maxLength={MAX_BIO_LENGTH}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell buyers or creators a bit about your work..."
            className="w-full bg-[#FBFCFF] border border-[#D8DEED] rounded-xl px-3.5 py-2.5 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all resize-y"
          />
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center justify-center gap-2 h-11 px-6 text-[14px] font-semibold text-white bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] rounded-xl shadow-[0_12px_26px_-10px_rgba(91,33,246,0.58)] hover:brightness-105 hover:-translate-y-[1px] active:translate-y-0 disabled:opacity-60 transition-all"
        >
          <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save Profile'}</span>
        </button>
      </form>

      {/* Security & Sessions Card */}
      <section className="rounded-[24px] bg-white border border-[#E6E9F5] shadow-[0_16px_42px_-22px_rgba(30,27,75,0.16)] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EBEEF7]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#5B21F6] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-[1.05rem] font-bold text-[#0A0D14]">
                Security &amp; Sessions
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Sign-in method: {authLabel}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#0F172A]">
            <KeyRound className="w-4 h-4 text-[#5B21F6]" aria-hidden="true" />
            <span>{hasPassword ? 'Change Password' : 'Set Account Password'}</span>
          </div>

          {hasPassword && (
            <div>
              <label htmlFor="sec-cur-pw" className="block text-[12.5px] font-semibold text-[#0F172A] mb-1.5">
                Current Password
              </label>
              <input
                id="sec-cur-pw"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-11 bg-[#FBFCFF] border border-[#D8DEED] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sec-new-pw" className="block text-[12.5px] font-semibold text-[#0F172A] mb-1.5">
                New Password
              </label>
              <input
                id="sec-new-pw"
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="6+ chars, upper & lower"
                className="w-full h-11 bg-[#FBFCFF] border border-[#D8DEED] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
            <div>
              <label htmlFor="sec-confirm-pw" className="block text-[12.5px] font-semibold text-[#0F172A] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="sec-confirm-pw"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full h-11 bg-[#FBFCFF] border border-[#D8DEED] rounded-xl px-3.5 text-[13.5px] text-[#0A0D14] placeholder:text-[#8490A7] focus:bg-white focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/12 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={updatingPassword}
              className="inline-flex items-center justify-center h-10 px-5 text-[13px] font-semibold text-white bg-[#0F172A] rounded-xl hover:bg-[#5B21F6] disabled:opacity-60 transition-colors"
            >
              {updatingPassword
                ? 'Updating...'
                : hasPassword
                  ? 'Update Password'
                  : 'Save Password'}
            </button>

            <button
              type="button"
              onClick={() => void handleLogoutAll()}
              disabled={revokingSessions}
              className="inline-flex items-center gap-1.5 h-10 px-4 text-[12.5px] font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl hover:bg-[#FEE2E2] disabled:opacity-60 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{revokingSessions ? 'Signing out...' : 'Sign out all devices'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
