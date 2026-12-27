import React, { useMemo, useRef, useState } from 'react';
import { Gift, Lock, Minus, Plus, ShieldCheck, Tag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ProductArtwork } from '../components/ProductArtwork';
import { EmptyState } from '../components/StateViews';
import { useApp } from '../context/AppContext';
import { apiRequest, formatCurrency, getEffectivePrice } from '../lib/api';
import type { Order } from '../types';

export function CheckoutPage() {
  const { user, authConfig, cart, cartSubtotal, updateCartQty, removeFromCart, clearCart, refreshAuth } = useApp();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [pointsInput, setPointsInput] = useState('');
  const [appliedPoints, setAppliedPoints] = useState<{ pointsRedeemed: number; pointsDiscountAmount: number } | null>(null);
  const [pointsLoading, setPointsLoading] = useState(false);
  const [initiating, setInitiating] = useState(false);

  // Server-signed sandbox checkout modal state (used only when STRIPE_SECRET_KEY is not configured)
  const [sandboxSession, setSandboxSession] = useState<{
    token: string;
    order: Order;
  } | null>(null);
  const [confirmingSandbox, setConfirmingSandbox] = useState(false);

  const userRewardPoints = Math.max(0, Math.floor(user?.rewardPoints || 0));
  const discountAmount = appliedCoupon ? Math.min(cartSubtotal, appliedCoupon.discountAmount) : 0;
  const postCouponSubtotal = Math.max(0, Math.round((cartSubtotal - discountAmount) * 100) / 100);
  const pointsDiscount = appliedPoints ? Math.min(postCouponSubtotal, appliedPoints.pointsDiscountAmount) : 0;
  const finalAmount = Math.max(0, Math.round((postCouponSubtotal - pointsDiscount) * 100) / 100);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    try {
      const res = await apiRequest<{ code: string; discountAmount: number }>('/api/coupons/validate', {
        method: 'POST',
        body: {
          code,
          items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        },
      });
      setAppliedCoupon(res);
      setAppliedPoints(null);
      toast.success(`Coupon ${res.code} applied (-${formatCurrency(res.discountAmount)}).`);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err instanceof Error ? err.message : 'Invalid coupon code.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleApplyPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    const pts = Math.floor(Number(pointsInput) || 0);
    if (pts <= 0) return;
    setPointsLoading(true);
    try {
      const res = await apiRequest<{ pointsRedeemed: number; pointsDiscountAmount: number }>(
        '/api/rewards/validate-points',
        {
          method: 'POST',
          body: { points: pts, postCouponSubtotal },
        }
      );
      setAppliedPoints(res);
      toast.success(
        `Applied ${res.pointsRedeemed.toLocaleString()} reward points (-${formatCurrency(res.pointsDiscountAmount)}).`
      );
    } catch (err) {
      setAppliedPoints(null);
      toast.error(err instanceof Error ? err.message : 'Unable to redeem reward points.');
    } finally {
      setPointsLoading(false);
    }
  };

  const cartSignature = useMemo(
    () =>
      JSON.stringify({
        items: cart.map((i) => [i.productId, i.quantity]).sort(),
        coupon: appliedCoupon?.code || '',
        points: appliedPoints?.pointsRedeemed || 0,
      }),
    [cart, appliedCoupon, appliedPoints]
  );
  const idempotencyRef = useRef<{ sig: string; key: string }>({ sig: '', key: '' });

  const getCheckoutIdempotencyKey = () => {
    if (idempotencyRef.current.sig !== cartSignature || !idempotencyRef.current.key) {
      const randomPart =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      idempotencyRef.current = { sig: cartSignature, key: `chk_${randomPart}` };
    }
    return idempotencyRef.current.key;
  };

  const handleInitiatePayment = async () => {
    if (user?.role === 'admin') {
      toast.error('Switch to a Buyer account to complete a purchase.');
      return;
    }
    setInitiating(true);
    try {
      const idempotencyKey = getCheckoutIdempotencyKey();
      const res = await apiRequest<{
        gateway: 'stripe' | 'sandbox';
        checkoutUrl?: string;
        sandboxToken?: string;
        alreadyPaid?: boolean;
        order: Order;
      }>('/api/checkout/initiate', {
        method: 'POST',
        body: {
          items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          couponCode: appliedCoupon?.code || '',
          redeemPoints: appliedPoints?.pointsRedeemed || 0,
          idempotencyKey,
        },
      });

      if (res.alreadyPaid) {
        clearCart();
        void refreshAuth();
        idempotencyRef.current = { sig: '', key: '' };
        navigate(`/payment/success?order_id=${encodeURIComponent(res.order.id)}`, {
          state: { order: res.order },
        });
        return;
      }

      if (res.gateway === 'stripe' && res.checkoutUrl) {
        window.location.assign(res.checkoutUrl);
        return;
      }

      if (res.gateway === 'sandbox' && res.sandboxToken) {
        setSandboxSession({ token: res.sandboxToken, order: res.order });
        return;
      }

      toast.error('Payment session could not be created.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setInitiating(false);
    }
  };

  const handleSandboxOutcome = async (outcome: 'approve' | 'fail' | 'cancel') => {
    if (!sandboxSession) return;
    setConfirmingSandbox(true);
    try {
      const res = await apiRequest<{ outcome: string; order: Order }>('/api/checkout/sandbox-confirm', {
        method: 'POST',
        body: { sandboxToken: sandboxSession.token, outcome },
      });
      setSandboxSession(null);
      if (outcome === 'approve') {
        clearCart();
        void refreshAuth();
        navigate(`/payment/success?order_id=${encodeURIComponent(res.order.id)}`, {
          state: { order: res.order },
        });
      } else if (outcome === 'fail') {
        navigate(`/payment/failed?order_id=${encodeURIComponent(res.order.id)}`);
      } else {
        navigate(`/payment/cancelled?order_id=${encodeURIComponent(res.order.id)}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment confirmation failed.');
    } finally {
      setConfirmingSandbox(false);
    }
  };

  if (cart.length === 0 && !sandboxSession) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-4 pb-16">
        <EmptyState
          title="Your checkout bag is empty"
          description="Add one or more approved digital assets before proceeding to payment."
          actionLabel="Explore Products"
          actionTo="/explore"
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-10 lg:pt-3 lg:pb-14">
      <div className="pb-6 border-b border-[#E4E6EB]">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111317]">
          Checkout
        </h1>
        <p className="text-sm text-[#4B5262] mt-1">
          Review your order items and discount summary before completing server-verified payment.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
          {cart.map(({ product, quantity }) => {
            const unit = getEffectivePrice(product.price, product.discountPrice);
            return (
              <div key={product.id} className="p-5 flex flex-col sm:flex-row gap-4 sm:items-center">
                <Link
                  to={`/products/${product.id}`}
                  className="w-28 shrink-0 rounded-md overflow-hidden border border-[#E4E6EB]"
                >
                  <ProductArtwork
                    src={product.thumbnail}
                    alt={product.name}
                    category={product.categoryName}
                    fileType={product.fileType}
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[#666E80]">
                    {product.categoryName} · {product.fileType} · {product.fileSize}
                  </p>
                  <Link
                    to={`/products/${product.id}`}
                    className="font-display text-base font-semibold text-[#111317] hover:text-[#1D4ED8] line-clamp-1 mt-0.5"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-[#4B5262] mt-0.5">
                    By {product.sellerStoreName || product.sellerName}
                  </p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center border border-[#CFD4DC] rounded-md">
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setAppliedPoints(null);
                        updateCartQty(product.id, quantity - 1);
                      }}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 flex items-center justify-center hover:bg-[#F2F3F5]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-mono tabular-nums">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setAppliedPoints(null);
                        updateCartQty(product.id, quantity + 1);
                      }}
                      aria-label="Increase quantity"
                      className="w-8 h-8 flex items-center justify-center hover:bg-[#F2F3F5]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-right min-w-[76px]">
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#111317]">
                      {formatCurrency(unit * quantity)}
                    </p>
                    <p className="font-mono text-[11px] text-[#666E80] tabular-nums">
                      {formatCurrency(unit)} each
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setAppliedPoints(null);
                      removeFromCart(product.id);
                    }}
                    aria-label={`Remove ${product.name}`}
                    className="p-1.5 text-[#666E80] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold text-[#111317]">Order Summary</h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label htmlFor="coupon-code" className="block text-xs font-medium text-[#666E80]">
              Coupon Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#666E80] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="coupon-code"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="WELCOME10"
                  className="w-full border border-[#CFD4DC] rounded-md pl-8 pr-3 py-2 text-sm font-mono uppercase focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={couponLoading || !couponInput.trim()}
                className="px-3.5 py-2 text-xs font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5] disabled:opacity-50 whitespace-nowrap"
              >
                {couponLoading ? 'Checking...' : 'Apply'}
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#15803D]">
                <span>Code {appliedCoupon.code} applied</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                    setAppliedPoints(null);
                  }}
                  className="underline"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          {userRewardPoints >= 100 && (
            <form onSubmit={handleApplyPoints} className="pt-3 border-t border-[#E4E6EB] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="reward-points" className="font-medium text-[#666E80] inline-flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5 text-[#5B21F6]" />
                  Reward Points
                </label>
                <span className="font-mono text-[#111317]">
                  {userRewardPoints.toLocaleString()} pts (${(userRewardPoints / 100).toFixed(2)})
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  id="reward-points"
                  type="number"
                  min={100}
                  step={10}
                  max={userRewardPoints}
                  value={pointsInput}
                  onChange={(e) => setPointsInput(e.target.value)}
                  placeholder="100"
                  className="flex-1 border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono focus:border-[#1D4ED8] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={pointsLoading || !pointsInput}
                  className="px-3.5 py-2 text-xs font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5] disabled:opacity-50 whitespace-nowrap"
                >
                  {pointsLoading ? 'Checking...' : 'Redeem'}
                </button>
              </div>
              {appliedPoints && (
                <div className="flex items-center justify-between text-xs text-[#15803D]">
                  <span>{appliedPoints.pointsRedeemed.toLocaleString()} pts redeemed</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedPoints(null);
                      setPointsInput('');
                    }}
                    className="underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>
          )}

          <dl className="pt-4 border-t border-[#E4E6EB] space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#4B5262]">Subtotal</dt>
              <dd className="font-mono tabular-nums text-[#111317]">{formatCurrency(cartSubtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#4B5262]">Coupon Discount</dt>
              <dd className="font-mono tabular-nums text-[#15803D]">
                {discountAmount > 0 ? `-${formatCurrency(discountAmount)}` : '$0'}
              </dd>
            </div>
            {pointsDiscount > 0 && (
              <div className="flex justify-between">
                <dt className="text-[#4B5262]">Reward Points</dt>
                <dd className="font-mono tabular-nums text-[#15803D]">
                  -{formatCurrency(pointsDiscount)}
                </dd>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-[#E4E6EB] text-base font-semibold">
              <dt className="text-[#111317]">Final Amount</dt>
              <dd className="font-mono tabular-nums text-[#111317]">{formatCurrency(finalAmount)}</dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={initiating}
            onClick={handleInitiatePayment}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
          >
            <Lock className="w-4 h-4" />
            {initiating
              ? 'Creating session...'
              : authConfig.stripeConfigured
              ? `Pay ${formatCurrency(finalAmount)} with Stripe`
              : `Continue to Test Payment (${formatCurrency(finalAmount)})`}
          </button>

          <div className="pt-3 border-t border-[#E4E6EB] space-y-2 text-xs text-[#666E80]">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              <span>
                Totals are recomputed server-side from approved catalog records. Private downloads unlock only after gateway verification.
              </span>
            </div>
            {!authConfig.stripeConfigured && (
              <p className="text-[#4B5262]">
                Gateway mode: PixelMart server-signed sandbox (add <span className="font-mono">STRIPE_SECRET_KEY</span> in secrets to enable live Stripe Checkout).
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Sandbox Gateway Verification Modal */}
      {sandboxSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Sandbox payment gateway">
          <div className="fixed inset-0 bg-[#111317]/50" />
          <div className="relative z-10 w-full max-w-md bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-5">
            <div>
              <p className="font-mono text-xs text-[#1D4ED8]">Stripe Sandbox Gateway</p>
              <h2 className="font-display text-xl font-semibold text-[#111317] mt-1">
                Confirm Test Settlement
              </h2>
              <p className="text-sm text-[#4B5262] mt-1.5 leading-relaxed">
                This session is signed by the Express backend because no live Stripe key is configured. Choose an outcome to test the full verification flow.
              </p>
            </div>

            <dl className="bg-[#FAFAFB] border border-[#E4E6EB] rounded-md p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#666E80]">Order Number</dt>
                <dd className="font-mono text-[#111317]">{sandboxSession.order.orderNumber}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666E80]">Transaction ID</dt>
                <dd className="font-mono text-[#111317]">{sandboxSession.order.transactionId}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#666E80]">Buyer</dt>
                <dd className="text-[#111317] truncate max-w-[200px]">{sandboxSession.order.buyerEmail}</dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E6EB] text-sm font-semibold">
                <dt className="text-[#111317]">Amount Due</dt>
                <dd className="font-mono tabular-nums text-[#111317]">
                  {formatCurrency(sandboxSession.order.totalAmount)}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <button
                type="button"
                disabled={confirmingSandbox}
                onClick={() => void handleSandboxOutcome('approve')}
                className="w-full py-2.5 text-sm font-medium text-white bg-[#15803D] rounded-md hover:bg-[#166534] disabled:opacity-60"
              >
                {confirmingSandbox ? 'Verifying...' : 'Authorize Test Payment'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={confirmingSandbox}
                  onClick={() => void handleSandboxOutcome('fail')}
                  className="py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] disabled:opacity-60"
                >
                  Simulate Failed
                </button>
                <button
                  type="button"
                  disabled={confirmingSandbox}
                  onClick={() => void handleSandboxOutcome('cancel')}
                  className="py-2 text-xs font-medium text-[#4B5262] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5] disabled:opacity-60"
                >
                  Cancel Checkout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
