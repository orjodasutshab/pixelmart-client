import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Clock,
  Download,
  Eye,
  FileText,
  GitCompareArrows,
  Heart,
  History,
  Package,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AccountProfileView } from '../../components/AccountProfileView';
import { InvoiceModal } from '../../components/InvoiceModal';
import { ProductArtwork } from '../../components/ProductArtwork';
import { ProfileEditor } from '../../components/ProfileEditor';
import { EmptyState, LoadingPage, StarRating } from '../../components/StateViews';
import { StatusText } from '../../components/StatusText';
import { Modal } from '../../components/ui/Modal';
import { StatStrip } from '../../components/ui/StatStrip';
import { useApp } from '../../context/AppContext';
import {
  apiRequest,
  downloadCsv,
  downloadOrderItem,
  formatCurrency,
  formatDate,
  getEffectivePrice,
} from '../../lib/api';
import type {
  BuyerStats,
  DownloadHistoryItem,
  DownloadLibraryItem,
  Order,
  PaymentRecord,
  Product,
  ProductUpdateItem,
  RecentlyViewedItem,
  Review,
} from '../../types';

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="bg-white border border-[#FECACA] rounded-lg p-8 text-center space-y-3">
      <div className="mx-auto w-10 h-10 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center">
        <AlertCircle className="w-5 h-5" />
      </div>
      <div className="space-y-1">
        <p className="font-display text-sm font-semibold text-[#111317]">Unable to load data</p>
        <p className="text-xs text-[#4B5262] max-w-md mx-auto">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Retry
      </button>
    </div>
  );
}

