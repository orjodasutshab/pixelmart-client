import { useEffect, useState } from 'react';
import { CheckCircle2, Download, FileText, XCircle } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { InvoiceModal } from '../components/InvoiceModal';
import { LoadingPage } from '../components/StateViews';
import { useApp } from '../context/AppContext';
import { apiRequest, downloadOrderItem, formatCurrency, formatDate } from '../lib/api';
import type { Order } from '../types';

export function PaymentSuccessPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const { clearCart, user } = useApp();
  const sessionId = params.get('session_id');
  const orderId = params.get('order_id');
  const initialOrder = (location.state as { order?: Order } | null)?.order || null;

  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);
  const [error, setError] = useState('');
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      try {
        if (sessionId) {
          const res = await apiRequest<{ order: Order }>('/api/checkout/verify', {
            method: 'POST',
            body: { sessionId, orderId: orderId || undefined },
          });
          if (active) {
            setOrder(res.order);
            clearCart();
          }
        } else if (orderId && !initialOrder) {
          const res = await apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}`);
          if (active) {
            if (res.order.paymentStatus !== 'paid') {
              setError('This order has not been verified as paid yet.');
            } else {
              setOrder(res.order);
              clearCart();
            }
          }
        } else if (initialOrder) {
          clearCart();
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to verify payment.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, [sessionId, orderId, initialOrder, clearCart]);

  if (loading) return <LoadingPage label="Verifying payment with server..." />;

  const handleDownload = async (oId: string, productId: string, name: string) => {
    try {
      await downloadOrderItem(oId, productId, name);
      toast.success(`Downloading ${name}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-14 lg:pt-6 lg:pb-20">
      <div className="bg-white border border-[#E4E6EB] rounded-lg p-8">
        {error ? (
          <div className="text-center space-y-4">
            <XCircle className="w-10 h-10 text-[#B91C1C] mx-auto" />
            <h1 className="font-display text-2xl font-semibold text-[#111317]">Verification Issue</h1>
            <p className="text-sm text-[#4B5262]">{error}</p>
            <Link
              to="/checkout"
              className="inline-flex px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
            >
              Return to Checkout
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="w-7 h-7 text-[#15803D] shrink-0 mt-0.5" />
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#111317]">
                  Payment Verified &amp; Order Confirmed
                </h1>
                <p className="text-sm text-[#4B5262] mt-1">
                  Your private downloads are unlocked immediately and saved in your account history.
                </p>
              </div>
            </div>

            {order && (
              <>
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#E4E6EB] text-xs">
                  <div>
                    <dt className="text-[#666E80]">Order ID</dt>
                    <dd className="font-mono text-[#111317] mt-1">{order.orderNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-[#666E80]">Transaction</dt>
                    <dd className="font-mono text-[#111317] mt-1 truncate">{order.transactionId}</dd>
                  </div>
                  <div>
                    <dt className="text-[#666E80]">Date</dt>
                    <dd className="font-mono text-[#111317] mt-1">{formatDate(order.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-[#666E80]">Total Paid</dt>
                    <dd className="font-mono font-semibold text-[#111317] mt-1 tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </dd>
                  </div>
                </dl>

                <ul className="divide-y divide-[#E4E6EB]">
                  {order.items.map((item) => (
                    <li key={item.productId} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111317] truncate">{item.productName}</p>
                        <p className="text-xs text-[#666E80] font-mono">
                          {item.fileType} · {item.fileSize} · Qty {item.quantity}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDownload(order.id, item.productId, item.productName)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              {order && (
                <button
                  type="button"
                  onClick={() => setInvoiceOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
                >
                  <FileText className="w-4 h-4" />
                  View Invoice
                </button>
              )}
              {user?.role === 'buyer' && (
                <Link
                  to="/dashboard/buyer/purchases"
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
                >
                  Go to My Purchases
                </Link>
              )}
              <Link
                to="/explore"
                className="px-5 py-2.5 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
              >
                Continue Exploring
              </Link>
            </div>
          </div>
        )}
      </div>

      <InvoiceModal
        orderId={order?.id || null}
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
      />
    </div>
  );
}

export function PaymentFailedPage() {
  const [params] = useSearchParams();
  const orderId = params.get('order_id');
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}`)
      .then((res) => setOrderNumber(res.order.orderNumber))
      .catch(() => {});
  }, [orderId]);

  return (
    <div className="max-w-lg mx-auto px-4 pt-4 pb-16">
      <div className="bg-white border border-[#E4E6EB] rounded-lg p-8 text-center space-y-4">
        <XCircle className="w-10 h-10 text-[#B91C1C] mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-[#111317]">Payment Failed</h1>
        <p className="text-sm text-[#4B5262] leading-relaxed">
          Your payment could not be authorized, so no files were unlocked. Your cart items remain saved if you would like to try again.
        </p>
        {(orderNumber || orderId) && (
          <p className="text-xs font-mono text-[#666E80] bg-[#FAFAFB] border border-[#E4E6EB] rounded-md px-3 py-2 inline-block">
            Reference: {orderNumber || orderId}
          </p>
        )}
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            to="/checkout"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
          >
            Retry Checkout
          </Link>
          <Link
            to="/explore"
            className="px-5 py-2.5 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
          >
            Explore Products
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PaymentCancelledPage() {
  const [params] = useSearchParams();
  const orderId = params.get('order_id');
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [wasAlreadyPaid, setWasAlreadyPaid] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    apiRequest<{ order?: Order }>('/api/checkout/mark-cancelled', {
      method: 'POST',
      body: { orderId },
    })
      .then((res) => {
        if (res.order) {
          setOrderNumber(res.order.orderNumber);
          if (res.order.paymentStatus === 'paid') setWasAlreadyPaid(true);
        }
      })
      .catch(() => {});
  }, [orderId]);

  return (
    <div className="max-w-lg mx-auto px-4 pt-4 pb-16">
      <div className="bg-white border border-[#E4E6EB] rounded-lg p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#111317]">
          {wasAlreadyPaid ? 'Order Already Verified Paid' : 'Payment Cancelled'}
        </h1>
        <p className="text-sm text-[#4B5262] leading-relaxed">
          {wasAlreadyPaid
            ? 'This order has already been confirmed as paid by the payment provider. Open your purchases to download your assets.'
            : 'You cancelled checkout before payment completed. No charge was recorded and your shopping bag is still intact.'}
        </p>
        {(orderNumber || orderId) && (
          <p className="text-xs font-mono text-[#666E80] bg-[#FAFAFB] border border-[#E4E6EB] rounded-md px-3 py-2 inline-block">
            Reference: {orderNumber || orderId}
          </p>
        )}
        <div className="pt-2 flex items-center justify-center gap-3">
          {wasAlreadyPaid && orderId ? (
            <Link
              to={`/payment/success?order_id=${encodeURIComponent(orderId)}`}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF]"
            >
              View Confirmed Order
            </Link>
          ) : (
            <Link
              to="/checkout"
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
            >
              Return to Checkout
            </Link>
          )}
          <Link
            to="/"
            className="px-5 py-2.5 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
