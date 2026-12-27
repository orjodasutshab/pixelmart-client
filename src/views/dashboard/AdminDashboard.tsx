import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Database,
  Download,
  Eye,
  FileText,
  HardDrive,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { InvoiceModal } from '../../components/InvoiceModal';
import { EmptyState, LoadingPage } from '../../components/StateViews';
import { StatusText } from '../../components/StatusText';
import { Modal } from '../../components/ui/Modal';
import { StatStrip } from '../../components/ui/StatStrip';
import { useApp } from '../../context/AppContext';
import { apiDownload, apiRequest, downloadCsv, formatCurrency, formatDate, safeExternalHref } from '../../services/api';
import type {
  AdminActivityLog,
  AdminCategoryItem,
  AdminStats,
  Coupon,
  Order,
  PaymentRecord,
  Product,
  PublicUser,
  ReferralSummaryItem,
  SystemHealthPayload,
  Review,
  UserRole,
} from '../../types';

function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs text-[#991B1B]">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#991B1B] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEE2E2]"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Retry
      </button>
    </div>
  );
}

function MonthsToggle({ value, onChange }: { value: 6 | 12; onChange: (next: 6 | 12) => void }) {
  return (
    <div className="inline-flex items-center gap-1 p-1 bg-[#ECEEF2] rounded-md">
      {([6, 12] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${
            value === m ? 'bg-white text-[#111317] shadow-2xs' : 'text-[#4B5262] hover:text-[#111317]'
          }`}
        >
          {m} months
        </button>
      ))}
    </div>
  );
}

function formatActionLabel(action: string): string {
  return action
    .replace(/\./g, ' · ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const TARGET_TYPE_LABELS: Record<AdminActivityLog['targetType'], string> = {
  user: 'User',
  seller_application: 'Seller App',
  verification: 'Verification',
  product: 'Product',
  review: 'Review',
  category: 'Category',
  coupon: 'Coupon',
  refund: 'Refund',
  referral: 'Referral',
  system: 'System',
};

// ==================== OVERVIEW ====================
export function AdminOverviewPage() {
  const [months, setMonths] = useState<6 | 12>(6);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AdminStats>(`/api/admin/stats?months=${months}`);
      setStats(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load admin metrics.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !stats) return <LoadingPage label="Loading platform analytics..." />;

  const kpis = [
    { label: 'Total Users', value: String(stats?.totalUsers ?? 0) },
    { label: 'Buyers', value: String(stats?.totalBuyers ?? 0) },
    { label: 'Sellers', value: String(stats?.totalSellers ?? 0) },
    { label: 'Total Products', value: String(stats?.totalProducts ?? 0) },
    { label: 'Pending Approvals', value: String(stats?.pendingApprovals ?? 0) },
    { label: 'Total Orders', value: String(stats?.totalOrders ?? 0) },
    { label: 'Verified Gross Revenue', value: formatCurrency(stats?.verifiedGrossRevenue ?? 0) },
    { label: 'Platform Commission (10%)', value: formatCurrency(stats?.platformCommissionTotal ?? 0) },
  ];

  const queueCards = [
    {
      label: 'Pending Products',
      value: stats?.pendingApprovals ?? 0,
      to: '/dashboard/admin/products',
      hint: 'Awaiting catalog review',
    },
    {
      label: 'Seller Applications',
      value: stats?.pendingSellerApps ?? 0,
      to: '/dashboard/admin/sellers',
      hint: 'Buyer-to-seller requests',
    },
    {
      label: 'Badge Verifications',
      value: stats?.pendingVerifications ?? 0,
      to: '/dashboard/admin/sellers',
      hint: 'Verified creator requests',
    },
    {
      label: 'Pending Refunds',
      value: stats?.pendingRefunds ?? 0,
      to: '/dashboard/admin/payments',
      hint:
        (stats?.refundedOrders ?? 0) > 0
          ? `${stats?.refundedOrders} refunded (${formatCurrency(stats?.refundedVolume ?? 0)})`
          : 'Buyer refund requests',
    },
    {
      label: 'Blocked Accounts',
      value: stats?.blockedUsers ?? 0,
      to: '/dashboard/admin/users',
      hint: 'Suspended user access',
    },
    {
      label: 'Active Admins',
      value: stats?.activeAdmins ?? 0,
      to: '/dashboard/admin/users',
      hint: (stats?.activeAdmins ?? 0) <= 1 ? 'Sole admin protected' : 'Multi-admin coverage',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#111317]">Platform Control Overview</h2>
          <p className="text-xs text-[#666E80]">
            Live metrics aggregated directly from users, catalog, orders, payments, and reviews.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <MonthsToggle value={months} onChange={setMonths} />
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      <StatStrip
        items={kpis}
        columnsClassName="grid-cols-2 sm:grid-cols-4 xl:grid-cols-4"
        size="compact"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {queueCards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="group bg-white border border-[#E4E6EB] rounded-lg p-4 hover:border-[#1D4ED8] transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#4B5262]">{card.label}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#8A93A5] group-hover:text-[#1D4ED8] transition-colors" />
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#111317] tabular-nums">{card.value}</p>
              <p className="text-[11px] text-[#666E80] mt-0.5">{card.hint}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#E4E6EB] rounded-lg p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111317]">
                Monthly Revenue &amp; Commission
              </h2>
              <p className="text-xs text-[#666E80]">
                Paid orders only · Last {stats?.monthsWindow ?? months} months
              </p>
            </div>
            <span className="text-xs font-mono text-[#4B5262]">
              {stats?.paidOrders ?? 0} paid / {stats?.totalOrders ?? 0} total orders
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.monthlyRevenue || []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EB" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#666E80' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#666E80' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 6, border: '1px solid #E4E6EB', fontSize: 12 }}
                  formatter={(v: unknown) => formatCurrency(Number(v || 0))}
                />
                <Area type="monotone" dataKey="revenue" name="Gross Revenue" stroke="#1D4ED8" fill="#EFF4FF" strokeWidth={2} />
                <Area type="monotone" dataKey="commission" name="Commission (10%)" stroke="#111317" fill="#F2F3F5" strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E4E6EB] rounded-lg p-5">
          <h2 className="font-display text-base font-semibold text-[#111317]">
            User Registrations
          </h2>
          <p className="text-xs text-[#666E80] mb-4">
            New accounts created over the last {stats?.monthsWindow ?? months} months
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.userRegistrations || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EB" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#666E80' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#666E80' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 6, border: '1px solid #E4E6EB', fontSize: 12 }} />
                <Bar dataKey="users" name="Registrations" fill="#111317" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-[#E4E6EB] rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111317]">Product Category Distribution</h2>
              <p className="text-xs text-[#666E80]">Catalog count grouped by category</p>
            </div>
            <Link to="/dashboard/admin/categories" className="text-xs font-medium text-[#1D4ED8] hover:underline">
              Manage categories
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.categoryDistribution || []} layout="vertical" margin={{ left: 24, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EB" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#666E80' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="category" width={130} tick={{ fontSize: 12, fill: '#111317' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 6, border: '1px solid #E4E6EB', fontSize: 12 }} />
                <Bar dataKey="count" name="Products" fill="#1D4ED8" radius={[0, 3, 3, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E4E6EB] rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111317]">Recent Admin Activity</h2>
              <p className="text-xs text-[#666E80]">Latest privileged actions recorded</p>
            </div>
            <Link to="/dashboard/admin/activity" className="text-xs font-medium text-[#1D4ED8] hover:underline">
              View all logs
            </Link>
          </div>
          {!stats?.recentActivity?.length ? (
            <div className="flex-1 flex items-center justify-center text-center py-8 border border-dashed border-[#E4E6EB] rounded-md">
              <p className="text-xs text-[#666E80] max-w-xs">
                No admin actions recorded yet. Role updates, approvals, category edits, and moderation actions will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E6EB] flex-1">
              {stats.recentActivity.map((log) => (
                <li key={log.id} className="py-2.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[#1D4ED8]">{formatActionLabel(log.action)}</span>
                    <span className="text-[#666E80] whitespace-nowrap">{formatDateTime(log.createdAt)}</span>
                  </div>
                  <p className="text-xs text-[#111317] line-clamp-2">{log.summary}</p>
                  <p className="text-[11px] text-[#666E80]">by {log.adminName}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

// ==================== USERS ====================
export function AdminUsersPage() {
  const { user: currentAdmin } = useApp();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<PublicUser | null>(null);
  const [pendingRole, setPendingRole] = useState<{ user: PublicUser; nextRole: UserRole } | null>(null);
  const [pendingStatus, setPendingStatus] = useState<{ user: PublicUser; nextStatus: 'active' | 'blocked' } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (q.trim()) qs.set('q', q.trim());
    if (roleFilter !== 'all') qs.set('role', roleFilter);
    try {
      const res = await apiRequest<{ users: PublicUser[] }>(`/api/admin/users?${qs.toString()}`);
      setUsers(res.users);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load users.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [q, roleFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeAdminCount = useMemo(
    () => users.filter((u) => u.role === 'admin' && u.status === 'active').length,
    [users]
  );

  const visibleUsers = useMemo(
    () => users.filter((u) => statusFilter === 'all' || u.status === statusFilter),
    [users, statusFilter]
  );

  const confirmRoleChange = async () => {
    if (!pendingRole) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/users/${pendingRole.user.id}/role`, {
        method: 'PATCH',
        body: { role: pendingRole.nextRole },
      });
      toast.success(`Updated ${pendingRole.user.name}'s role to ${pendingRole.nextRole}.`);
      setPendingRole(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to change role.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!pendingStatus) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/users/${pendingStatus.user.id}/status`, {
        method: 'PATCH',
        body: { status: pendingStatus.nextStatus },
      });
      toast.success(
        pendingStatus.nextStatus === 'blocked'
          ? `${pendingStatus.user.name} blocked and signed out.`
          : `${pendingStatus.user.name} unblocked.`
      );
      setPendingStatus(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSoleActiveAdmin = (u: PublicUser) =>
    u.role === 'admin' && u.status === 'active' && activeAdminCount <= 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or email..."
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white min-w-[240px]"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="all">All roles</option>
          <option value="buyer">Buyers</option>
          <option value="seller">Sellers</option>
          <option value="admin">Admins</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
        <span className="text-xs text-[#666E80] ml-auto">
          {visibleUsers.length} account(s) shown
        </span>
      </div>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : visibleUsers.length === 0 ? (
        <EmptyState title="No matching accounts" description="Adjust your search or role/status filters." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[840px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Account Status</th>
                <th className="py-3 px-4 font-medium">Registered</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {visibleUsers.map((u) => {
                const isSelf = currentAdmin?.id === u.id;
                const lockAdmin = isSelf || isSoleActiveAdmin(u);
                return (
                  <tr key={u.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-[#111317]">{u.name}</span>
                        {u.isVerifiedSeller && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-label="Verified Seller" />
                        )}
                        {isSelf && <span className="text-[11px] text-[#666E80]">(You)</span>}
                      </div>
                      {lockAdmin && u.role === 'admin' && (
                        <p className="text-[11px] text-[#666E80] flex items-center gap-1 mt-0.5">
                          <ShieldAlert className="w-3 h-3" />
                          {isSelf ? 'Self-demotion & blocking disabled' : 'Only active admin protected'}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#4B5262]">{u.email}</td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Change role for ${u.name}`}
                        value={u.role}
                        disabled={lockAdmin && u.role === 'admin'}
                        onChange={(e) => {
                          const nextRole = e.target.value as UserRole;
                          if (nextRole !== u.role) setPendingRole({ user: u, nextRole });
                        }}
                        className="border border-[#CFD4DC] rounded-sm px-2 py-1 text-xs bg-white capitalize disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <option value="buyer">Buyer</option>
                        <option value="seller">Seller</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-3 px-4"><StatusText status={u.status} /></td>
                    <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(u.createdAt)}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => setSelected(u)}
                        className="text-xs font-medium text-[#111317] hover:text-[#1D4ED8]"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        disabled={u.status === 'active' && lockAdmin}
                        onClick={() =>
                          setPendingStatus({
                            user: u,
                            nextStatus: u.status === 'active' ? 'blocked' : 'active',
                          })
                        }
                        className={`text-xs font-medium hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline ${
                          u.status === 'active' ? 'text-[#B91C1C]' : 'text-[#15803D]'
                        }`}
                      >
                        {u.status === 'active' ? 'Block' : 'Unblock'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name ?? 'User Details'} maxWidth="md">
        {selected && (
          <dl className="space-y-2.5 text-xs">
            <div><dt className="text-[#666E80]">User ID</dt><dd className="font-mono mt-0.5">{selected.id}</dd></div>
            <div><dt className="text-[#666E80]">Email</dt><dd className="font-mono mt-0.5">{selected.email}</dd></div>
            <div><dt className="text-[#666E80]">Role / Status</dt><dd className="capitalize mt-0.5">{selected.role} · {selected.status}</dd></div>
            <div><dt className="text-[#666E80]">Verified Seller</dt><dd className="mt-0.5">{selected.isVerifiedSeller ? 'Yes' : 'No'}</dd></div>
            <div><dt className="text-[#666E80]">Phone</dt><dd className="mt-0.5">{selected.phone || '—'}</dd></div>
            <div><dt className="text-[#666E80]">Bio</dt><dd className="mt-0.5 text-[#4B5262]">{selected.bio || '—'}</dd></div>
            {selected.storeName && <div><dt className="text-[#666E80]">Store</dt><dd className="mt-0.5">{selected.storeName}</dd></div>}
            <div><dt className="text-[#666E80]">Registered</dt><dd className="mt-0.5">{formatDateTime(selected.createdAt)}</dd></div>
          </dl>
        )}
      </Modal>

      <Modal
        open={Boolean(pendingRole)}
        onClose={() => !submitting && setPendingRole(null)}
        title="Confirm Role Change"
        subtitle={
          pendingRole
            ? `Change ${pendingRole.user.name}'s role from ${pendingRole.user.role} to ${pendingRole.nextRole}? Their existing sessions will be revoked.`
            : undefined
        }
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setPendingRole(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button type="button" disabled={submitting} onClick={() => void confirmRoleChange()} className="px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60">
              {submitting ? 'Updating...' : 'Confirm Change'}
            </button>
          </>
        }
      >
        {pendingRole && (
          <p className="text-xs text-[#4B5262]">
            {pendingRole.nextRole === 'admin'
              ? 'Granting Admin gives full access to users, catalog moderation, payments, categories, coupons, and audit logs.'
              : `This account will immediately lose its previous "${pendingRole.user.role}" permissions and must sign in again.`}
          </p>
        )}
      </Modal>

      <Modal
        open={Boolean(pendingStatus)}
        onClose={() => !submitting && setPendingStatus(null)}
        title={pendingStatus?.nextStatus === 'blocked' ? 'Block User Account' : 'Unblock User Account'}
        subtitle={
          pendingStatus?.nextStatus === 'blocked'
            ? `Block ${pendingStatus.user.name} (${pendingStatus.user.email})? Active sessions will be invalidated immediately.`
            : pendingStatus
              ? `Restore active sign-in access for ${pendingStatus.user.name}?`
              : undefined
        }
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setPendingStatus(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void confirmStatusChange()}
              className={`px-3.5 py-2 text-xs font-medium text-white rounded-md disabled:opacity-60 ${
                pendingStatus?.nextStatus === 'blocked' ? 'bg-[#B91C1C] hover:bg-[#991B1B]' : 'bg-[#15803D] hover:bg-[#166534]'
              }`}
            >
              {submitting ? 'Saving...' : pendingStatus?.nextStatus === 'blocked' ? 'Confirm Block' : 'Confirm Unblock'}
            </button>
          </>
        }
      >
        <p className="text-xs text-[#4B5262]">
          {pendingStatus?.nextStatus === 'blocked'
            ? 'Blocked users cannot sign in, upload products, check out, or access protected downloads.'
            : 'The user will be able to sign in again with their existing credentials.'}
        </p>
      </Modal>
    </div>
  );
}