function formatDateTime(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function BuyerOverviewPage() {
  const { user } = useApp();
  const [stats, setStats] = useState<BuyerStats | null>(null);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clearingRecent, setClearingRecent] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, recentRes] = await Promise.all([
        apiRequest<BuyerStats>('/api/buyer/stats'),
        apiRequest<{ items: RecentlyViewedItem[] }>('/api/buyer/recently-viewed'),
      ]);
      setStats(statsRes);
      setRecentlyViewed(recentRes.items || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load dashboard.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDownload = async (orderId: string, productId: string, name: string) => {
    try {
      await downloadOrderItem(orderId, productId, name);
      toast.success(`Downloading ${name}.`);
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const handleClearRecentlyViewed = async () => {
    setClearingRecent(true);
    try {
      await apiRequest('/api/buyer/recently-viewed', { method: 'DELETE' });
      setRecentlyViewed([]);
      toast.success('Recently viewed history cleared.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to clear history.');
    } finally {
      setClearingRecent(false);
    }
  };

  if (loading) return <LoadingPage label="Loading buyer overview..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  const kpis = [
    { label: 'Total Purchases', value: String(stats?.totalPurchases ?? 0) },
    { label: 'Total Spent', value: formatCurrency(stats?.totalSpent ?? 0) },
    { label: 'Downloads', value: String(stats?.totalDownloadsCount ?? stats?.downloadableProducts ?? 0) },
    { label: 'Updates Ready', value: String(stats?.updatesAvailableCount ?? 0) },
    { label: 'Saved / Wishlist', value: String(stats?.wishlistCount ?? user?.wishlist?.length ?? 0) },
    { label: 'My Reviews', value: String(stats?.totalReviews ?? 0) },
  ];

  const updatesReady = stats?.updatesAvailableCount ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#111317]">
            Welcome, {user?.name}
          </h2>
          <p className="text-sm text-[#4B5262] mt-1">
            All statistics below reflect your verified PixelMart purchases, downloads, wishlist, and reviews.
          </p>
        </div>
        <Link
          to="/become-a-seller"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
        >
          Want to sell your own assets? Become a Seller
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {updatesReady > 0 && (
        <div className="p-4 bg-[#EFF4FF] border border-[#BFDBFE] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#1E3A8A]">
          <div className="flex items-center gap-3">
            <Bell className="w-4 h-4 shrink-0" />
            <span>
              {updatesReady} purchased {updatesReady === 1 ? 'asset has' : 'assets have'} a newer version ready to download.
            </span>
          </div>
          <Link
            to="/dashboard/buyer/downloads?tab=updates"
            className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            View Product Updates →
          </Link>
        </div>
      )}

      <StatStrip items={kpis} columnsClassName="grid-cols-2 lg:grid-cols-3" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E6EB] flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#111317]">Recent Purchases</h3>
            <Link to="/dashboard/buyer/purchases" className="text-xs font-medium text-[#1D4ED8] hover:underline">
              View all
            </Link>
          </div>
          {!stats || stats.recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5262]">
              You have not placed any orders yet.{' '}
              <Link to="/explore" className="text-[#1D4ED8] hover:underline">Explore products</Link>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Order</th>
                    <th className="py-2.5 px-4 font-medium">Date</th>
                    <th className="py-2.5 px-4 font-medium">Payment</th>
                    <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6EB]">
                  {stats.recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAFAFB]">
                      <td className="py-3 px-4 font-mono text-xs">
                        <Link
                          to="/dashboard/buyer/purchases"
                          className="text-[#111317] hover:text-[#1D4ED8] hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4B5262]">{formatDate(order.createdAt)}</td>
                      <td className="py-3 px-4"><StatusText status={order.paymentStatus} /></td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium">
                        {formatCurrency(order.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E6EB] flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#111317]">Recently Accessed Downloads</h3>
            <Link to="/dashboard/buyer/downloads" className="text-xs font-medium text-[#1D4ED8] hover:underline">
              Open library
            </Link>
          </div>
          {!stats || stats.recentDownloads.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4B5262]">
              No downloads recorded yet. Paid items are always ready in your{' '}
              <Link to="/dashboard/buyer/downloads" className="text-[#1D4ED8] hover:underline">
                Download Library
              </Link>
              .
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E6EB]">
              {stats.recentDownloads.map((dl) => (
                <li key={`${dl.orderId}-${dl.productId}`} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111317] truncate">{dl.productName}</p>
                    <p className="text-xs text-[#666E80] font-mono">
                      {dl.fileType} · {dl.downloadCount}× · {formatDate(dl.lastDownloadedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownload(dl.orderId, dl.productId, dl.productName)}
                    className="p-2 text-[#1D4ED8] hover:bg-[#EFF4FF] rounded-md shrink-0"
                    aria-label={`Download ${dl.productName}`}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recently Viewed Products */}
      <section className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#666E80]" />
            <h3 className="font-display text-sm font-semibold text-[#111317]">
              Recently Viewed Products
            </h3>
            <span className="font-mono text-xs text-[#666E80]">({recentlyViewed.length})</span>
          </div>
          {recentlyViewed.length > 0 && (
            <button
              type="button"
              disabled={clearingRecent}
              onClick={() => void handleClearRecentlyViewed()}
              className="text-xs font-medium text-[#B91C1C] hover:underline disabled:opacity-50"
            >
              {clearingRecent ? 'Clearing...' : 'Clear history'}
            </button>
          )}
        </div>
        {recentlyViewed.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4B5262]">
            Products you inspect across the marketplace will appear here for quick access.{' '}
            <Link to="/explore" className="text-[#1D4ED8] hover:underline">
              Browse catalog
            </Link>
            .
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentlyViewed.slice(0, 8).map(({ product, viewedAt }) => (
              <Link
                key={product.id}
                to={`/products/${product.id}`}
                className="group border border-[#E4E6EB] rounded-lg overflow-hidden hover:border-[#1D4ED8] transition-colors flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#F2F3F5]">
                  <ProductArtwork
                    src={product.thumbnail}
                    alt={product.name}
                    category={product.categoryName}
                    fileType={product.fileType}
                  />
                </div>
                <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#111317] line-clamp-1 group-hover:text-[#1D4ED8]">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-[#666E80] truncate">{product.categoryName}</p>
                  </div>
                  <div className="pt-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#111317] tabular-nums">
                      {formatCurrency(getEffectivePrice(product.price, product.discountPrice))}
                    </span>
                    <span className="text-[11px] text-[#666E80]">{formatDate(viewedAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const ORDER_STATUS_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'paid', label: 'Paid' },
  { id: 'pending', label: 'Pending' },
  { id: 'refunded', label: 'Refunded' },
  { id: 'failed', label: 'Failed' },
  { id: 'cancelled', label: 'Cancelled' },
];

type PurchaseTab = 'orders' | 'transactions' | 'refunds';

export function BuyerPurchasesPage() {
  const [tab, setTab] = useState<PurchaseTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [transactions, setTransactions] = useState<PaymentRecord[]>([]);
  const [txLoaded, setTxLoaded] = useState(false);
  const [txLoading, setTxLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [detail, setDetail] = useState<{ order: Order; payment: PaymentRecord | null } | null>(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);
  const [refundOrder, setRefundOrder] = useState<Order | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ orders: Order[] }>('/api/orders/my');
      setOrders(res.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load purchases.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    setTxLoading(true);
    try {
      const res = await apiRequest<{ transactions: PaymentRecord[] }>('/api/buyer/transactions');
      setTransactions(res.transactions || []);
      setTxLoaded(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load transaction history.');
    } finally {
      setTxLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (tab === 'transactions' && !txLoaded && !txLoading) {
      void loadTransactions();
    }
  }, [tab, txLoaded, txLoading, loadTransactions]);

  const openDetail = async (orderId: string) => {
    try {
      const res = await apiRequest<{ order: Order; payment: PaymentRecord | null }>(
        `/api/orders/${encodeURIComponent(orderId)}`
      );
      setDetail(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load order details.');
    }
  };

  const handleDownload = async (orderId: string, productId: string, name: string) => {
    try {
      await downloadOrderItem(orderId, productId, name);
      toast.success(`Downloading ${name}.`);
      void load();
      if (detail?.order.id === orderId) void openDetail(orderId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const canRequestRefund = (order: Order) =>
    order.paymentStatus === 'paid' &&
    order.refundRequest?.status !== 'pending' &&
    order.refundRequest?.status !== 'approved';

  const submitRefundRequest = async () => {
    if (!refundOrder) return;
    const trimmed = refundReason.trim();
    if (trimmed.length < 10) {
      toast.error('Please describe your refund reason (at least 10 characters).');
      return;
    }
    setSubmittingRefund(true);
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/${encodeURIComponent(refundOrder.id)}/refund-request`,
        {
          method: 'POST',
          body: { reason: trimmed },
        }
      );
      toast.success(`Refund request submitted for ${res.order.orderNumber}.`);
      setRefundOrder(null);
      setRefundReason('');
      await load();
      if (detail?.order.id === res.order.id) {
        void openDetail(res.order.id);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit refund request.');
    } finally {
      setSubmittingRefund(false);
    }
  };

  const exportTransactions = () => {
    if (transactions.length === 0) {
      toast.error('No transactions to export.');
      return;
    }
    downloadCsv(
      'pixelmart-my-transactions.csv',
      ['Transaction ID', 'Order Number', 'Gateway', 'Amount', 'Currency', 'Status', 'Method', 'Mode', 'Refund ID', 'Validated At'],
      transactions.map((t) => [
        t.transactionId,
        t.orderNumber,
        t.gateway,
        t.amount.toFixed(2),
        t.currency,
        t.status,
        t.validationDetails.method,
        t.validationDetails.mode,
        t.stripeRefundId || '',
        t.validatedAt || '',
      ])
    );
    toast.success('Transaction history CSV exported.');
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      if (order.orderNumber.toLowerCase().includes(q)) return true;
      if ((order.transactionId || '').toLowerCase().includes(q)) return true;
      return order.items.some(
        (item) =>
          item.productName.toLowerCase().includes(q) ||
          item.sellerName.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const refundOrders = useMemo(
    () => orders.filter((o) => Boolean(o.refundRequest)),
    [orders]
  );

  const updatesCount = orders.reduce(
    (sum, o) => sum + (o.paymentStatus === 'paid' ? o.items.filter((i) => i.hasUpdate).length : 0),
    0
  );

  if (loading) return <LoadingPage label="Loading purchases..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      {updatesCount > 0 && (
        <div className="p-4 bg-[#EFF4FF] border border-[#BFDBFE] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#1E3A8A]">
          <div className="flex items-center gap-3">
            <Bell className="w-4 h-4 shrink-0" />
            <span>
              {updatesCount} purchased {updatesCount === 1 ? 'asset has' : 'assets have'} a newer version available.
            </span>
          </div>
          <Link
            to="/dashboard/buyer/downloads?tab=updates"
            className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            View updates →
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E6EB] pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#ECEEF2] rounded-md">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors ${
              tab === 'orders' ? 'bg-white text-[#111317] shadow-2xs' : 'text-[#4B5262] hover:text-[#111317]'
            }`}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('transactions')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors ${
              tab === 'transactions' ? 'bg-white text-[#111317] shadow-2xs' : 'text-[#4B5262] hover:text-[#111317]'
            }`}
          >
            Transactions
          </button>
          <button
            type="button"
            onClick={() => setTab('refunds')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors ${
              tab === 'refunds' ? 'bg-white text-[#111317] shadow-2xs' : 'text-[#4B5262] hover:text-[#111317]'
            }`}
          >
            Refunds ({refundOrders.length})
          </button>
        </div>
        {tab === 'transactions' && transactions.length > 0 && (
          <button
            type="button"
            onClick={exportTransactions}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#FAFAFB]"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        )}
      </div>

      {tab === 'orders' && (
        <>
          {orders.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#666E80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search order ID, product, or seller..."
                  aria-label="Search purchase history"
                  className="w-full bg-white border border-[#CFD4DC] rounded-md pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {ORDER_STATUS_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      statusFilter === f.id
                        ? 'bg-[#111317] text-white border-[#111317]'
                        : 'bg-white text-[#4B5262] border-[#E4E6EB] hover:bg-[#F2F3F5]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {orders.length === 0 ? (
            <EmptyState
              title="No purchases yet"
              description="Once you complete checkout, your orders, transaction receipts, and secure download links will appear here."
              actionLabel="Explore Products"
              actionTo="/explore"
            />
          ) : filteredOrders.length === 0 ? (
            <EmptyState
              title="No matching orders"
              description="Try clearing your search term or switching payment status filters."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearch('');
                setStatusFilter('all');
              }}
            />
          ) : (
            <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Order ID</th>
                    <th className="py-3 px-4 font-medium">Purchase Date</th>
                    <th className="py-3 px-4 font-medium">Purchased Products</th>
                    <th className="py-3 px-4 font-medium">Payment</th>
                    <th className="py-3 px-4 font-medium">Order Status</th>
                    <th className="py-3 px-4 font-medium text-right">Total</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E6EB]">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAFAFB] align-top">
                      <td className="py-3.5 px-4 font-mono text-xs text-[#111317] whitespace-nowrap">
                        <p>{order.orderNumber}</p>
                        {order.refundRequest?.status === 'pending' && (
                          <div className="mt-1">
                            <StatusText status="refund_requested" />
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4B5262] whitespace-nowrap">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 space-y-2">
                        {order.items.map((item) => (
                          <div key={item.productId} className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <Link
                                to={`/products/${item.productId}`}
                                className="text-xs font-medium text-[#111317] hover:text-[#1D4ED8] hover:underline"
                              >
                                {item.productName}
                              </Link>
                              <span className="ml-2 font-mono text-[11px] text-[#666E80]">
                                ×{item.quantity} · {item.fileType}
                              </span>
                              {item.hasUpdate && order.paymentStatus === 'paid' && (
                                <span className="ml-2 text-[11px] font-medium text-[#1D4ED8]">
                                  Update v{item.latestVersion} available
                                </span>
                              )}
                            </div>
                            {order.paymentStatus === 'paid' && (
                              <button
                                type="button"
                                onClick={() => void handleDownload(order.id, item.productId, item.productName)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Download
                              </button>
                            )}
                          </div>
                        ))}
                      </td>
                      <td className="py-3.5 px-4"><StatusText status={order.paymentStatus} /></td>
                      <td className="py-3.5 px-4"><StatusText status={order.orderStatus} /></td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums font-medium">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2.5">
                        <button
                          type="button"
                          onClick={() => setInvoiceOrderId(order.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5262] hover:text-[#1D4ED8]"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Invoice
                        </button>
                        <button
                          type="button"
                          onClick={() => void openDetail(order.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#111317] hover:text-[#1D4ED8]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'transactions' && (
        txLoading ? (
          <LoadingPage label="Loading transaction history..." />
        ) : transactions.length === 0 ? (
          <EmptyState
            title="No payment transactions yet"
            description="Every verified, pending, failed, cancelled, or refunded payment record will appear here."
          />
        ) : (
          <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-3 px-4 font-medium">Transaction ID</th>
                  <th className="py-3 px-4 font-medium">Order ID</th>
                  <th className="py-3 px-4 font-medium">Gateway</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4 font-mono text-xs text-[#111317]">
                      <p>{tx.transactionId}</p>
                      {tx.stripeRefundId && (
                        <p className="text-[11px] text-[#1D4ED8] mt-0.5">Refund: {tx.stripeRefundId}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#4B5262]">{tx.orderNumber}</td>
                    <td className="py-3 px-4 text-xs capitalize text-[#4B5262]">
                      {tx.gateway} · {tx.validationDetails.mode}
                    </td>
                    <td className="py-3 px-4"><StatusText status={tx.status} /></td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#666E80]">
                      {formatDate(tx.refundedAt || tx.validatedAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrderId(tx.orderId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {tab === 'refunds' && (
        refundOrders.length === 0 ? (
          <EmptyState
            title="No refund requests"
            description="Open any paid order in the Orders tab if you need to submit a refund request for administrator review."
          />
        ) : (
          <div className="bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
            {refundOrders.map((order) => {
              const rr = order.refundRequest!;
              return (
                <div key={order.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#111317]">{order.orderNumber}</span>
                      <StatusText
                        status={rr.status === 'pending' ? 'refund_requested' : rr.status === 'approved' ? 'refunded' : 'rejected'}
                      />
                      <span className="text-xs text-[#666E80]">Requested {formatDate(rr.requestedAt)}</span>
                    </div>
                    <p className="text-xs text-[#4B5262]">
                      <strong className="text-[#111317]">Reason:</strong> {rr.reason}
                    </p>
                    {rr.adminNote && (
                      <p className="text-xs text-[#4B5262]">
                        <strong className="text-[#111317]">Admin note:</strong> {rr.adminNote}
                      </p>
                    )}
                    {rr.refundReference && (
                      <p className="text-[11px] font-mono text-[#1D4ED8]">
                        Refund Reference: {rr.refundReference}
                      </p>
                    )}
                  </div>
                  <div className="text-right space-y-2 shrink-0">
                    <p className="font-mono text-sm font-semibold tabular-nums text-[#111317]">
                      {formatCurrency(order.totalAmount)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setInvoiceOrderId(order.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      View Invoice
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Order Details & Receipt"
        subtitle={detail?.order.orderNumber}
        maxWidth="xl"
        footer={
          detail && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div>
                {canRequestRefund(detail.order) && (
                  <button
                    type="button"
                    onClick={() => {
                      setRefundReason('');
                      setRefundOrder(detail.order);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B45309] border border-[#FDE68A] bg-[#FFFBEB] rounded-md hover:bg-[#FEF3C7]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Request Refund
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInvoiceOrderId(detail.order.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  className="px-3 py-1.5 text-xs border border-[#CFD4DC] rounded-md"
                >
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-[#E4E6EB] text-xs">
              <div>
                <dt className="text-[#666E80]">Transaction ID</dt>
                <dd className="font-mono text-[#111317] mt-0.5 break-all">
                  {detail.payment?.transactionId || detail.order.transactionId || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#666E80]">Gateway</dt>
                <dd className="capitalize text-[#111317] mt-0.5">{detail.order.paymentGateway}</dd>
              </div>
              <div>
                <dt className="text-[#666E80]">Payment Status</dt>
                <dd className="mt-0.5"><StatusText status={detail.order.paymentStatus} /></dd>
              </div>
              <div>
                <dt className="text-[#666E80]">Date</dt>
                <dd className="font-mono text-[#111317] mt-0.5">{formatDate(detail.order.createdAt)}</dd>
              </div>
            </dl>

            {detail.order.refundRequest && (
              <div className="rounded-md border border-[#E4E6EB] bg-[#FAFAFB] p-3 text-xs space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#111317]">Refund Status:</span>
                  <StatusText
                    status={
                      detail.order.refundRequest.status === 'pending'
                        ? 'refund_requested'
                        : detail.order.refundRequest.status === 'approved'
                          ? 'refunded'
                          : 'rejected'
                    }
                  />
                </div>
                <p className="text-[#4B5262]">Reason: {detail.order.refundRequest.reason}</p>
                {detail.order.refundRequest.adminNote && (
                  <p className="text-[#4B5262]">Admin note: {detail.order.refundRequest.adminNote}</p>
                )}
              </div>
            )}

            <ul className="divide-y divide-[#E4E6EB]">
              {detail.order.items.map((item) => (
                <li key={item.productId} className="py-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/products/${item.productId}`}
                        onClick={() => setDetail(null)}
                        className="text-sm font-semibold text-[#111317] hover:text-[#1D4ED8] hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-[#4B5262] mt-0.5">
                        Sold by{' '}
                        <Link
                          to={`/creators/${item.sellerId}`}
                          onClick={() => setDetail(null)}
                          className="text-[#1D4ED8] hover:underline"
                        >
                          {item.sellerName}
                        </Link>
                      </p>
                      <p className="text-xs text-[#666E80] font-mono mt-0.5">
                        Purchased v{item.purchasedVersion}
                        {item.latestVersion && item.latestVersion !== item.purchasedVersion
                          ? ` → Latest v${item.latestVersion}`
                          : ''}{' '}
                        · {item.fileType} · {item.fileSize} · Downloads: {item.downloadCount}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-1.5">
                      <p className="font-mono text-sm tabular-nums font-semibold">
                        {formatCurrency(item.lineTotal)}
                      </p>
                      {detail.order.paymentStatus === 'paid' && (
                        <button
                          type="button"
                          onClick={() => void handleDownload(detail.order.id, item.productId, item.productName)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF]"
                        >
                          <Download className="w-3 h-3" />
                          {item.hasUpdate && item.latestVersion
                            ? `Download v${item.latestVersion}`
                            : 'Download'}
                        </button>
                      )}
                    </div>
                  </div>

                  {item.updateNotes && item.updateNotes.length > 0 && (
                    <div className="bg-[#FAFAFB] border border-[#E4E6EB] rounded-md p-3 space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#111317] uppercase tracking-wide">
                        Product Update History
                      </p>
                      <ul className="space-y-1">
                        {item.updateNotes.slice(0, 4).map((note, idx) => (
                          <li key={`${note.version}-${idx}`} className="text-xs text-[#4B5262] flex gap-2">
                            <span className="font-mono font-medium text-[#1D4ED8] shrink-0">
                              v{note.version}
                            </span>
                            <span className="flex-1">{note.note}</span>
                            <span className="text-[#666E80] shrink-0">{formatDate(note.updatedAt)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {item.downloadHistory && item.downloadHistory.length > 0 && (
                    <div className="text-[11px] text-[#666E80] flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-medium text-[#4B5262]">Recent downloads:</span>
                      {item.downloadHistory
                        .slice(-3)
                        .reverse()
                        .map((ev, idx) => (
                          <span key={`${ev.downloadedAt}-${idx}`} className="font-mono">
                            v{ev.version} · {formatDateTime(ev.downloadedAt)}
                          </span>
                        ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <dl className="pt-3 border-t border-[#E4E6EB] space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#4B5262]">Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(detail.order.subtotal)}</dd>
              </div>
              {detail.order.discountAmount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <dt>Discount{detail.order.couponCode ? ` (${detail.order.couponCode})` : ''}</dt>
                  <dd className="font-mono tabular-nums">-{formatCurrency(detail.order.discountAmount)}</dd>
                </div>
              )}
              {(detail.order.pointsDiscountAmount ?? 0) > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <dt>
                    Reward Points{detail.order.pointsRedeemed ? ` (${detail.order.pointsRedeemed} pts)` : ''}
                  </dt>
                  <dd className="font-mono tabular-nums">-{formatCurrency(detail.order.pointsDiscountAmount || 0)}</dd>
                </div>
              )}
              <div className="flex justify-between font-semibold pt-1.5 border-t border-[#E4E6EB]">
                <dt>Total</dt>
                <dd className="font-mono tabular-nums">{formatCurrency(detail.order.totalAmount)}</dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(refundOrder)}
        onClose={() => !submittingRefund && setRefundOrder(null)}
        title="Request Order Refund"
        subtitle={
          refundOrder
            ? `Order ${refundOrder.orderNumber} · ${formatCurrency(refundOrder.totalAmount)}`
            : undefined
        }
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              disabled={submittingRefund}
              onClick={() => setRefundOrder(null)}
              className="px-3.5 py-2 text-xs border border-[#CFD4DC] rounded-md"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submittingRefund}
              onClick={() => void submitRefundRequest()}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {submittingRefund ? 'Submitting...' : 'Submit Refund Request'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-[#4B5262]">
            Explain why you are requesting a refund (10–500 characters). If approved by an administrator, payment is refunded and download access for these digital assets is revoked.
          </p>
          <textarea
            rows={4}
            maxLength={500}
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Describe the issue with your order..."
            className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm"
          />
        </div>
      </Modal>

      <InvoiceModal
        orderId={invoiceOrderId}
        open={Boolean(invoiceOrderId)}
        onClose={() => setInvoiceOrderId(null)}
      />
    </div>
  );
}

type DownloadTab = 'library' | 'history' | 'updates';

export function BuyerDownloadsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const activeTab: DownloadTab =
    initialTab === 'history' || initialTab === 'updates' ? initialTab : 'library';

  const [library, setLibrary] = useState<DownloadLibraryItem[]>([]);
  const [history, setHistory] = useState<DownloadHistoryItem[]>([]);
  const [updates, setUpdates] = useState<ProductUpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState('all');
  const [updatesOnly, setUpdatesOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{
        library: DownloadLibraryItem[];
        history: DownloadHistoryItem[];
        updates: ProductUpdateItem[];
      }>('/api/buyer/downloads');
      setLibrary(res.library || []);
      setHistory(res.history || []);
      setUpdates(res.updates || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load download library.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setTab = (tab: DownloadTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'library') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const handleDownload = async (orderId: string, productId: string, name: string) => {
    try {
      await downloadOrderItem(orderId, productId, name);
      toast.success(`Downloading ${name}.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const formats = useMemo(() => {
    const set = new Set(library.map((item) => item.fileType).filter(Boolean));
    return Array.from(set).sort();
  }, [library]);

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return library.filter((item) => {
      if (formatFilter !== 'all' && item.fileType !== formatFilter) return false;
      if (updatesOnly && !item.hasUpdate) return false;
      if (!q) return true;
      return (
        item.productName.toLowerCase().includes(q) ||
        item.sellerName.toLowerCase().includes(q) ||
        item.orderNumber.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q)
      );
    });
  }, [library, search, formatFilter, updatesOnly]);

  const updatesReadyCount = library.filter((i) => i.hasUpdate).length;

  if (loading) return <LoadingPage label="Loading secure download library..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#111317]">Download Library</h2>
          <p className="text-sm text-[#4B5262] mt-1">
            Private, ownership-verified downloads served directly from protected storage.
          </p>
        </div>
        <div className="inline-flex bg-white border border-[#E4E6EB] rounded-md p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${
              activeTab === 'library' ? 'bg-[#111317] text-white' : 'text-[#4B5262] hover:text-[#111317]'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            Library ({library.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${
              activeTab === 'history' ? 'bg-[#111317] text-white' : 'text-[#4B5262] hover:text-[#111317]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            History ({history.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('updates')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${
              activeTab === 'updates' ? 'bg-[#111317] text-white' : 'text-[#4B5262] hover:text-[#111317]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            Updates ({updatesReadyCount > 0 ? `${updatesReadyCount} new` : updates.length})
          </button>
        </div>
      </div>

      {activeTab === 'library' && (
        <>
          {library.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#666E80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search library assets..."
                  aria-label="Search download library"
                  className="w-full bg-white border border-[#CFD4DC] rounded-md pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              {formats.length > 1 && (
                <select
                  value={formatFilter}
                  onChange={(e) => setFormatFilter(e.target.value)}
                  aria-label="Filter library by file format"
                  className="bg-white border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="all">All formats</option>
                  {formats.map((fmt) => (
                    <option key={fmt} value={fmt}>{fmt}</option>
                  ))}
                </select>
              )}
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4B5262] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={updatesOnly}
                  onChange={(e) => setUpdatesOnly(e.target.checked)}
                  className="rounded border-[#CFD4DC] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                Updates available only
              </label>
            </div>
          )}

          {library.length === 0 ? (
            <EmptyState
              title="Your download library is empty"
              description="Complete a purchase to unlock secure, anytime downloads for your digital products."
              actionLabel="Explore Products"
              actionTo="/explore"
            />
          ) : filteredLibrary.length === 0 ? (
            <EmptyState
              title="No matching assets"
              description="Adjust your search term, format filter, or updates toggle."
              actionLabel="Clear Filters"
              onAction={() => {
                setSearch('');
                setFormatFilter('all');
                setUpdatesOnly(false);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLibrary.map((item) => (
                <article
                  key={`${item.orderId}-${item.productId}`}
                  className="bg-white border border-[#E4E6EB] rounded-lg p-4 flex flex-col sm:flex-row gap-4"
                >
                  <Link
                    to={`/products/${item.productId}`}
                    className="w-full sm:w-32 shrink-0 rounded-md overflow-hidden border border-[#E4E6EB] self-start aspect-[16/10]"
                  >
                    <ProductArtwork
                      src={item.thumbnail}
                      alt={item.productName}
                      category={item.categoryName}
                      fileType={item.fileType}
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/products/${item.productId}`}
                          className="font-display text-sm font-semibold text-[#111317] hover:text-[#1D4ED8] truncate"
                        >
                          {item.productName}
                        </Link>
                        {item.hasUpdate && (
                          <span className="text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF4FF] px-2 py-0.5 rounded-sm">
                            v{item.latestVersion} ready
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4B5262]">
                        <Link to={`/creators/${item.sellerId}`} className="hover:underline">
                          {item.sellerName}
                        </Link>{' '}
                        · Order <span className="font-mono">{item.orderNumber}</span>
                      </p>
                      <p className="text-xs font-mono text-[#666E80]">
                        {item.fileType} · {item.fileSize} · v{item.purchasedVersion}
                        {item.hasUpdate ? ` → v${item.latestVersion}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E6EB]">
                      <span className="text-[11px] text-[#666E80]">
                        {item.downloadCount} {item.downloadCount === 1 ? 'download' : 'downloads'}
                        {item.lastDownloadedAt ? ` · Last ${formatDate(item.lastDownloadedAt)}` : ''}
                      </span>
                      <button
                        type="button"
                        disabled={!item.hasFile}
                        onClick={() => void handleDownload(item.orderId, item.productId, item.productName)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {!item.hasFile
                          ? 'File Unavailable'
                          : item.hasUpdate
                          ? `Download v${item.latestVersion}`
                          : 'Download'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'history' && (
        history.length === 0 ? (
          <EmptyState
            title="No download events yet"
            description="Every time you securely download a purchased file, it will be logged here with its version and timestamp."
            actionLabel="Go to Library"
            onAction={() => setTab('library')}
          />
        ) : (
          <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-3 px-4 font-medium">Product</th>
                  <th className="py-3 px-4 font-medium">Order</th>
                  <th className="py-3 px-4 font-medium">Version</th>
                  <th className="py-3 px-4 font-medium">Format / Size</th>
                  <th className="py-3 px-4 font-medium">Downloaded At</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {history.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4">
                      <Link
                        to={`/products/${ev.productId}`}
                        className="text-xs font-medium text-[#111317] hover:text-[#1D4ED8] hover:underline"
                      >
                        {ev.productName}
                      </Link>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#4B5262]">{ev.orderNumber}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#111317]">v{ev.version}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#666E80]">
                      {ev.fileType} · {ev.fileSize}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4B5262]">{formatDateTime(ev.downloadedAt)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDownload(ev.orderId, ev.productId, ev.productName)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Re-download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {activeTab === 'updates' && (
        updates.length === 0 ? (
          <EmptyState
            title="No product updates logged"
            description="When sellers publish release notes or newer versions of assets you own, they will appear here."
            actionLabel="Go to Library"
            onAction={() => setTab('library')}
          />
        ) : (
          <div className="bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
            {updates.map((upd, idx) => (
              <div
                key={`${upd.productId}-${upd.version}-${idx}`}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-16 shrink-0 rounded-md overflow-hidden border border-[#E4E6EB] aspect-[16/10]">
                    <ProductArtwork src={upd.thumbnail} alt={upd.productName} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/products/${upd.productId}`}
                        className="font-display text-sm font-semibold text-[#111317] hover:text-[#1D4ED8]"
                      >
                        {upd.productName}
                      </Link>
                      <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                        v{upd.version}
                      </span>
                      {upd.hasUpdate && upd.version === upd.latestVersion && (
                        <span className="text-[11px] font-medium text-[#15803D] bg-[#F0FDF4] px-2 py-0.5 rounded-sm">
                          Update ready
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#4B5262]">{upd.note}</p>
                    <p className="text-[11px] text-[#666E80] font-mono">
                      Released {formatDate(upd.updatedAt)} · Owned v{upd.purchasedVersion} · Order {upd.orderNumber}
                    </p>
                  </div>
                </div>
                {upd.hasUpdate && (
                  <button
                    type="button"
                    onClick={() => void handleDownload(upd.orderId, upd.productId, upd.productName)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download v{upd.latestVersion}
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

export function BuyerReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [eligible, setEligible] = useState<BuyerStats['eligibleReviewProducts']>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProductId, setSelectedProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [revRes, statsRes] = await Promise.all([
        apiRequest<{ reviews: Review[] }>('/api/reviews/my'),
        apiRequest<BuyerStats>('/api/buyer/stats'),
      ]);
      setReviews(revRes.reviews);
      setEligible(statsRes.eligibleReviewProducts);
      if (statsRes.eligibleReviewProducts.length > 0) {
        setSelectedProductId((prev) => prev || statsRes.eligibleReviewProducts[0].productId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) return;
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: { productId: selectedProductId, rating, comment: comment.trim() },
      });
      toast.success('Review submitted.');
      setComment('');
      setRating(5);
      setSelectedProductId('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await apiRequest(`/api/reviews/${id}`, {
        method: 'PATCH',
        body: { rating: editRating, comment: editComment.trim() },
      });
      toast.success('Review updated.');
      setEditingId(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update review.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/reviews/${id}`, { method: 'DELETE' });
      toast.success('Review deleted.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete review.');
    }
  };

  if (loading) return <LoadingPage label="Loading your reviews..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-8 max-w-4xl">
      {eligible.length > 0 && (
        <form onSubmit={handleCreate} className="bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#111317]">
            Review a Purchased Product
          </h2>
          <div>
            <label htmlFor="rev-prod" className="block text-xs font-medium text-[#111317] mb-1.5">
              Product
            </label>
            <select
              id="rev-prod"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white focus:border-[#1D4ED8] focus:outline-none"
            >
              {eligible.map((item) => (
                <option key={item.productId} value={item.productId}>
                  {item.productName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111317] mb-1.5">Rating</label>
            <StarRating value={rating} onChange={setRating} size="md" />
          </div>
          <div>
            <label htmlFor="rev-body" className="block text-xs font-medium text-[#111317] mb-1.5">
              Comment
            </label>
            <textarea
              id="rev-body"
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share honest, practical feedback for fellow buyers..."
              className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
          >
            Publish Review
          </button>
        </form>
      )}

      <div className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[#111317]">
          Submitted Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <EmptyState
            title="No reviews submitted"
            description="After purchasing an asset, you can leave one verified review here or on its product page."
          />
        ) : (
          <div className="bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
            {reviews.map((rev) => {
              const editing = editingId === rev.id;
              return (
                <div key={rev.id} className="p-5 flex gap-4">
                  <div className="w-20 shrink-0 rounded-md overflow-hidden border border-[#E4E6EB] self-start">
                    <ProductArtwork src={rev.productThumbnail} alt={rev.productName} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          to={`/products/${rev.productId}`}
                          className="font-display text-sm font-semibold text-[#111317] hover:text-[#1D4ED8]"
                        >
                          {rev.productName}
                        </Link>
                        <div className="flex items-center gap-2 mt-1">
                          {!editing && <StarRating value={rev.rating} />}
                          <span className="text-xs text-[#666E80]">{formatDate(rev.createdAt)}</span>
                          {rev.moderationStatus === 'removed' && <StatusText status="removed" />}
                        </div>
                      </div>
                      {rev.moderationStatus === 'active' && !editing && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(rev.id);
                              setEditRating(rev.rating);
                              setEditComment(rev.comment);
                            }}
                            aria-label="Edit review"
                            className="p-1.5 text-[#4B5262] hover:text-[#111317]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(rev.id)}
                            aria-label="Delete review"
                            className="p-1.5 text-[#4B5262] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    {editing ? (
                      <div className="mt-3 space-y-2.5">
                        <StarRating value={editRating} onChange={setEditRating} size="md" />
                        <textarea
                          rows={3}
                          value={editComment}
                          onChange={(e) => setEditComment(e.target.value)}
                          className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(rev.id)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-[#111317] rounded-md"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-[#4B5262] border border-[#CFD4DC] rounded-md"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2.5 text-sm text-[#4B5262] leading-relaxed">{rev.comment}</p>
                    )}
                    {rev.moderationStatus === 'removed' && rev.moderationReason && (
                      <p className="mt-2 text-xs text-[#991B1B]">
                        Moderation note: {rev.moderationReason}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function BuyerWishlistPage() {
  const { user, toggleWishlist, clearWishlist, addToCart, compareIds, toggleCompare } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ products: Product[] }>('/api/products/wishlist');
      setProducts(res.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load wishlist.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, user?.wishlist?.length]);

  const handleClear = async () => {
    const ok = await clearWishlist();
    if (ok) {
      setProducts([]);
      setConfirmClear(false);
    }
  };

  if (loading) return <LoadingPage label="Loading wishlist..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  return products.length === 0 ? (
    <EmptyState
      title="Your wishlist is empty"
      description="Save approved digital products while browsing to revisit or compare them later."
      actionLabel="Explore Products"
      actionTo="/explore"
    />
  ) : (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-[#B91C1C]" />
          <h2 className="font-display text-base font-semibold text-[#111317]">
            Saved Products ({products.length})
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {compareIds.length > 0 && (
            <Link
              to="/compare"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EFF4FF] border border-[#BFDBFE] rounded-md hover:bg-[#DBEAFE]"
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              Compare ({compareIds.length}/3)
            </Link>
          )}
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-xs font-medium text-[#B91C1C] hover:underline"
            >
              Clear Wishlist
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <span className="text-xs text-[#4B5262]">Remove all saved items?</span>
              <button
                type="button"
                onClick={() => void handleClear()}
                className="px-2.5 py-1 text-xs font-medium text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B]"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1 text-xs font-medium text-[#4B5262] border border-[#CFD4DC] rounded-md"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {products.map((p) => {
          const inCompare = compareIds.includes(p.id);
          const effective = getEffectivePrice(p.price, p.discountPrice);
          return (
            <article
              key={p.id}
              className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden flex flex-col"
            >
              <Link to={`/products/${p.id}`} className="aspect-[16/10] overflow-hidden bg-[#F2F3F5] block">
                <ProductArtwork
                  src={p.thumbnail}
                  alt={p.name}
                  category={p.categoryName}
                  fileType={p.fileType}
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/products/${p.id}`}
                      className="font-display text-sm font-semibold text-[#111317] hover:text-[#1D4ED8] line-clamp-1"
                    >
                      {p.name}
                    </Link>
                    <span className="font-mono text-sm font-semibold text-[#111317] tabular-nums shrink-0">
                      {formatCurrency(effective)}
                    </span>
                  </div>
                  <p className="text-xs text-[#666E80] truncate">
                    {p.categoryName} · {p.fileType} · {p.sellerStoreName}
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <StarRating value={p.ratingAvg} />
                    <span className="text-[11px] font-mono text-[#666E80]">
                      {p.ratingAvg > 0 ? p.ratingAvg.toFixed(1) : 'New'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-[#E4E6EB]">
                  <button
                    type="button"
                    onClick={() => addToCart(p, true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(p.id)}
                    aria-label={inCompare ? `Remove ${p.name} from compare` : `Compare ${p.name}`}
                    title={inCompare ? 'In comparison' : 'Add to compare (max 3)'}
                    className={`p-2 rounded-md border transition-colors ${
                      inCompare
                        ? 'bg-[#EFF4FF] border-[#1D4ED8] text-[#1D4ED8]'
                        : 'bg-white border-[#CFD4DC] text-[#4B5262] hover:text-[#111317]'
                    }`}
                  >
                    <GitCompareArrows className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleWishlist(p.id)}
                    aria-label={`Remove ${p.name} from wishlist`}
                    title="Remove from wishlist"
                    className="p-2 rounded-md border border-[#CFD4DC] text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function BuyerProfilePage() {
  return <ProfileEditor />;
}

export function SharedProfilePage() {
  return <AccountProfileView />;
}
