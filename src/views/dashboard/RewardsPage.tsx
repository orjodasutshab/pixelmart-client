import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Gift, Link2, Sparkles, Users } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingPage } from '../../components/StateViews';
import { StatusText } from '../../components/StatusText';
import { useApp } from '../../context/AppContext';
import { apiRequest, formatCurrency, formatDate } from '../../lib/api';
import type { RewardsDashboardPayload } from '../../types';

const TX_LABELS: Record<string, string> = {
  referral_referrer: 'Referral invite bonus',
  referral_referee: 'Welcome referral bonus',
  purchase_earn: 'Order purchase reward',
  order_redeem: 'Redeemed at checkout',
  order_refund_clawback: 'Refund adjustment',
  order_refund_restore: 'Points restored (refund)',
};

export function RewardsPage() {
  const { refreshAuth } = useApp();
  const [data, setData] = useState<RewardsDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);
  const [applyInput, setApplyInput] = useState('');
  const [applying, setApplying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<RewardsDashboardPayload>('/api/rewards/me');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load rewards and referrals.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const copyText = async (text: string, key: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(key === 'code' ? 'Referral code copied.' : 'Invite link copied.');
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error('Unable to copy automatically. Please copy manually.');
    }
  };

  const handleApplyReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = applyInput.trim().toUpperCase();
    if (!code) return;
    setApplying(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/rewards/apply-referral', {
        method: 'POST',
        body: { code },
      });
      toast.success(res.message);
      setApplyInput('');
      await Promise.all([load(), refreshAuth()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to apply referral code.');
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <LoadingPage label="Loading rewards..." />;
  if (error || !data) {
    return (
      <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-sm text-[#991B1B] flex items-center justify-between gap-3">
        <span>{error || 'Unable to load rewards.'}</span>
        <button
          type="button"
          onClick={() => void load()}
          className="px-3 py-1.5 text-xs font-medium bg-white border border-[#FECACA] rounded-md hover:bg-[#FEE2E2]"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E6EB] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#666E80]">
            <span>Reward Points</span>
            <Gift className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-[#111317] tabular-nums">
            {data.rewardPoints.toLocaleString()}
          </p>
          <p className="text-xs text-[#15803D] mt-1 font-mono">
            Worth {formatCurrency(data.rewardValueUsd)}
          </p>
        </div>

        <div className="bg-white border border-[#E4E6EB] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#666E80]">
            <span>Spendable Now</span>
            <Sparkles className="w-4 h-4 text-[#5B21F6]" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-[#111317] tabular-nums">
            {data.availablePoints.toLocaleString()}
          </p>
          <p className="text-xs text-[#666E80] mt-1">
            {data.reservedPoints > 0
              ? `${data.reservedPoints.toLocaleString()} reserved in open checkout`
              : `${data.constants.pointsPerDollar} pts = $1.00 off`}
          </p>
        </div>

        <div className="bg-white border border-[#E4E6EB] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#666E80]">
            <span>Successful Referrals</span>
            <Users className="w-4 h-4 text-[#15803D]" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-[#111317] tabular-nums">
            {data.stats.rewardedReferrals}
          </p>
          <p className="text-xs text-[#666E80] mt-1">
            {data.stats.pendingReferrals} pending first purchase
          </p>
        </div>

        <div className="bg-white border border-[#E4E6EB] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#666E80]">
            <span>Referral Bonus Earned</span>
            <Link2 className="w-4 h-4 text-[#111317]" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-[#111317] tabular-nums">
            {data.stats.totalReferralPointsEarned.toLocaleString()} pts
          </p>
          <p className="text-xs text-[#666E80] mt-1">
            +{data.constants.referrerBonus} pts per verified invite
          </p>
        </div>
      </div>

      {/* Share Invite Code Card */}
      <div className="bg-white border border-[#E4E6EB] rounded-lg p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#111317]">
            Invite friends, earn reward points
          </h2>
          <p className="text-sm text-[#4B5262] leading-relaxed">
            Share your personal referral link. When a new buyer signs up and completes their first verified paid order, you earn{' '}
            <strong className="text-[#111317]">{data.constants.referrerBonus} pts ({formatCurrency(data.constants.referrerBonus / data.constants.pointsPerDollar)})</strong>{' '}
            and they receive{' '}
            <strong className="text-[#111317]">{data.constants.refereeBonus} pts ({formatCurrency(data.constants.refereeBonus / data.constants.pointsPerDollar)})</strong>.
            You also earn <strong className="text-[#111317]">{data.constants.earnPerDollar} pts per $1</strong> on every paid order.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-medium text-[#666E80] mb-1">Your Code</label>
              <div className="flex items-center border border-[#CFD4DC] rounded-md overflow-hidden bg-[#FAFAFB]">
                <span className="px-3 py-2 text-sm font-mono font-semibold text-[#111317] flex-1 truncate">
                  {data.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(data.referralCode, 'code')}
                  className="px-2.5 py-2 border-l border-[#CFD4DC] text-[#4B5262] hover:bg-[#EEF0FF] hover:text-[#1D4ED8]"
                  aria-label="Copy referral code"
                >
                  {copiedKey === 'code' ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="sm:col-span-8">
              <label className="block text-[11px] font-medium text-[#666E80] mb-1">Invite Link</label>
              <div className="flex items-center border border-[#CFD4DC] rounded-md overflow-hidden bg-[#FAFAFB]">
                <span className="px-3 py-2 text-xs font-mono text-[#4B5262] flex-1 truncate">
                  {data.referralLink}
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(data.referralLink, 'link')}
                  className="px-3 py-2 border-l border-[#CFD4DC] text-xs font-medium text-[#111317] hover:bg-[#EEF0FF] hover:text-[#1D4ED8] whitespace-nowrap inline-flex items-center gap-1"
                >
                  {copiedKey === 'link' ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'link' ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#FAFAFB] border border-[#E4E6EB] rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#111317]">Have a referral code?</h3>
          {data.referredByCode ? (
            <p className="text-xs text-[#15803D] leading-relaxed">
              Code <span className="font-mono font-semibold">{data.referredByCode}</span> is linked to your account.
              Bonus points unlock automatically on your first verified paid order.
            </p>
          ) : data.canApplyReferral ? (
            <form onSubmit={handleApplyReferral} className="space-y-2.5">
              <p className="text-xs text-[#4B5262]">
                Apply a friend&apos;s code before your first completed order to unlock a {data.constants.refereeBonus}-point welcome bonus.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={applyInput}
                  onChange={(e) => setApplyInput(e.target.value.toUpperCase())}
                  placeholder="PM-ABC123"
                  className="flex-1 min-w-0 border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono uppercase bg-white focus:border-[#1D4ED8] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={applying || !applyInput.trim()}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {applying ? 'Applying...' : 'Apply'}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-xs text-[#666E80] leading-relaxed">
              Referral codes can only be applied by new buyer accounts before completing their first paid order.
            </p>
          )}
        </div>
      </div>

      {/* Referral Tracking Table */}
      <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB]">
          <h2 className="font-display text-base font-semibold text-[#111317]">Referral Tracking</h2>
        </div>
        {data.referrals.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No referrals yet"
              description="Share your invite link above. Signups and verified reward payouts will be tracked here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-3 px-4 font-medium">Invited User</th>
                  <th className="py-3 px-4 font-medium">Code</th>
                  <th className="py-3 px-4 font-medium">Joined</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Points Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {data.referrals.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4 font-medium text-[#111317]">{r.refereeName}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#4B5262]">{r.code}</td>
                    <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(r.createdAt)}</td>
                    <td className="py-3 px-4">
                      <StatusText
                        status={
                          r.status === 'rewarded'
                            ? 'approved'
                            : r.status === 'pending'
                              ? 'pending'
                              : 'rejected'
                        }
                        label={
                          r.status === 'rewarded'
                            ? 'Rewarded'
                            : r.status === 'pending'
                              ? 'Awaiting purchase'
                              : r.status === 'blocked_duplicate'
                                ? 'Blocked'
                                : 'Revoked'
                        }
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-semibold text-[#15803D]">
                      {r.status === 'rewarded' ? `+${r.referrerPoints}` : '0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Points Ledger */}
      <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB]">
          <h2 className="font-display text-base font-semibold text-[#111317]">Points History</h2>
        </div>
        {data.rewardHistory.length === 0 ? (
          <div className="p-6 text-sm text-[#666E80]">
            Complete a purchase or invite a friend to start earning PixelMart reward points.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-3 px-4 font-medium">Activity</th>
                  <th className="py-3 px-4 font-medium">Details</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {data.rewardHistory.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4 text-xs font-medium text-[#111317]">
                      {TX_LABELS[tx.type] || tx.type}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4B5262]">{tx.description}</td>
                    <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(tx.createdAt)}</td>
                    <td
                      className={`py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums ${
                        tx.points >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {tx.points >= 0 ? `+${tx.points}` : tx.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