// ==================== SELLERS & VERIFICATIONS ====================
export function AdminSellersPage() {
  const [tab, setTab] = useState<'applications' | 'verifications'>('applications');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [applications, setApplications] = useState<PublicUser[]>([]);
  const [verifications, setVerifications] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState<{ kind: 'app' | 'ver'; userId: string; name: string } | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ applications: PublicUser[]; verifications: PublicUser[] }>(
        '/api/admin/seller-applications'
      );
      setApplications(res.applications);
      setVerifications(res.verifications);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load seller applications.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (kind: 'app' | 'ver', userId: string, decision: 'approve' | 'reject', rejectionReason = '') => {
    if (decision === 'reject' && rejectionReason.trim().length < 5) {
      toast.error('Please enter a rejection reason of at least 5 characters.');
      return;
    }
    setSubmitting(true);
    const endpoint = kind === 'app' ? `/api/admin/seller-applications/${userId}` : `/api/admin/verifications/${userId}`;
    try {
      await apiRequest(endpoint, { method: 'PATCH', body: { decision, rejectionReason: rejectionReason.trim() } });
      toast.success(decision === 'approve' ? 'Approved successfully.' : 'Rejected with reason saved.');
      setRejectTarget(null);
      setReason('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredApps = applications.filter(
    (u) => statusFilter === 'all' || u.sellerApplication?.status === statusFilter
  );
  const filteredVers = verifications.filter(
    (u) => statusFilter === 'all' || u.verification?.status === statusFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#ECEEF2] rounded-md">
          <button
            type="button"
            onClick={() => setTab('applications')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm ${tab === 'applications' ? 'bg-white text-[#111317]' : 'text-[#4B5262]'}`}
          >
            Seller Applications ({applications.filter((a) => a.sellerApplication?.status === 'pending').length} pending)
          </button>
          <button
            type="button"
            onClick={() => setTab('verifications')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm ${tab === 'verifications' ? 'bg-white text-[#111317]' : 'text-[#4B5262]'}`}
          >
            Badge Verifications ({verifications.filter((v) => v.verification?.status === 'pending').length} pending)
          </button>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'approved' | 'rejected')}
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-xs bg-white"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : tab === 'applications' ? (
        filteredApps.length === 0 ? (
          <EmptyState title="No seller applications" description="No buyer seller applications match this filter." />
        ) : (
          <div className="bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
            {filteredApps.map((u) => {
              const app = u.sellerApplication!;
              const link = safeExternalHref(app.portfolioUrl);
              return (
                <div key={u.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-base font-semibold text-[#111317]">{app.storeName}</h3>
                      <StatusText status={app.status} />
                      <span className="text-xs text-[#666E80]">{formatDate(app.submittedAt)}</span>
                    </div>
                    <p className="text-xs text-[#4B5262]">{u.name} ({u.email}) · {app.specialty}</p>
                    <p className="text-sm text-[#4B5262] pt-1">{app.storeDescription}</p>
                    {link && (
                      <a href={link} target="_blank" rel="noopener noreferrer" className="text-xs text-[#1D4ED8] hover:underline inline-block">
                        {link}
                      </a>
                    )}
                    {app.rejectionReason && (
                      <p className="text-xs text-[#991B1B]">Rejection reason: {app.rejectionReason}</p>
                    )}
                  </div>
                  {app.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void decide('app', u.id, 'approve')}
                        className="px-3.5 py-2 text-xs font-medium text-white bg-[#15803D] rounded-md hover:bg-[#166534] disabled:opacity-60"
                      >
                        Approve &amp; Promote
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setReason('');
                          setRejectTarget({ kind: 'app', userId: u.id, name: app.storeName });
                        }}
                        className="px-3.5 py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : filteredVers.length === 0 ? (
        <EmptyState title="No verification requests" description="No seller verification requests match this filter." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
          {filteredVers.map((u) => {
            const ver = u.verification!;
            const link = safeExternalHref(ver.website);
            return (
              <div key={u.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display text-base font-semibold text-[#111317]">{u.storeName || u.name}</h3>
                    <StatusText status={ver.status} />
                  </div>
                  <p className="text-xs text-[#666E80]">{u.name} ({u.email}) · Submitted {formatDate(ver.submittedAt)}</p>
                  <p className="text-sm text-[#4B5262] pt-1">{ver.businessNote}</p>
                  {link && (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="text-xs text-[#1D4ED8] hover:underline">
                      {link}
                    </a>
                  )}
                  {ver.rejectionReason && (
                    <p className="text-xs text-[#991B1B]">Rejection reason: {ver.rejectionReason}</p>
                  )}
                </div>
                {ver.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void decide('ver', u.id, 'approve')}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-60"
                    >
                      Grant Verified Badge
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setReason('');
                        setRejectTarget({ kind: 'ver', userId: u.id, name: u.storeName || u.name });
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => !submitting && setRejectTarget(null)}
        title={rejectTarget ? `Reject ${rejectTarget.name}` : 'Reject Request'}
        subtitle="Provide a clear reason (at least 5 characters) visible to the applicant."
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setRejectTarget(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => rejectTarget && void decide(rejectTarget.kind, rejectTarget.userId, 'reject', reason)}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md disabled:opacity-60"
            >
              {submitting ? 'Rejecting...' : 'Confirm Rejection'}
            </button>
          </>
        }
      >
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Provide a clear reason for rejection..."
          className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
        />
      </Modal>
    </div>
  );
}

// ==================== PRODUCTS ====================
export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejecting, setRejecting] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [promoting, setPromoting] = useState<Product | null>(null);
  const [promoUntil, setPromoUntil] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = statusFilter === 'all' ? '' : `?status=${statusFilter}`;
    try {
      const res = await apiRequest<{ products: Product[] }>(`/api/admin/products${qs}`);
      setProducts(res.products);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load products.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleProducts = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.sellerName.toLowerCase().includes(term) ||
        p.categoryName.toLowerCase().includes(term)
    );
  }, [products, q]);

  const setStatus = async (
    p: Product,
    status: Product['status'],
    rejectionReason = '',
    isFeatured?: boolean,
    featuredUntil?: string | null
  ) => {
    if (status === 'rejected' && rejectionReason.trim().length < 6) {
      toast.error('Please enter a rejection reason of at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/products/${p.id}/status`, {
        method: 'PATCH',
        body: {
          status,
          rejectionReason: rejectionReason.trim(),
          ...(typeof isFeatured === 'boolean' ? { isFeatured } : {}),
          ...(featuredUntil !== undefined ? { featuredUntil } : {}),
        },
      });
      toast.success(`Updated "${p.name}".`);
      setRejecting(null);
      setPromoting(null);
      setReason('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update product.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ archived?: boolean; message?: string }>(
        `/api/admin/products/${deleteTarget.id}`,
        { method: 'DELETE' }
      );
      toast.success(res.archived ? res.message || 'Product archived.' : `Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 bg-[#ECEEF2] rounded-md">
          {['all', 'pending', 'approved', 'rejected', 'archived'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize ${
                statusFilter === st ? 'bg-white text-[#111317]' : 'text-[#4B5262]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search product, seller, or category..."
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-xs bg-white min-w-[240px]"
        />
      </div>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : visibleProducts.length === 0 ? (
        <EmptyState title="No products found" description="No catalog items match your search or status filter." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Product Name</th>
                <th className="py-3 px-4 font-medium">Seller</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Price</th>
                <th className="py-3 px-4 font-medium text-right">Sales</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Submitted</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {visibleProducts.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAFAFB] align-top">
                  <td className="py-3 px-4 max-w-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="font-medium text-[#111317] truncate">{p.name}</p>
                      {p.isFeatured && (
                        <span className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#D97706]">
                          <Star className="w-3 h-3 fill-current" />
                          Featured
                        </span>
                      )}
                    </div>
                    {p.isFeatured && p.featuredUntil && (
                      <p className="text-[11px] text-[#666E80] mt-0.5">
                        Promoted until {formatDate(p.featuredUntil)}
                      </p>
                    )}
                    {p.rejectionReason && (
                      <p className="text-[11px] text-[#991B1B] mt-0.5 line-clamp-1">Reason: {p.rejectionReason}</p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#4B5262]">{p.sellerName}</td>
                  <td className="py-3 px-4 text-xs text-[#4B5262]">{p.categoryName}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    {formatCurrency(p.discountPrice ?? p.price)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{p.totalSales}</td>
                  <td className="py-3 px-4"><StatusText status={p.status} /></td>
                  <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(p.createdAt)}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2.5 text-xs">
                    <Link to={`/products/${p.id}`} className="text-[#4B5262] hover:text-[#111317]">View</Link>
                    {p.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPromoting(p);
                          setPromoUntil(p.featuredUntil ? p.featuredUntil.slice(0, 10) : '');
                        }}
                        title="Manage featured promotion"
                        className={p.isFeatured ? 'text-[#D97706]' : 'text-[#666E80] hover:text-[#111317]'}
                      >
                        <Star className={`w-3.5 h-3.5 inline ${p.isFeatured ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    {p.status !== 'approved' && (
                      <button type="button" onClick={() => void setStatus(p, 'approved')} className="font-medium text-[#15803D] hover:underline">
                        Approve
                      </button>
                    )}
                    {p.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReason(p.rejectionReason || '');
                          setRejecting(p);
                        }}
                        className="font-medium text-[#B91C1C] hover:underline"
                      >
                        Reject
                      </button>
                    )}
                    {p.status !== 'archived' && (
                      <button type="button" onClick={() => void setStatus(p, 'archived')} className="text-[#52525B] hover:underline">
                        Archive
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Delete ${p.name}`}
                      className="text-[#666E80] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(rejecting)}
        onClose={() => !submitting && setRejecting(null)}
        title={rejecting ? `Reject "${rejecting.name}"` : 'Reject Product'}
        subtitle="A rejection reason (6+ chars) is required and displayed directly to the seller."
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setRejecting(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => rejecting && void setStatus(rejecting, 'rejected', reason)}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md disabled:opacity-60"
            >
              {submitting ? 'Rejecting...' : 'Reject Product'}
            </button>
          </>
        }
      >
        <textarea
          rows={3}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Explain what must be fixed before resubmission..."
          className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
        />
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !submitting && setDeleteTarget(null)}
        title={deleteTarget?.totalSales ? 'Archive Product with Sales' : 'Delete Product'}
        subtitle={
          deleteTarget
            ? deleteTarget.totalSales > 0
              ? `"${deleteTarget.name}" has ${deleteTarget.totalSales} paid sale(s). Confirming will archive it instead of deleting so buyers keep download access.`
              : `Permanently delete "${deleteTarget.name}" and its uploaded file?`
            : undefined
        }
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setDeleteTarget(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void confirmDelete()}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md disabled:opacity-60"
            >
              {submitting ? 'Processing...' : deleteTarget?.totalSales ? 'Archive Product' : 'Delete Permanently'}
            </button>
          </>
        }
      >
        <p className="text-xs text-[#4B5262]">This action will be recorded in the Admin Activity Logs.</p>
      </Modal>

      <Modal
        open={Boolean(promoting)}
        onClose={() => !submitting && setPromoting(null)}
        title="Featured Product Promotion"
        subtitle={promoting ? `Promote "${promoting.name}" in the storefront Featured spotlight.` : undefined}
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setPromoting(null)}
              className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md"
            >
              Cancel
            </button>
            {promoting?.isFeatured && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => promoting && void setStatus(promoting, 'approved', '', false, null)}
                className="px-3.5 py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] disabled:opacity-60"
              >
                Remove Feature
              </button>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                promoting &&
                void setStatus(
                  promoting,
                  'approved',
                  '',
                  true,
                  promoUntil ? `${promoUntil}T23:59:59.000Z` : null
                )
              }
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#D97706] rounded-md hover:bg-[#B45309] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : promoting?.isFeatured ? 'Update Promotion' : 'Promote Product'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="promo-until" className="block text-xs font-medium text-[#111317] mb-1">
              Promotion End Date (optional)
            </label>
            <input
              id="promo-until"
              type="date"
              value={promoUntil}
              onChange={(e) => setPromoUntil(e.target.value)}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono"
            />
            <p className="text-[11px] text-[#666E80] mt-1">
              Leave blank to feature indefinitely until removed manually. Expired promotions automatically leave the Featured carousel.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ==================== ORDERS ====================
export function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (q.trim()) qs.set('q', q.trim());
    if (status !== 'all') qs.set('status', status);
    try {
      const res = await apiRequest<{ orders: Order[] }>(`/api/admin/orders?${qs.toString()}`);
      setOrders(res.orders);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load orders.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportOrders = () => {
    if (orders.length === 0) {
      toast.error('No orders to export.');
      return;
    }
    downloadCsv(
      'pixelmart-orders.csv',
      ['Order Number', 'Buyer Name', 'Buyer Email', 'Items', 'Subtotal', 'Coupon', 'Discount', 'Total', 'Payment Status', 'Order Status', 'Gateway', 'Transaction ID', 'Created At'],
      orders.map((o) => [
        o.orderNumber,
        o.buyerName,
        o.buyerEmail,
        o.items.length,
        o.subtotal,
        o.couponCode || '',
        o.discountAmount,
        o.totalAmount,
        o.paymentStatus,
        o.orderStatus,
        o.paymentGateway,
        o.transactionId || '',
        o.createdAt,
      ])
    );
    toast.success('Orders CSV exported.');
  };

  const selectedCommission = selected
    ? selected.items.reduce((sum, i) => sum + (Number.isFinite(i.commission) ? i.commission : i.lineTotal * 0.1), 0)
    : 0;
  const selectedSellerNet = selected
    ? selected.items.reduce((sum, i) => sum + (Number.isFinite(i.netEarnings) ? i.netEarnings : i.lineTotal * 0.9), 0)
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search Order ID or Buyer Email..."
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white min-w-[260px]"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <button
          type="button"
          onClick={exportOrders}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB] ml-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>
      <p className="text-xs text-[#666E80]">Orders can only be marked paid via verified gateway settlement.</p>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" description="Orders placed by buyers will appear here." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Buyer</th>
                <th className="py-3 px-4 font-medium">Items</th>
                <th className="py-3 px-4 font-medium">Payment</th>
                <th className="py-3 px-4 font-medium">Order Status</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAFAFB]">
                  <td className="py-3 px-4 font-mono text-xs">{o.orderNumber}</td>
                  <td className="py-3 px-4">
                    <p className="text-xs font-medium text-[#111317]">{o.buyerName}</p>
                    <p className="text-[11px] font-mono text-[#666E80]">{o.buyerEmail}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#4B5262]">{o.items.length} item(s)</td>
                  <td className="py-3 px-4"><StatusText status={o.paymentStatus} /></td>
                  <td className="py-3 px-4"><StatusText status={o.orderStatus} /></td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(o.totalAmount)}</td>
                  <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(o.createdAt)}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(o)}
                      aria-label={`View order ${o.orderNumber}`}
                      className="p-1.5 text-[#4B5262] hover:text-[#1D4ED8]"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Order ${selected.orderNumber}` : 'Order Details'}
        subtitle={selected ? `${selected.buyerName} · ${selected.buyerEmail} · ${selected.paymentGateway}` : undefined}
        maxWidth="lg"
        footer={
          selected && (
            <>
              <button
                type="button"
                onClick={() => setInvoiceOrderId(selected.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
              >
                <FileText className="w-3.5 h-3.5" />
                View Invoice
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md"
              >
                Close
              </button>
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            {selected.refundRequest && (
              <div className="rounded-md border border-[#E4E6EB] bg-[#FAFAFB] p-3 text-xs space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#111317]">Refund Request:</span>
                  <StatusText
                    status={
                      selected.refundRequest.status === 'pending'
                        ? 'refund_requested'
                        : selected.refundRequest.status === 'approved'
                          ? 'refunded'
                          : 'rejected'
                    }
                  />
                </div>
                <p className="text-[#4B5262]">{selected.refundRequest.reason}</p>
                {selected.refundRequest.adminNote && (
                  <p className="text-[#4B5262]">Admin note: {selected.refundRequest.adminNote}</p>
                )}
              </div>
            )}
            <ul className="divide-y divide-[#E4E6EB] border-y border-[#E4E6EB]">
              {selected.items.map((i) => (
                <li key={i.productId} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <p className="font-medium text-[#111317]">{i.productName} ×{i.quantity}</p>
                    <p className="text-[11px] text-[#666E80]">Seller: {i.sellerName} · {i.fileType} · v{i.purchasedVersion}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p>{formatCurrency(i.lineTotal)}</p>
                    <p className="text-[11px] text-[#666E80]">
                      Fee {formatCurrency(i.commission)} · Net {formatCurrency(i.netEarnings)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#666E80]">Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(selected.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666E80]">
                  Discount {selected.couponCode ? `(${selected.couponCode})` : ''}
                </dt>
                <dd className="font-mono tabular-nums text-[#15803D]">
                  {selected.discountAmount > 0 ? `-${formatCurrency(selected.discountAmount)}` : '$0'}
                </dd>
              </div>
              {(selected.pointsDiscountAmount ?? 0) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[#666E80]">
                    Reward Points{selected.pointsRedeemed ? ` (${selected.pointsRedeemed} pts)` : ''}
                  </dt>
                  <dd className="font-mono tabular-nums text-[#15803D]">
                    -{formatCurrency(selected.pointsDiscountAmount || 0)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[#666E80]">Platform Commission (10%)</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(selectedCommission)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666E80]">Seller Net Share (90%)</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(selectedSellerNet)}</dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E6EB] text-sm font-semibold text-[#111317]">
                <dt>Order Total</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(selected.totalAmount)}</dd>
              </div>
              <div className="flex justify-between pt-2 text-[11px] text-[#666E80]">
                <dt>Transaction ID</dt>
                <dd className="font-mono">{selected.transactionId || '—'}</dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      <InvoiceModal
        orderId={invoiceOrderId}
        open={Boolean(invoiceOrderId)}
        onClose={() => setInvoiceOrderId(null)}
      />
    </div>
  );
}

// ==================== PAYMENTS & REFUNDS ====================
interface AdminRefundRow {
  order: Order;
  payment: PaymentRecord | null;
}

export function AdminPaymentsPage() {
  const [tab, setTab] = useState<'transactions' | 'refunds'>('transactions');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [refunds, setRefunds] = useState<AdminRefundRow[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [refundStatusFilter, setRefundStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<PaymentRecord | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    order: Order;
    decision: 'approve' | 'reject';
  } | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (q.trim()) qs.set('q', q.trim());
    if (status !== 'all') qs.set('status', status);
    try {
      const [payRes, refRes] = await Promise.all([
        apiRequest<{ payments: PaymentRecord[] }>(`/api/admin/payments?${qs.toString()}`),
        apiRequest<{ refunds: AdminRefundRow[] }>('/api/admin/refunds'),
      ]);
      setPayments(payRes.payments);
      setRefunds(refRes.refunds || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load payments.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    let verifiedTotal = 0;
    let verifiedCount = 0;
    let refundedTotal = 0;
    let refundedCount = 0;
    let pendingCount = 0;
    let failedCount = 0;
    for (const p of payments) {
      if (p.status === 'verified') {
        verifiedTotal += p.amount;
        verifiedCount += 1;
      } else if (p.status === 'refunded') {
        refundedTotal += p.refundedAmount ?? p.amount;
        refundedCount += 1;
      } else if (p.status === 'pending') {
        pendingCount += 1;
      } else {
        failedCount += 1;
      }
    }
    return { verifiedTotal, verifiedCount, refundedTotal, refundedCount, pendingCount, failedCount };
  }, [payments]);

  const pendingRefundCount = useMemo(
    () => refunds.filter((r) => r.order.refundRequest?.status === 'pending').length,
    [refunds]
  );

  const visibleRefunds = useMemo(
    () => refunds.filter((r) => refundStatusFilter === 'all' || r.order.refundRequest?.status === refundStatusFilter),
    [refunds, refundStatusFilter]
  );

  const submitRefundDecision = async () => {
    if (!reviewTarget) return;
    const note = adminNote.trim();
    if (reviewTarget.decision === 'reject' && note.length < 5) {
      toast.error('Please enter a rejection note of at least 5 characters.');
      return;
    }
    setSubmittingRefund(true);
    try {
      await apiRequest(`/api/admin/refunds/${encodeURIComponent(reviewTarget.order.id)}`, {
        method: 'PATCH',
        body: { decision: reviewTarget.decision, adminNote: note },
      });
      toast.success(
        reviewTarget.decision === 'approve'
          ? `Refund approved for order ${reviewTarget.order.orderNumber}.`
          : `Refund rejected for order ${reviewTarget.order.orderNumber}.`
      );
      setReviewTarget(null);
      setAdminNote('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to process refund decision.');
    } finally {
      setSubmittingRefund(false);
    }
  };

  const exportPayments = () => {
    if (payments.length === 0) {
      toast.error('No payment records to export.');
      return;
    }
    downloadCsv(
      'pixelmart-payments.csv',
      ['Transaction ID', 'Order Number', 'Buyer Email', 'Gateway', 'Amount', 'Currency', 'Status', 'Method', 'Mode', 'PaymentIntent', 'Refund ID', 'Reference', 'Validated At'],
      payments.map((p) => [
        p.transactionId,
        p.orderNumber,
        p.buyerEmail,
        p.gateway,
        p.amount,
        p.currency,
        p.status,
        p.validationDetails.method,
        p.validationDetails.mode,
        p.gatewayPaymentIntentId || '',
        p.stripeRefundId || '',
        p.validationDetails.reference,
        p.validatedAt || '',
      ])
    );
    toast.success('Payments CSV exported.');
  };

  return (
    <div className="space-y-5">
      <StatStrip
        items={[
          { label: 'Verified Total', value: formatCurrency(summary.verifiedTotal) },
          { label: 'Verified Payments', value: String(summary.verifiedCount) },
          { label: 'Refunded Volume', value: formatCurrency(summary.refundedTotal) },
          { label: 'Pending Refunds', value: String(pendingRefundCount) },
          { label: 'Failed / Cancelled', value: String(summary.failedCount) },
        ]}
        columnsClassName="grid-cols-2 lg:grid-cols-5"
        size="compact"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#ECEEF2] rounded-md">
          <button
            type="button"
            onClick={() => setTab('transactions')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm ${
              tab === 'transactions' ? 'bg-white text-[#111317]' : 'text-[#4B5262]'
            }`}
          >
            Transactions ({payments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('refunds')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm ${
              tab === 'refunds' ? 'bg-white text-[#111317]' : 'text-[#4B5262]'
            }`}
          >
            Refund Requests ({pendingRefundCount} pending)
          </button>
        </div>

        {tab === 'transactions' ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search Transaction or Order ID..."
              className="border border-[#CFD4DC] rounded-md px-3 py-2 text-xs bg-white min-w-[220px] font-mono"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="border border-[#CFD4DC] rounded-md px-3 py-2 text-xs bg-white"
            >
              <option value="all">All statuses</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={exportPayments}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB]"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        ) : (
          <select
            value={refundStatusFilter}
            onChange={(e) => setRefundStatusFilter(e.target.value as 'all' | 'pending' | 'approved' | 'rejected')}
            className="border border-[#CFD4DC] rounded-md px-3 py-2 text-xs bg-white"
          >
            <option value="all">All requests</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        )}
      </div>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : tab === 'transactions' ? (
        payments.length === 0 ? (
          <EmptyState title="No payment transactions" description="Gateway-verified transactions will appear here." />
        ) : (
          <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-3 px-4 font-medium">Transaction ID</th>
                  <th className="py-3 px-4 font-medium">Order ID</th>
                  <th className="py-3 px-4 font-medium">Buyer</th>
                  <th className="py-3 px-4 font-medium">Gateway</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Validated</th>
                  <th className="py-3 px-4 font-medium text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4 font-mono text-xs">{p.transactionId}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#4B5262]">{p.orderNumber}</td>
                    <td className="py-3 px-4 text-xs font-mono text-[#4B5262]">{p.buyerEmail}</td>
                    <td className="py-3 px-4 text-xs capitalize">{p.gateway}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(p.amount)}</td>
                    <td className="py-3 px-4"><StatusText status={p.status} /></td>
                    <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(p.refundedAt || p.validatedAt)}</td>
                    <td className="py-3 px-4 text-right">
                      <button type="button" onClick={() => setSelected(p)} className="text-xs font-medium text-[#1D4ED8] hover:underline">
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : visibleRefunds.length === 0 ? (
        <EmptyState title="No refund requests" description="Buyer refund requests will appear here for review." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
          {visibleRefunds.map(({ order, payment }) => {
            const rr = order.refundRequest!;
            return (
              <div key={order.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[#111317]">{order.orderNumber}</span>
                    <StatusText
                      status={rr.status === 'pending' ? 'refund_requested' : rr.status === 'approved' ? 'refunded' : 'rejected'}
                    />
                    <span className="text-xs text-[#666E80]">
                      {formatCurrency(order.totalAmount)} · {payment?.gateway || order.paymentGateway}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B5262]">
                    {order.buyerName} ({order.buyerEmail}) · Requested {formatDateTime(rr.requestedAt)}
                  </p>
                  <p className="text-sm text-[#111317] pt-1">{rr.reason}</p>
                  {rr.adminNote && (
                    <p className="text-xs text-[#4B5262]">Admin note: {rr.adminNote}</p>
                  )}
                  {rr.refundReference && (
                    <p className="text-[11px] font-mono text-[#1D4ED8]">Refund ID: {rr.refundReference}</p>
                  )}
                </div>
                {rr.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={submittingRefund}
                      onClick={() => {
                        setAdminNote('');
                        setReviewTarget({ order, decision: 'approve' });
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-60"
                    >
                      Approve Refund
                    </button>
                    <button
                      type="button"
                      disabled={submittingRefund}
                      onClick={() => {
                        setAdminNote('');
                        setReviewTarget({ order, decision: 'reject' });
                      }}
                      className="px-3.5 py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Validation Audit" maxWidth="md">
        {selected && (
          <dl className="space-y-2 text-xs">
            <div><dt className="text-[#666E80]">Transaction ID</dt><dd className="font-mono mt-0.5">{selected.transactionId}</dd></div>
            <div><dt className="text-[#666E80]">Gateway Reference</dt><dd className="font-mono mt-0.5">{selected.validationDetails.reference}</dd></div>
            {selected.gatewayPaymentIntentId && (
              <div><dt className="text-[#666E80]">PaymentIntent / Ref</dt><dd className="font-mono mt-0.5 break-all">{selected.gatewayPaymentIntentId}</dd></div>
            )}
            {selected.stripeRefundId && (
              <div><dt className="text-[#666E80]">Refund ID</dt><dd className="font-mono mt-0.5 text-[#1D4ED8] break-all">{selected.stripeRefundId}</dd></div>
            )}
            <div><dt className="text-[#666E80]">Mode / Method</dt><dd className="mt-0.5">{selected.validationDetails.mode} · {selected.validationDetails.method}</dd></div>
            <div><dt className="text-[#666E80]">Validation Note</dt><dd className="mt-0.5 text-[#4B5262]">{selected.validationDetails.note}</dd></div>
            <div><dt className="text-[#666E80]">Validated At</dt><dd className="mt-0.5">{formatDateTime(selected.validatedAt)}</dd></div>
            {selected.refundedAt && (
              <div><dt className="text-[#666E80]">Refunded At</dt><dd className="mt-0.5">{formatDateTime(selected.refundedAt)}</dd></div>
            )}
          </dl>
        )}
      </Modal>

      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => !submittingRefund && setReviewTarget(null)}
        title={
          reviewTarget?.decision === 'approve'
            ? `Approve Refund (${reviewTarget.order.orderNumber})`
            : `Reject Refund (${reviewTarget?.order.orderNumber || ''})`
        }
        subtitle={
          reviewTarget?.decision === 'approve'
            ? `Refund ${formatCurrency(reviewTarget.order.totalAmount)} to ${reviewTarget.order.buyerEmail}, revoke downloads, and exclude from seller/platform revenue.`
            : 'Provide a clear reason (at least 5 characters) visible to the buyer.'
        }
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              disabled={submittingRefund}
              onClick={() => setReviewTarget(null)}
              className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submittingRefund}
              onClick={() => void submitRefundDecision()}
              className={`px-3.5 py-2 text-xs font-medium text-white rounded-md disabled:opacity-60 ${
                reviewTarget?.decision === 'approve'
                  ? 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                  : 'bg-[#B91C1C] hover:bg-[#991B1B]'
              }`}
            >
              {submittingRefund
                ? 'Processing...'
                : reviewTarget?.decision === 'approve'
                  ? 'Confirm Refund'
                  : 'Confirm Rejection'}
            </button>
          </>
        }
      >
        <textarea
          rows={3}
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
          placeholder={
            reviewTarget?.decision === 'approve'
              ? 'Optional internal/buyer note regarding this refund...'
              : 'Explain why this refund request was declined...'
          }
          className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
        />
      </Modal>
    </div>
  );
}

// ==================== REVIEWS ====================
export function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'removed'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [target, setTarget] = useState<Review | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ reviews: Review[] }>('/api/admin/reviews');
      setReviews(res.reviews);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load reviews.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleReviews = useMemo(() => {
    const term = q.trim().toLowerCase();
    return reviews
      .filter((r) => statusFilter === 'all' || r.moderationStatus === statusFilter)
      .filter(
        (r) =>
          !term ||
          r.buyerName.toLowerCase().includes(term) ||
          r.productName.toLowerCase().includes(term) ||
          r.comment.toLowerCase().includes(term)
      );
  }, [reviews, q, statusFilter]);

  const confirmRemove = async () => {
    if (!target) return;
    if (reason.trim().length < 5) {
      toast.error('Please enter a moderation reason of at least 5 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/reviews/${target.id}/remove`, {
        method: 'PATCH',
        body: { reason: reason.trim() },
      });
      toast.success('Review removed and product rating recalculated.');
      setTarget(null);
      setReason('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to remove review.');
    } finally {
      setSubmitting(false);
    }
  };

  const restoreReview = async (r: Review) => {
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/reviews/${r.id}/restore`, { method: 'PATCH' });
      toast.success('Review restored and product rating recalculated.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to restore review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search reviewer, product, or comment..."
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white min-w-[260px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'removed')}
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="all">All statuses ({reviews.length})</option>
          <option value="active">Active ({reviews.filter((r) => r.moderationStatus === 'active').length})</option>
          <option value="removed">Removed ({reviews.filter((r) => r.moderationStatus === 'removed').length})</option>
        </select>
      </div>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : visibleReviews.length === 0 ? (
        <EmptyState title="No reviews found" description="No customer reviews match this filter." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[840px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Reviewer</th>
                <th className="py-3 px-4 font-medium">Product</th>
                <th className="py-3 px-4 font-medium">Rating</th>
                <th className="py-3 px-4 font-medium">Comment</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {visibleReviews.map((r) => (
                <tr key={r.id} className="align-top hover:bg-[#FAFAFB]">
                  <td className="py-3 px-4 text-xs font-medium">{r.buyerName}</td>
                  <td className="py-3 px-4 text-xs text-[#4B5262]">{r.productName}</td>
                  <td className="py-3 px-4 font-mono text-xs">{r.rating} / 5</td>
                  <td className="py-3 px-4 text-xs text-[#4B5262] max-w-md">
                    <p>{r.comment}</p>
                    {r.moderationReason && <p className="text-[#991B1B] mt-1">Reason: {r.moderationReason}</p>}
                  </td>
                  <td className="py-3 px-4"><StatusText status={r.moderationStatus} /></td>
                  <td className="py-3 px-4 text-xs text-[#666E80] whitespace-nowrap">{formatDate(r.createdAt)}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {r.moderationStatus === 'active' ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setReason('');
                          setTarget(r);
                        }}
                        className="text-xs font-medium text-[#B91C1C] hover:underline disabled:opacity-50"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void restoreReview(r)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => !submitting && setTarget(null)}
        title="Remove Review"
        subtitle="Enter a moderation reason (required for policy auditing)."
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setTarget(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button type="button" disabled={submitting} onClick={() => void confirmRemove()} className="px-3.5 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md disabled:opacity-60">
              {submitting ? 'Removing...' : 'Confirm Removal'}
            </button>
          </>
        }
      >
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Spam, abusive language, or off-topic content..."
          className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
        />
      </Modal>
    </div>
  );
}

// ==================== CATEGORIES ====================
export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', description: '', active: true });
  const [editing, setEditing] = useState<AdminCategoryItem | null>(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', active: true });
  const [deleteTarget, setDeleteTarget] = useState<AdminCategoryItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ categories: AdminCategoryItem[] }>('/api/admin/categories');
      setCategories(res.categories);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load categories.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          description: form.description.trim(),
          active: form.active,
        },
      });
      toast.success(`Category "${form.name.trim()}" created.`);
      setForm({ name: '', description: '', active: true });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/categories/${editing.id}`, {
        method: 'PATCH',
        body: {
          name: editForm.name.trim(),
          description: editForm.description.trim(),
          active: editForm.active,
        },
      });
      toast.success(`Updated category "${editForm.name.trim()}".`);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update category.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (c: AdminCategoryItem) => {
    try {
      await apiRequest(`/api/admin/categories/${c.id}`, {
        method: 'PATCH',
        body: { active: !c.active },
      });
      toast.success(`${c.name} marked ${!c.active ? 'active' : 'inactive'}.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update category.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/categories/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success(`Deleted category "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#111317]">Add Marketplace Category</h2>
          <p className="text-xs text-[#666E80]">Renaming a category automatically syncs the category name on all assigned products.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs mb-1 text-[#4B5262]">Category Name</label>
            <input
              required
              minLength={2}
              maxLength={60}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Motion Graphics"
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-5">
            <label className="block text-xs mb-1 text-[#4B5262]">Description</label>
            <input
              maxLength={240}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short description shown across discovery views"
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3 flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#4B5262]">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="rounded border-[#CFD4DC]"
              />
              Active
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              Add Category
            </button>
          </div>
        </div>
      </form>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories yet" description="Create your first marketplace category above." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Slug</th>
                <th className="py-3 px-4 font-medium">Description</th>
                <th className="py-3 px-4 font-medium text-right">Products</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAFAFB]">
                  <td className="py-3 px-4 font-medium text-[#111317]">{c.name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[#666E80]">{c.slug}</td>
                  <td className="py-3 px-4 text-xs text-[#4B5262] max-w-xs truncate">{c.description || '—'}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    {c.productCount}
                    <span className="text-[#8A93A5]"> ({c.approvedCount} live)</span>
                  </td>
                  <td className="py-3 px-4"><StatusText status={c.active ? 'active' : 'inactive'} /></td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-3 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditForm({ name: c.name, description: c.description || '', active: c.active });
                        setEditing(c);
                      }}
                      className="inline-flex items-center gap-1 text-[#111317] hover:text-[#1D4ED8]"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleActive(c)}
                      className="text-[#1D4ED8] hover:underline"
                    >
                      {c.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className="text-[#B91C1C] hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !submitting && setEditing(null)}
        title={editing ? `Edit "${editing.name}"` : 'Edit Category'}
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setEditing(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button type="submit" form="edit-category-form" disabled={submitting} className="px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60">
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="edit-category-form" onSubmit={handleSaveEdit} className="space-y-3">
          <div>
            <label className="block text-xs mb-1 text-[#4B5262]">Name</label>
            <input
              required
              minLength={2}
              maxLength={60}
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs mb-1 text-[#4B5262]">Description</label>
            <textarea
              rows={3}
              maxLength={240}
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#4B5262]">
            <input
              type="checkbox"
              checked={editForm.active}
              onChange={(e) => setEditForm({ ...editForm, active: e.target.checked })}
              className="rounded border-[#CFD4DC]"
            />
            Active in public marketplace filters
          </label>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !submitting && setDeleteTarget(null)}
        title="Delete Category"
        subtitle={
          deleteTarget && deleteTarget.productCount > 0
            ? `"${deleteTarget.name}" currently has ${deleteTarget.productCount} assigned product(s). Categories with products cannot be deleted — deactivate it instead.`
            : deleteTarget
              ? `Permanently delete the empty category "${deleteTarget.name}"?`
              : undefined
        }
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setDeleteTarget(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Close
            </button>
            {deleteTarget && deleteTarget.productCount === 0 && (
              <button type="button" disabled={submitting} onClick={() => void confirmDelete()} className="px-3.5 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md disabled:opacity-60">
                {submitting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            )}
          </>
        }
      >
        <p className="text-xs text-[#4B5262]">
          {deleteTarget && deleteTarget.productCount > 0
            ? 'Deactivating hides the category from new listings while preserving existing products and orders.'
            : 'This action will be recorded in the Admin Activity Logs.'}
        </p>
      </Modal>
    </div>
  );
}

// ==================== COUPONS ====================
export function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null);
  const [editTarget, setEditTarget] = useState<Coupon | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    code: '',
    type: 'percent' as 'percent' | 'fixed',
    value: '15',
    minOrder: '0',
    maxUses: '100',
    perUserLimit: '1',
    description: '',
    expiresAt: '2027-12-31',
  });
  const [editForm, setEditForm] = useState({
    type: 'percent' as 'percent' | 'fixed',
    value: '15',
    minOrder: '0',
    maxUses: '100',
    perUserLimit: '1',
    description: '',
    expiresAt: '2027-12-31',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons');
      setCoupons(res.coupons);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load coupons.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: {
          code: form.code.trim().toUpperCase(),
          type: form.type,
          value: Number(form.value),
          minOrder: Number(form.minOrder) || 0,
          maxUses: Number(form.maxUses),
          perUserLimit: Number(form.perUserLimit) || 1,
          description: form.description.trim(),
          expiresAt: `${form.expiresAt}T23:59:59.000Z`,
        },
      });
      toast.success('Coupon created.');
      setForm({ ...form, code: '', description: '' });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (c: Coupon) => {
    setEditTarget(c);
    setEditForm({
      type: c.type,
      value: String(c.value),
      minOrder: String(c.minOrder),
      maxUses: String(c.maxUses),
      perUserLimit: String(c.perUserLimit ?? 1),
      description: c.description || '',
      expiresAt: c.expiresAt.slice(0, 10),
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/coupons/${editTarget.id}`, {
        method: 'PATCH',
        body: {
          type: editForm.type,
          value: Number(editForm.value),
          minOrder: Number(editForm.minOrder) || 0,
          maxUses: Number(editForm.maxUses),
          perUserLimit: Number(editForm.perUserLimit) || 1,
          description: editForm.description.trim(),
          expiresAt: `${editForm.expiresAt}T23:59:59.000Z`,
        },
      });
      toast.success(`Updated coupon ${editTarget.code}.`);
      setEditTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggle = async (c: Coupon) => {
    try {
      await apiRequest(`/api/admin/coupons/${c.id}`, { method: 'PATCH', body: { active: !c.active } });
      toast.success(`Coupon ${c.code} ${!c.active ? 'enabled' : 'disabled'}.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update coupon.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/admin/coupons/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success(`Coupon ${deleteTarget.code} deleted.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#111317]">Create Coupon Code</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 items-end">
          <div>
            <label className="block text-xs mb-1">Code</label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="LAUNCH20"
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-xs mb-1">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as 'percent' | 'fixed' })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
            >
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1">Value</label>
            <input
              type="number"
              step="0.01"
              required
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs mb-1">Min Order ($)</label>
            <input
              type="number"
              step="0.01"
              value={form.minOrder}
              onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs mb-1">Max Uses</label>
            <input
              type="number"
              min={1}
              required
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs mb-1">Per Customer</label>
            <input
              type="number"
              min={1}
              max={10}
              required
              value={form.perUserLimit}
              onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs mb-1">Expires</label>
            <input
              type="date"
              required
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label className="block text-xs mb-1">Internal Note / Campaign (optional)</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Holiday promotion for verified digital packs"
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
          >
            Save Coupon
          </button>
        </div>
      </form>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : coupons.length === 0 ? (
        <EmptyState title="No coupons configured" description="Create a promotional code above to offer discounts at checkout." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">Discount</th>
                <th className="py-3 px-4 font-medium text-right">Min Order</th>
                <th className="py-3 px-4 font-medium text-right">Usage</th>
                <th className="py-3 px-4 font-medium text-right">Per User</th>
                <th className="py-3 px-4 font-medium">Expires</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {coupons.map((c) => {
                const expired = Boolean(c.isExpired) || new Date(c.expiresAt).getTime() < Date.now();
                const maxed = c.usedCount >= c.maxUses;
                return (
                  <tr key={c.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4">
                      <p className="font-mono font-semibold text-xs text-[#111317]">{c.code}</p>
                      {c.description && <p className="text-[11px] text-[#666E80] truncate max-w-[180px]">{c.description}</p>}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{c.type === 'percent' ? `${c.value}%` : formatCurrency(c.value)}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(c.minOrder)}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{c.usedCount} / {c.maxUses}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{c.perUserLimit ?? 1}</td>
                    <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(c.expiresAt)}</td>
                    <td className="py-3 px-4">
                      <StatusText
                        status={!c.active ? 'inactive' : expired || maxed ? 'rejected' : 'active'}
                        label={!c.active ? 'Disabled' : expired ? 'Expired' : maxed ? 'Limit reached' : 'Active'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right space-x-3 text-xs whitespace-nowrap">
                      <button type="button" onClick={() => openEdit(c)} className="text-[#4B5262] hover:text-[#111317]">
                        Edit
                      </button>
                      <button type="button" onClick={() => void toggle(c)} className="text-[#1D4ED8] hover:underline">
                        {c.active ? 'Disable' : 'Enable'}
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(c)} className="text-[#B91C1C] hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(editTarget)}
        onClose={() => !submitting && setEditTarget(null)}
        title={editTarget ? `Edit Coupon ${editTarget.code}` : 'Edit Coupon'}
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setEditTarget(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button type="submit" form="edit-coupon-form" disabled={submitting} className="px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60">
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="edit-coupon-form" onSubmit={handleUpdate} className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs mb-1">Type</label>
            <select
              value={editForm.type}
              onChange={(e) => setEditForm({ ...editForm, type: e.target.value as 'percent' | 'fixed' })}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
            >
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1">Value</label>
            <input type="number" step="0.01" required value={editForm.value} onChange={(e) => setEditForm({ ...editForm, value: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs mb-1">Min Order ($)</label>
            <input type="number" step="0.01" value={editForm.minOrder} onChange={(e) => setEditForm({ ...editForm, minOrder: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs mb-1">Max Uses</label>
            <input type="number" min={1} required value={editForm.maxUses} onChange={(e) => setEditForm({ ...editForm, maxUses: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs mb-1">Per Customer Limit</label>
            <input type="number" min={1} max={10} required value={editForm.perUserLimit} onChange={(e) => setEditForm({ ...editForm, perUserLimit: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs mb-1">Expires</label>
            <input type="date" required value={editForm.expiresAt} onChange={(e) => setEditForm({ ...editForm, expiresAt: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs mb-1">Campaign Note</label>
            <input value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm" />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !submitting && setDeleteTarget(null)}
        title="Delete Coupon Code"
        subtitle={deleteTarget ? `Permanently delete "${deleteTarget.code}"? Past orders remain unchanged.` : undefined}
        maxWidth="md"
        footer={
          <>
            <button type="button" disabled={submitting} onClick={() => setDeleteTarget(null)} className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md">
              Cancel
            </button>
            <button type="button" disabled={submitting} onClick={() => void confirmDelete()} className="px-3.5 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md disabled:opacity-60">
              {submitting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </>
        }
      >
        <p className="text-xs text-[#4B5262]">This action will be recorded in the Admin Activity Logs.</p>
      </Modal>
    </div>
  );
}

// ==================== ACTIVITY LOGS & SYSTEM MONITORING ====================
function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function AdminActivityLogsPage() {
  const [tab, setTab] = useState<'logs' | 'system'>('logs');
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [targetType, setTargetType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [health, setHealth] = useState<SystemHealthPayload | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState('');
  const [backingUp, setBackingUp] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (targetType !== 'all') qs.set('targetType', targetType);
    if (q.trim()) qs.set('q', q.trim());
    qs.set('limit', '300');
    try {
      const res = await apiRequest<{ logs: AdminActivityLog[]; total: number }>(
        `/api/admin/activity-logs?${qs.toString()}`
      );
      setLogs(res.logs);
      setTotal(res.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load activity logs.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [q, targetType]);

  const loadHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError('');
    try {
      const res = await apiRequest<SystemHealthPayload>('/api/admin/system/health');
      setHealth(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load system health metrics.';
      setHealthError(msg);
      toast.error(msg);
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (tab === 'system') void loadHealth();
  }, [tab, loadHealth]);

  const createBackup = async () => {
    setBackingUp(true);
    try {
      const res = await apiRequest<{
        backup: { fileName: string; bytes: number; sha256: string };
        backups: SystemHealthPayload['backups'];
      }>('/api/admin/system/backup', { method: 'POST' });
      toast.success(`Backup saved (${res.backup.fileName}).`);
      setHealth((prev) => (prev ? { ...prev, backups: res.backups } : prev));
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create backup snapshot.');
    } finally {
      setBackingUp(false);
    }
  };

  const downloadBackup = async () => {
    setDownloadingBackup(true);
    try {
      await apiDownload(
        '/api/admin/system/backup/download',
        `pixelmart-backup-${new Date().toISOString().slice(0, 10)}.json`
      );
      toast.success('Sanitized backup snapshot downloaded.');
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to download backup snapshot.');
    } finally {
      setDownloadingBackup(false);
    }
  };

  const exportLogs = () => {
    if (logs.length === 0) {
      toast.error('No activity logs to export.');
      return;
    }
    downloadCsv(
      'pixelmart-admin-activity-logs.csv',
      ['Timestamp', 'Admin Name', 'Admin Email', 'Action', 'Target Type', 'Target ID', 'Summary'],
      logs.map((l) => [
        l.createdAt,
        l.adminName,
        l.adminEmail,
        l.action,
        l.targetType,
        l.targetId,
        l.summary,
      ])
    );
    toast.success('Activity logs CSV exported.');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 border-b border-[#E4E6EB]">
        <button
          type="button"
          onClick={() => setTab('logs')}
          className={`px-3.5 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === 'logs'
              ? 'border-[#111317] text-[#111317]'
              : 'border-transparent text-[#666E80] hover:text-[#111317]'
          }`}
        >
          Activity Logs
        </button>
        <button
          type="button"
          onClick={() => setTab('system')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === 'system'
              ? 'border-[#111317] text-[#111317]'
              : 'border-transparent text-[#666E80] hover:text-[#111317]'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          System &amp; Backups
        </button>
      </div>

      {tab === 'system' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-base text-[#111317]">
                Runtime Health &amp; Backups
              </h2>
              <p className="text-xs text-[#666E80]">
                Live server metrics, security readiness checks, and atomic 6-collection backup snapshots (credentials redacted on downloads).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadHealth()}
                disabled={healthLoading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB] disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => void createBackup()}
                disabled={backingUp}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#232732] disabled:opacity-50"
              >
                <Database className="w-3.5 h-3.5" />
                {backingUp ? 'Saving...' : 'Create Backup'}
              </button>
              <button
                type="button"
                onClick={() => void downloadBackup()}
                disabled={downloadingBackup}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB] disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingBackup ? 'Preparing...' : 'Download JSON'}
              </button>
            </div>
          </div>

          {healthError && <InlineError message={healthError} onRetry={() => void loadHealth()} />}

          {healthLoading && !health ? (
            <LoadingPage />
          ) : health ? (
            <>
              <StatStrip
                items={[
                  { label: 'Uptime', value: formatUptime(health.uptimeSeconds) },
                  { label: 'API Requests', value: String(health.traffic.totalApiRequests) },
                  { label: 'Avg / p95 Latency', value: `${health.traffic.avgLatencyMs} / ${health.traffic.p95LatencyMs} ms` },
                  { label: 'Heap Used', value: `${health.memory.heapUsedLabel} (${health.memory.heapUsagePct}%)` },
                  { label: 'DB Mode', value: health.dbMode === 'mongodb' ? 'MongoDB' : 'Embedded' },
                ]}
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#111317]">
                    <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
                    Security Safeguards
                  </div>
                  <ul className="space-y-2 text-xs">
                    {[
                      ['Strict origin CORS', health.securityChecks.strictCors],
                      ['Security headers & CSP', health.securityChecks.securityHeaders],
                      ['Sliding-window rate limits', health.securityChecks.rateLimiting],
                      ['Canonical APP_URL configured', health.securityChecks.appUrlConfigured],
                      ['Persistent JWT secret', health.securityChecks.persistentJwtSecret],
                      ['Live Stripe configured', health.securityChecks.stripeLiveConfigured],
                      ['Google OAuth configured', health.securityChecks.googleOAuthConfigured],
                      ['Email provider configured', health.securityChecks.emailConfigured],
                    ].map(([label, ok]) => (
                      <li key={String(label)} className="flex items-center justify-between gap-2">
                        <span className="text-[#4B5262]">{String(label)}</span>
                        <span className={`font-medium ${ok ? 'text-[#0F766E]' : 'text-[#9A6700]'}`}>
                          {ok ? 'Active' : 'Optional'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#111317]">
                    <HardDrive className="w-4 h-4 text-[#1D4ED8]" />
                    Storage &amp; Traffic
                  </div>
                  <ul className="space-y-2 text-xs">
                    <li className="flex justify-between">
                      <span className="text-[#4B5262]">Data directory</span>
                      <span className="font-mono text-[#111317]">
                        {health.storage.dataDir.fileCount} files · {health.storage.dataDir.sizeLabel}
                      </span>
                    </li>
                    <li className="flex justify-between">
                      <span className="text-[#4B5262]">Private uploads</span>
                      <span className="font-mono text-[#111317]">
                        {health.storage.privateUploads.fileCount} files · {health.storage.privateUploads.sizeLabel}
                      </span>
                    </li>
                    <li className="flex justify-between">
                      <span className="text-[#4B5262]">Public images</span>
                      <span className="font-mono text-[#111317]">
                        {health.storage.publicUploads.fileCount} files · {health.storage.publicUploads.sizeLabel}
                      </span>
                    </li>
                    <li className="flex justify-between pt-2 border-t border-[#E4E6EB]">
                      <span className="text-[#4B5262]">2xx / 4xx / 5xx</span>
                      <span className="font-mono text-[#111317]">
                        {health.traffic.responses2xx} / {health.traffic.responses4xx} / {health.traffic.responses5xx}
                      </span>
                    </li>
                    <li className="flex justify-between">
                      <span className="text-[#4B5262]">Rate-limited (429)</span>
                      <span className="font-mono text-[#111317]">{health.traffic.rateLimited}</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="text-[#4B5262]">Online WebSocket users</span>
                      <span className="font-mono text-[#111317]">{health.onlineUsersCount}</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#111317]">
                    <Database className="w-4 h-4 text-[#5B21F6]" />
                    6-Collection Schema
                  </div>
                  <ul className="space-y-2 text-xs">
                    {Object.entries(health.collections).map(([name, count]) => (
                      <li key={name} className="flex justify-between">
                        <span className="font-mono text-[#4B5262]">{name}</span>
                        <span className="font-mono font-medium text-[#111317]">{count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
                <div className="px-4 py-3 border-b border-[#E4E6EB] flex items-center justify-between">
                  <h3 className="text-sm font-medium text-[#111317]">Server Backup Snapshots</h3>
                  <span className="text-xs text-[#666E80]">Retains last 5 atomic snapshots in protected storage</span>
                </div>
                {health.backups.length === 0 ? (
                  <p className="p-4 text-xs text-[#666E80]">
                    No local snapshots created yet. Click Create Backup to save an atomic 6-collection snapshot.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAFAFB] text-[#666E80] border-b border-[#E4E6EB]">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">File</th>
                        <th className="py-2.5 px-4 font-medium">Size</th>
                        <th className="py-2.5 px-4 font-medium">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E6EB]">
                      {health.backups.map((b) => (
                        <tr key={b.fileName}>
                          <td className="py-2.5 px-4 font-mono text-[#111317]">{b.fileName}</td>
                          <td className="py-2.5 px-4 font-mono text-[#4B5262]">{(b.bytes / 1024).toFixed(1)} KB</td>
                          <td className="py-2.5 px-4 font-mono text-[#666E80]">{formatDateTime(b.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          ) : null}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search admin, action, target, or summary..."
              className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white min-w-[260px]"
            />
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
            >
              <option value="all">All target types</option>
              <option value="user">Users</option>
              <option value="seller_application">Seller Applications</option>
              <option value="verification">Verifications</option>
              <option value="product">Products</option>
              <option value="review">Reviews</option>
              <option value="category">Categories</option>
              <option value="coupon">Coupons</option>
              <option value="referral">Referrals</option>
              <option value="refund">Refunds</option>
              <option value="system">System &amp; Backups</option>
            </select>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB] disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={exportLogs}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB]"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>
          <p className="text-xs text-[#666E80]">
            Showing {logs.length} of {total} recorded admin action(s). Up to 300 newest audit entries are retained inside the platform configuration document.
          </p>

          {error && <InlineError message={error} onRetry={() => void load()} />}

          {loading ? (
            <LoadingPage />
          ) : logs.length === 0 ? (
            <EmptyState
              title="No activity logs found"
              description="Privileged Admin changes (role updates, blocks, approvals, categories, coupons, backups, and review moderation) are recorded here."
            />
          ) : (
            <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Timestamp</th>
                    <th className="py-3 px-4 font-medium">Admin</th>
                    <th className="py-3 px-4 font-medium">Action</th>
                    <th className="py-3 px-4 font-medium">Target</th>
                    <th className="py-3 px-4 font-medium">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6EB]">
                  {logs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="py-3 px-4 text-xs text-[#666E80] whitespace-nowrap font-mono">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="text-xs font-medium text-[#111317]">{entry.adminName}</p>
                        <p className="text-[11px] font-mono text-[#666E80]">{entry.adminEmail}</p>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#1D4ED8] whitespace-nowrap">
                        {formatActionLabel(entry.action)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="text-xs text-[#111317]">{TARGET_TYPE_LABELS[entry.targetType] || entry.targetType}</p>
                        <p className="text-[11px] font-mono text-[#666E80]">{entry.targetId}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4B5262] max-w-md">
                        <p>{entry.summary}</p>
                        {entry.metadata?.reason && (
                          <p className="text-[11px] text-[#991B1B] mt-0.5">Reason: {String(entry.metadata.reason)}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ==================== REFERRALS TRACKING ====================
export function AdminReferralsPage() {
  const [referrals, setReferrals] = useState<ReferralSummaryItem[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, rewarded: 0, blocked: 0, totalPointsIssued: 0 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submittingId, setSubmittingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = statusFilter === 'all' ? '' : `?status=${encodeURIComponent(statusFilter)}`;
      const res = await apiRequest<{
        stats: typeof stats;
        referrals: ReferralSummaryItem[];
      }>(`/api/admin/referrals${qs}`);
      setStats(res.stats);
      setReferrals(res.referrals);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load referrals.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const markStatus = async (r: ReferralSummaryItem, status: 'revoked' | 'blocked_duplicate') => {
    setSubmittingId(r.id);
    try {
      await apiRequest(`/api/admin/referrals/${r.id}`, {
        method: 'PATCH',
        body: { status, note: `Marked ${status.replace('_', ' ')} from admin console.` },
      });
      toast.success(`Referral ${r.code} updated.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update referral.');
    } finally {
      setSubmittingId('');
    }
  };

  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          { label: 'Total Referrals', value: String(stats.total) },
          { label: 'Pending First Order', value: String(stats.pending) },
          { label: 'Rewarded', value: String(stats.rewarded) },
          { label: 'Blocked / Revoked', value: String(stats.blocked) },
          { label: 'Points Issued', value: stats.totalPointsIssued.toLocaleString() },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="rewarded">Rewarded</option>
          <option value="blocked_duplicate">Blocked Duplicate</option>
          <option value="revoked">Revoked</option>
        </select>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && <InlineError message={error} onRetry={() => void load()} />}

      {loading ? (
        <LoadingPage />
      ) : referrals.length === 0 ? (
        <EmptyState
          title="No referral records"
          description="Referral invitations and anti-abuse tracking entries will appear here."
        />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Referrer</th>
                <th className="py-3 px-4 font-medium">Referred Buyer</th>
                <th className="py-3 px-4 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Points</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {referrals.map((r) => (
                <tr key={r.id} className="hover:bg-[#FAFAFB]">
                  <td className="py-3 px-4">
                    <p className="text-xs font-medium text-[#111317]">{r.referrerName || '—'}</p>
                    <p className="text-[11px] text-[#666E80]">{r.referrerEmail || ''}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-xs font-medium text-[#111317]">{r.refereeName}</p>
                    <p className="text-[11px] text-[#666E80]">{r.refereeEmail || ''}</p>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-semibold">{r.code}</td>
                  <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(r.createdAt)}</td>
                  <td className="py-3 px-4">
                    <StatusText
                      status={r.status === 'rewarded' ? 'approved' : r.status === 'pending' ? 'pending' : 'rejected'}
                      label={r.status.replace('_', ' ')}
                    />
                    {r.note && <p className="text-[11px] text-[#666E80] mt-0.5 max-w-[200px] truncate">{r.note}</p>}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                    {r.referrerPoints + r.refereePoints}
                  </td>
                  <td className="py-3 px-4 text-right text-xs whitespace-nowrap">
                    {r.status === 'pending' ? (
                      <button
                        type="button"
                        disabled={submittingId === r.id}
                        onClick={() => void markStatus(r, 'blocked_duplicate')}
                        className="text-[#B91C1C] hover:underline disabled:opacity-50"
                      >
                        Block
                      </button>
                    ) : (
                      <span className="text-[#666E80]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

