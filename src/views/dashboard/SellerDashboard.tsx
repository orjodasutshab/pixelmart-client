import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowUpRight,
  BadgeCheck,
  Download,
  Eye,
  FileSpreadsheet,
  GitBranch,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { ProfileEditor } from '../../components/ProfileEditor';
import { EmptyState, LoadingPage, StarRating } from '../../components/StateViews';
import { StatusText } from '../../components/StatusText';
import { Modal } from '../../components/ui/Modal';
import { StatStrip } from '../../components/ui/StatStrip';
import { useApp } from '../../context/AppContext';
import {
  apiRequest,
  downloadCsv,
  formatCurrency,
  formatDate,
  safeExternalHref,
} from '../../lib/api';
import type {
  Category,
  Product,
  Review,
  SellerApplicationSummary,
  SellerReport,
  SellerSaleItem,
  SellerStats,
} from '../../types';

const ARTWORK_PRESETS = [
  { value: 'artwork://wireframe-commerce', label: 'Studio Plate: Storefront UI' },
  { value: 'artwork://mobile-fintech-kit', label: 'Studio Plate: Mobile Fintech' },
  { value: 'artwork://api-boiler-docs', label: 'Studio Plate: API Docs' },
  { value: 'artwork://brand-grid-system', label: 'Studio Plate: Brand Grid' },
  { value: 'artwork://vector-line-icons', label: 'Studio Plate: Vector Icons' },
  { value: 'artwork://editorial-mag-template', label: 'Studio Plate: Editorial Mag' },
  { value: 'artwork://dashboard-dark-kit', label: 'Studio Plate: Dark Console' },
];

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

function MonthsToggle({
  months,
  onChange,
}: {
  months: 6 | 12;
  onChange: (next: 6 | 12) => void;
}) {
  return (
    <div className="inline-flex bg-white border border-[#E4E6EB] rounded-md p-0.5">
      {([6, 12] as const).map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => onChange(m)}
          className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors ${
            months === m ? 'bg-[#111317] text-white' : 'text-[#4B5262] hover:text-[#111317]'
          }`}
        >
          {m} months
        </button>
      ))}
    </div>
  );
}

export function SellerOverviewPage() {
  const { user } = useApp();
  const [months, setMonths] = useState<6 | 12>(6);
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<SellerStats>(`/api/seller/stats?months=${months}`);
      setStats(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load seller analytics.');
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingPage label="Loading seller analytics..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  const kpis = [
    { label: 'Total Products', value: String(stats?.totalProducts ?? 0) },
    { label: 'Approved', value: String(stats?.approvedProducts ?? 0) },
    { label: 'Pending', value: String(stats?.pendingProducts ?? 0) },
    { label: 'Rejected', value: String(stats?.rejectedProducts ?? 0) },
    { label: 'Archived', value: String(stats?.archivedProducts ?? 0) },
    { label: 'Units Sold', value: String(stats?.totalSales ?? 0) },
    {
      label: 'Net Earnings (90%)',
      value: formatCurrency(stats?.estimatedEarnings ?? 0),
      valueClassName: 'text-[#15803D]',
    },
    {
      label: 'Avg Rating',
      value: stats && stats.averageRating > 0 ? stats.averageRating.toFixed(1) : '—',
    },
  ];

  const performancePreview = (stats?.productPerformance || []).slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#111317]">
              {user?.storeName || `${user?.name}'s Studio`}
            </h2>
            {user?.isVerifiedSeller && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] bg-[#EFF4FF] px-2.5 py-0.5 rounded-sm">
                <BadgeCheck className="w-3.5 h-3.5" />
                Verified Seller
              </span>
            )}
          </div>
          <p className="text-sm text-[#4B5262] mt-1">
            Live revenue and performance analytics computed strictly from verified paid orders (90% seller / 10% platform).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MonthsToggle months={months} onChange={setMonths} />
          <Link
            to="/dashboard/seller/reports"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5] whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Reports
          </Link>
        </div>
      </div>

      {stats && stats.rejectedProducts > 0 && (
        <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#991B1B]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {stats.rejectedProducts} {stats.rejectedProducts === 1 ? 'product needs' : 'products need'} revision based on Admin review notes.
            </span>
          </div>
          <Link
            to="/dashboard/seller/products?status=rejected"
            className="text-xs font-semibold underline whitespace-nowrap"
          >
            Review rejected items →
          </Link>
        </div>
      )}

      <StatStrip
        items={kpis}
        columnsClassName="grid-cols-2 sm:grid-cols-4 lg:grid-cols-8"
        size="compact"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-[#E4E6EB] rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#111317]">
                Monthly Gross Sales, Commission &amp; Net Earnings
              </h3>
              <p className="text-xs text-[#666E80]">
                Last {months} months · verified paid transactions only (USD)
              </p>
            </div>
            {(stats?.pendingOrdersCount ?? 0) > 0 && (
              <span className="text-[11px] text-[#666E80] font-mono">
                {stats?.pendingOrdersCount} pending order(s) excluded
              </span>
            )}
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.monthlySeries || []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EB" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#666E80' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#666E80' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 6, border: '1px solid #E4E6EB', fontSize: 12 }}
                  formatter={(val: unknown, name: unknown) => [formatCurrency(Number(val || 0)), String(name)]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="gross" name="Gross Sales" fill="#CBD4E1" radius={[3, 3, 0, 0]} />
                <Bar dataKey="commission" name="Commission (10%)" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="earnings" name="Net Earnings (90%)" fill="#1D4ED8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-4 bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E6EB] flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#111317]">Best-Selling Products</h3>
            <Link to="/dashboard/seller/products" className="text-xs font-medium text-[#1D4ED8] hover:underline">
              Manage
            </Link>
          </div>
          {!stats || stats.bestSelling.length === 0 ? (
            <div className="p-6 text-sm text-[#4B5262]">No published products yet.</div>
          ) : (
            <ul className="divide-y divide-[#E4E6EB]">
              {stats.bestSelling.map((p) => (
                <li key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/products/${p.id}`}
                      className="text-sm font-medium text-[#111317] hover:text-[#1D4ED8] truncate block"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs text-[#666E80]">
                      {p.categoryName} · {formatCurrency(p.discountPrice ?? p.price)}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#111317] shrink-0">
                    {p.totalSales} sold
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Product Performance Statistics Preview */}
      <section className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#111317]">
              Product Performance Statistics
            </h3>
            <p className="text-xs text-[#666E80]">
              Revenue share and verified earnings per product
            </p>
          </div>
          <Link
            to="/dashboard/seller/reports"
            className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            Full report &amp; CSV →
          </Link>
        </div>
        {performancePreview.length === 0 ? (
          <div className="p-8 text-sm text-[#4B5262]">
            Upload products to start tracking sales, earnings, and buyer ratings here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Product</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Units</th>
                  <th className="py-2.5 px-4 font-medium text-right">Gross</th>
                  <th className="py-2.5 px-4 font-medium text-right">Fee (10%)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Net (90%)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Share</th>
                  <th className="py-2.5 px-4 font-medium text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {performancePreview.map((row) => (
                  <tr key={row.productId} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4">
                      <Link
                        to={`/products/${row.productId}`}
                        className="text-xs font-medium text-[#111317] hover:text-[#1D4ED8] hover:underline"
                      >
                        {row.name}
                      </Link>
                      <span className="ml-2 font-mono text-[11px] text-[#666E80]">v{row.version}</span>
                    </td>
                    <td className="py-3 px-4"><StatusText status={row.status} /></td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.unitsSold}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(row.grossRevenue)}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#666E80]">
                      -{formatCurrency(row.commission)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-semibold text-[#15803D]">
                      {formatCurrency(row.netEarnings)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{row.revenueShare}%</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {row.ratingAvg > 0 ? `${row.ratingAvg.toFixed(1)} (${row.reviewCount})` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function SellerAddProductPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('artwork://wireframe-commerce');
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [previewImages, setPreviewImages] = useState('');
  const [digitalFile, setDigitalFile] = useState<File | null>(null);
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [tags, setTags] = useState('');
  const [fileType, setFileType] = useState('ZIP');
  const [fileSize, setFileSize] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => {
        setCategories(res.categories);
        if (res.categories.length > 0) setCategoryId(res.categories[0].id);
      })
      .catch(() => {});
  }, []);

  const effectivePrice = useMemo(() => {
    const p = Number(price);
    const d = discountPrice ? Number(discountPrice) : null;
    if (!Number.isFinite(p) || p <= 0) return 0;
    if (d !== null && Number.isFinite(d) && d > 0 && d < p) return d;
    return p;
  }, [price, discountPrice]);

  const handleDigitalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setDigitalFile(f);
    if (f) {
      const ext = f.name.split('.').pop()?.toUpperCase();
      if (ext && ext.length <= 8) setFileType(ext);
      const mb = f.size / (1024 * 1024);
      setFileSize(mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!digitalFile) {
      toast.error('Please upload the digital product file (stored privately).');
      return;
    }
    const form = new FormData();
    form.append('name', name);
    form.append('categoryId', categoryId);
    form.append('shortDescription', shortDescription);
    form.append('fullDescription', fullDescription);
    form.append('thumbnailUrl', thumbnailUrl);
    if (thumbnailFile) form.append('thumbnailFile', thumbnailFile);
    form.append('previewImages', previewImages);
    form.append('digitalFile', digitalFile);
    form.append('price', price);
    if (discountPrice) form.append('discountPrice', discountPrice);
    form.append('tags', tags);
    form.append('fileType', fileType);
    form.append('fileSize', fileSize);
    form.append('version', version);

    setSubmitting(true);
    try {
      await apiRequest('/api/seller/products', { method: 'POST', body: form });
      toast.success('Product submitted with Pending status for Admin approval.');
      navigate('/dashboard/seller/products');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit product.');
    } finally {
      setSubmitting(false);
    }
  };

  const estFee = Math.round(effectivePrice * 10) / 100;
  const estNet = Math.round((effectivePrice - estFee) * 100) / 100;

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#E4E6EB] rounded-lg p-6 sm:p-8 max-w-4xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#111317]">Submit a New Digital Product</h2>
        <p className="text-xs text-[#666E80] mt-1">
          New submissions start as Pending and become public only after Admin approval. Sellers cannot self-approve listings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label htmlFor="p-name" className="block text-xs font-medium text-[#111317] mb-1.5">Product Name *</label>
          <input id="p-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none" />
        </div>
        <div>
          <label htmlFor="p-cat" className="block text-xs font-medium text-[#111317] mb-1.5">Category *</label>
          <select id="p-cat" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white focus:border-[#1D4ED8] focus:outline-none">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="p-price" className="block text-xs font-medium text-[#111317] mb-1.5">Regular Price (USD) *</label>
          <input id="p-price" type="number" step="0.01" min="1" required value={price} onChange={(e) => setPrice(e.target.value)} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono tabular-nums focus:border-[#1D4ED8] focus:outline-none" />
        </div>
        <div>
          <label htmlFor="p-discount" className="block text-xs font-medium text-[#111317] mb-1.5">Discount Price (optional)</label>
          <input id="p-discount" type="number" step="0.01" min="0.5" value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono tabular-nums focus:border-[#1D4ED8] focus:outline-none" />
        </div>
      </div>

      {effectivePrice > 0 && (
        <div className="px-4 py-3 bg-[#FAFAFB] border border-[#E4E6EB] rounded-md flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
          <span className="text-[#4B5262]">
            Sale price: <strong className="font-mono text-[#111317]">{formatCurrency(effectivePrice)}</strong>
          </span>
          <span className="text-[#4B5262]">
            Platform fee (10%): <strong className="font-mono text-[#666E80]">-{formatCurrency(estFee)}</strong>
          </span>
          <span className="text-[#4B5262]">
            Your net per sale (90%): <strong className="font-mono text-[#15803D]">{formatCurrency(estNet)}</strong>
          </span>
        </div>
      )}

      <div>
        <label htmlFor="p-short" className="block text-xs font-medium text-[#111317] mb-1.5">Short Description (15–260 chars) *</label>
        <input id="p-short" required minLength={15} maxLength={260} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none" />
      </div>

      <div>
        <label htmlFor="p-full" className="block text-xs font-medium text-[#111317] mb-1.5">Full Description (40+ chars) *</label>
        <textarea id="p-full" rows={5} required minLength={40} value={fullDescription} onChange={(e) => setFullDescription(e.target.value)} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[#E4E6EB]">
        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#111317]">Digital Product File (private, max 25 MB) *</label>
          <label className="flex items-center justify-center gap-2 border border-dashed border-[#CFD4DC] rounded-md px-4 py-5 text-sm text-[#4B5262] hover:border-[#1D4ED8] hover:bg-[#FAFAFB] cursor-pointer">
            <Upload className="w-4 h-4 text-[#1D4ED8]" />
            <span className="truncate">{digitalFile ? digitalFile.name : 'Choose ZIP, PDF, FIG, SVG, PPTX...'}</span>
            <input type="file" onChange={handleDigitalFile} className="sr-only" />
          </label>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#111317]">Thumbnail Image (upload or URL/preset)</label>
          <label className="flex items-center justify-center gap-2 border border-dashed border-[#CFD4DC] rounded-md px-4 py-2.5 text-xs text-[#4B5262] hover:border-[#1D4ED8] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span className="truncate">{thumbnailFile ? thumbnailFile.name : 'Upload PNG / JPG / WebP'}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)} className="sr-only" />
          </label>
          <select value={ARTWORK_PRESETS.some((a) => a.value === thumbnailUrl) ? thumbnailUrl : ''} onChange={(e) => { if (e.target.value) setThumbnailUrl(e.target.value); }} className="w-full border border-[#CFD4DC] rounded-md px-2.5 py-1.5 text-xs bg-white">
            <option value="">Or pick a studio plate preset...</option>
            {ARTWORK_PRESETS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
          <input type="text" value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} placeholder="https://..." className="w-full border border-[#CFD4DC] rounded-md px-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none" />
        </div>
      </div>

      <div>
        <label htmlFor="p-previews" className="block text-xs font-medium text-[#111317] mb-1.5">Preview Image URLs (comma or newline separated)</label>
        <textarea id="p-previews" rows={2} value={previewImages} onChange={(e) => setPreviewImages(e.target.value)} placeholder="https://example.com/preview-1.jpg, https://example.com/preview-2.jpg" className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="col-span-2">
          <label htmlFor="p-tags" className="block text-xs font-medium text-[#111317] mb-1.5">Tags (comma separated)</label>
          <input id="p-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="figma, dashboard, saas, react" className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none" />
        </div>
        <div>
          <label htmlFor="p-type" className="block text-xs font-medium text-[#111317] mb-1.5">File Type *</label>
          <input id="p-type" required value={fileType} onChange={(e) => setFileType(e.target.value.toUpperCase())} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono uppercase focus:border-[#1D4ED8] focus:outline-none" />
        </div>
        <div>
          <label htmlFor="p-size" className="block text-xs font-medium text-[#111317] mb-1.5">File Size *</label>
          <input id="p-size" required value={fileSize} onChange={(e) => setFileSize(e.target.value)} placeholder="14.2 MB" className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono focus:border-[#1D4ED8] focus:outline-none" />
        </div>
      </div>

      <div className="max-w-xs">
        <label htmlFor="p-ver" className="block text-xs font-medium text-[#111317] mb-1.5">Initial Version</label>
        <input id="p-ver" value={version} onChange={(e) => setVersion(e.target.value)} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono focus:border-[#1D4ED8] focus:outline-none" />
      </div>

      <div className="pt-4 border-t border-[#E4E6EB] flex items-center gap-3">
        <button type="submit" disabled={submitting} className="px-6 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60">
          {submitting ? 'Submitting...' : 'Submit for Approval'}
        </button>
        <Link to="/dashboard/seller/products" className="px-4 py-2.5 text-sm font-medium text-[#4B5262] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]">
          Cancel
        </Link>
      </div>
    </form>
  );
}

const PRODUCT_STATUS_TABS = ['all', 'approved', 'pending', 'rejected', 'archived'] as const;

export function SellerProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'all';
  const [statusFilter, setStatusFilter] = useState<string>(
    (PRODUCT_STATUS_TABS as readonly string[]).includes(initialStatus) ? initialStatus : 'all'
  );
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    categoryId: '',
    price: '',
    discountPrice: '',
    shortDescription: '',
    fullDescription: '',
    tags: '',
    previewImages: '',
    thumbnailUrl: '',
    version: '',
    updateNote: '',
  });
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editThumbFile, setEditThumbFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const [versionTarget, setVersionTarget] = useState<Product | null>(null);
  const [verNumber, setVerNumber] = useState('');
  const [verNote, setVerNote] = useState('');
  const [verFile, setVerFile] = useState<File | null>(null);
  const [publishingVer, setPublishingVer] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, catRes] = await Promise.all([
        apiRequest<{ products: Product[] }>('/api/seller/products'),
        apiRequest<{ categories: Category[] }>('/api/categories'),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatusTab = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    const params = new URLSearchParams(searchParams);
    if (nextStatus === 'all') params.delete('status');
    else params.set('status', nextStatus);
    setSearchParams(params, { replace: true });
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: products.length,
      approved: 0,
      pending: 0,
      rejected: 0,
      archived: 0,
    };
    for (const p of products) counts[p.status] = (counts[p.status] || 0) + 1;
    return counts;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.fileType.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sort === 'sales') return b.totalSales - a.totalSales;
      if (sort === 'price_desc') return (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price);
      if (sort === 'rating') return b.ratingAvg - a.ratingAvg;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [products, statusFilter, search, sort]);

  const openEdit = (p: Product) => {
    setEditing(p);
    setEditForm({
      name: p.name,
      categoryId: p.categoryId,
      price: String(p.price),
      discountPrice: p.discountPrice !== null ? String(p.discountPrice) : '',
      shortDescription: p.shortDescription,
      fullDescription: p.fullDescription,
      tags: p.tags.join(', '),
      previewImages: p.previewImages.join('\n'),
      thumbnailUrl: p.thumbnail,
      version: p.version,
      updateNote: '',
    });
    setEditFile(null);
    setEditThumbFile(null);
  };

  const openVersionModal = (p: Product) => {
    setVersionTarget(p);
    setVerNumber(p.version);
    setVerNote('');
    setVerFile(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const form = new FormData();
    form.append('name', editForm.name);
    form.append('categoryId', editForm.categoryId);
    form.append('price', editForm.price);
    form.append('discountPrice', editForm.discountPrice);
    form.append('shortDescription', editForm.shortDescription);
    form.append('fullDescription', editForm.fullDescription);
    form.append('tags', editForm.tags);
    form.append('previewImages', editForm.previewImages);
    form.append('thumbnailUrl', editForm.thumbnailUrl);
    form.append('version', editForm.version);
    if (editForm.updateNote.trim()) form.append('updateNote', editForm.updateNote.trim());
    if (editFile) form.append('digitalFile', editFile);
    if (editThumbFile) form.append('thumbnailFile', editThumbFile);
    setSaving(true);
    try {
      const res = await apiRequest<{ sentForReview: boolean }>(`/api/seller/products/${editing.id}`, {
        method: 'PATCH',
        body: form,
      });
      toast.success(
        res.sentForReview
          ? 'Product updated and sent to Pending for Admin re-approval.'
          : 'Product updated.'
      );
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionTarget) return;
    const form = new FormData();
    form.append('version', verNumber.trim());
    form.append('note', verNote.trim());
    if (verFile) form.append('digitalFile', verFile);
    setPublishingVer(true);
    try {
      const res = await apiRequest<{ product: Product; sentForReview: boolean }>(
        `/api/seller/products/${versionTarget.id}/versions`,
        { method: 'POST', body: form }
      );
      toast.success(
        res.sentForReview
          ? `Version ${res.product.version} logged and returned to Pending for file review.`
          : `Version ${res.product.version} release note published.`
      );
      setVersionTarget(res.product);
      setVerNote('');
      setVerFile(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to publish version.');
    } finally {
      setPublishingVer(false);
    }
  };

  const handleArchiveToggle = async (p: Product) => {
    const form = new FormData();
    const isArchived = p.status === 'archived';
    form.append(isArchived ? 'restore' : 'archive', 'true');
    try {
      await apiRequest(`/api/seller/products/${p.id}`, { method: 'PATCH', body: form });
      toast.success(
        isArchived
          ? 'Product restored and submitted to Pending for Admin approval.'
          : 'Product archived and hidden from the marketplace.'
      );
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update archive status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiRequest<{ archived?: boolean; message?: string }>(
        `/api/seller/products/${deleteTarget.id}`,
        { method: 'DELETE' }
      );
      toast.success(res.message || (res.archived ? 'Product archived.' : 'Product deleted.'));
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete product.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingPage label="Loading your products..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      {statusCounts.rejected > 0 && statusFilter !== 'rejected' && (
        <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-[#991B1B]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {statusCounts.rejected} rejected {statusCounts.rejected === 1 ? 'listing has' : 'listings have'} Admin feedback. Edit and resubmit to move back to Pending.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setStatusTab('rejected')}
            className="text-xs font-semibold underline whitespace-nowrap self-start sm:self-auto"
          >
            View rejected ({statusCounts.rejected})
          </button>
        </div>
      )}

      {products.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {PRODUCT_STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-[#111317] text-white border-[#111317]'
                    : 'bg-white text-[#4B5262] border-[#E4E6EB] hover:bg-[#F2F3F5]'
                }`}
              >
                {tab} ({statusCounts[tab] || 0})
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#666E80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, category, tag, or format..."
                aria-label="Search seller products"
                className="w-full bg-white border border-[#CFD4DC] rounded-md pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort seller products"
              className="bg-white border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="recent">Newest first</option>
              <option value="sales">Most sales</option>
              <option value="price_desc">Highest price</option>
              <option value="rating">Highest rating</option>
            </select>
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <EmptyState
          title="No products submitted yet"
          description="Upload your first digital asset to submit it for marketplace moderation."
          actionLabel="Add Product"
          actionTo="/dashboard/seller/products/add"
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching products"
          description="Adjust your search query or status filter to view other listings."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setStatusTab('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Product Name</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Price</th>
                <th className="py-3 px-4 font-medium text-right">Sales</th>
                <th className="py-3 px-4 font-medium text-right">Rating</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Created</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAFAFB] align-top">
                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="font-medium text-[#111317] truncate">{p.name}</p>
                    <p className="text-[11px] font-mono text-[#666E80]">
                      v{p.version} · {p.fileType} · {p.fileSize}
                    </p>
                    {p.status === 'rejected' && p.rejectionReason && (
                      <p className="mt-1.5 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-sm px-2.5 py-1.5">
                        Rejection reason: {p.rejectionReason}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#4B5262]">{p.categoryName}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                    {formatCurrency(p.discountPrice ?? p.price)}
                    {p.discountPrice !== null && p.discountPrice < p.price && (
                      <span className="block text-[11px] text-[#666E80] line-through">
                        {formatCurrency(p.price)}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{p.totalSales}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                    {p.ratingAvg > 0 ? p.ratingAvg.toFixed(1) : '—'}
                  </td>
                  <td className="py-3.5 px-4"><StatusText status={p.status} /></td>
                  <td className="py-3.5 px-4 text-xs text-[#666E80] whitespace-nowrap">{formatDate(p.createdAt)}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`/products/${p.id}`}
                        aria-label="View details"
                        title="View listing"
                        className="p-1.5 text-[#4B5262] hover:text-[#111317]"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openVersionModal(p)}
                        aria-label="Manage versions"
                        title="Version history & release notes"
                        className="p-1.5 text-[#4B5262] hover:text-[#1D4ED8]"
                      >
                        <GitBranch className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label="Edit product"
                        title="Edit product"
                        className="p-1.5 text-[#4B5262] hover:text-[#1D4ED8]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleArchiveToggle(p)}
                        aria-label={p.status === 'archived' ? 'Restore product' : 'Archive product'}
                        title={p.status === 'archived' ? 'Restore (sends to Pending)' : 'Archive listing'}
                        className="p-1.5 text-[#4B5262] hover:text-[#D97706]"
                      >
                        {p.status === 'archived' ? (
                          <RotateCcw className="w-4 h-4" />
                        ) : (
                          <Archive className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label="Delete or archive"
                        title="Delete product"
                        className="p-1.5 text-[#4B5262] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Expanded Edit Product Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Product"
        subtitle="Changing the title, category, or downloadable file returns an approved listing to Pending for Admin re-approval."
        maxWidth="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium border border-[#CFD4DC] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="seller-edit-product-form"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing?.status === 'rejected' ? 'Save & Resubmit' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form id="seller-edit-product-form" onSubmit={handleSaveEdit} className="space-y-4">
          {editing?.status === 'rejected' && editing.rejectionReason && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-md text-xs text-[#991B1B]">
              <strong>Rejection reason:</strong> {editing.rejectionReason}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Product Name</label>
              <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select value={editForm.categoryId} onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Regular Price (USD)</label>
              <input type="number" step="0.01" required value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Discount Price</label>
              <input type="number" step="0.01" value={editForm.discountPrice} onChange={(e) => setEditForm({ ...editForm, discountPrice: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm font-mono" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Short Description</label>
            <textarea rows={2} required minLength={15} maxLength={260} value={editForm.shortDescription} onChange={(e) => setEditForm({ ...editForm, shortDescription: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Full Description</label>
            <textarea rows={4} required minLength={40} value={editForm.fullDescription} onChange={(e) => setEditForm({ ...editForm, fullDescription: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Tags (comma separated)</label>
              <input value={editForm.tags} onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Thumbnail URL</label>
              <input value={editForm.thumbnailUrl} onChange={(e) => setEditForm({ ...editForm, thumbnailUrl: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Preview Image URLs (comma or newline separated)</label>
            <textarea rows={2} value={editForm.previewImages} onChange={(e) => setEditForm({ ...editForm, previewImages: e.target.value })} className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-xs" />
          </div>
          <div className="pt-3 border-t border-[#E4E6EB] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Replace Thumbnail (optional)</label>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setEditThumbFile(e.target.files?.[0] || null)} className="text-xs text-[#4B5262]" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Replace Digital File (triggers re-approval)</label>
              <input type="file" onChange={(e) => setEditFile(e.target.files?.[0] || null)} className="text-xs text-[#4B5262]" />
            </div>
          </div>
        </form>
      </Modal>

      {/* Version Manager Modal */}
      <Modal
        open={Boolean(versionTarget)}
        onClose={() => setVersionTarget(null)}
        title="Version Management"
        subtitle={versionTarget ? `${versionTarget.name} · Current v${versionTarget.version}` : undefined}
        maxWidth="lg"
      >
        {versionTarget && (
          <div className="space-y-5">
            <form onSubmit={handlePublishVersion} className="bg-[#FAFAFB] border border-[#E4E6EB] rounded-lg p-4 space-y-3">
              <p className="text-xs font-semibold text-[#111317]">Publish New Release Note or Version</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#4B5262] mb-1">Version *</label>
                  <input
                    required
                    value={verNumber}
                    onChange={(e) => setVerNumber(e.target.value)}
                    placeholder="1.2.0"
                    className="w-full border border-[#CFD4DC] rounded-md px-3 py-1.5 text-sm font-mono bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[#4B5262] mb-1">Release Note *</label>
                  <input
                    required
                    minLength={5}
                    value={verNote}
                    onChange={(e) => setVerNote(e.target.value)}
                    placeholder="Added responsive mobile templates and fixed tokens..."
                    className="w-full border border-[#CFD4DC] rounded-md px-3 py-1.5 text-sm bg-white"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="text-xs text-[#4B5262] flex items-center gap-2 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>{verFile ? verFile.name : 'Optional: upload replacement file (triggers Admin review)'}</span>
                  <input type="file" onChange={(e) => setVerFile(e.target.files?.[0] || null)} className="sr-only" />
                </label>
                <button
                  type="submit"
                  disabled={publishingVer}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {publishingVer ? 'Publishing...' : 'Publish Version'}
                </button>
              </div>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#111317]">
                Release History ({versionTarget.updateNotes?.length ?? 0})
              </p>
              {!versionTarget.updateNotes || versionTarget.updateNotes.length === 0 ? (
                <p className="text-xs text-[#666E80] py-4 text-center border border-dashed border-[#E4E6EB] rounded-md">
                  No release notes logged yet. Buyers who own this asset see published updates inside their Download Library.
                </p>
              ) : (
                <ul className="divide-y divide-[#E4E6EB] border border-[#E4E6EB] rounded-md">
                  {versionTarget.updateNotes.map((entry, idx) => (
                    <li key={`${entry.version}-${idx}`} className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#1D4ED8]">v{entry.version}</span>
                        <span className="text-[#666E80]">{formatDate(entry.updatedAt)}</span>
                      </div>
                      <p className="text-xs text-[#4B5262]">{entry.note}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete / Archive Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={deleteTarget && deleteTarget.totalSales > 0 ? 'Archive Product?' : 'Delete Product?'}
        subtitle={deleteTarget?.name}
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 text-xs font-medium border border-[#CFD4DC] rounded-md"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
              className="px-4 py-2 text-xs font-medium text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] disabled:opacity-60"
            >
              {deleting
                ? 'Processing...'
                : deleteTarget && deleteTarget.totalSales > 0
                ? 'Archive Listing'
                : 'Delete Permanently'}
            </button>
          </>
        }
      >
        <p className="text-sm text-[#4B5262] leading-relaxed">
          {deleteTarget && deleteTarget.totalSales > 0
            ? 'This product has existing paid purchases. To protect buyer downloads and order history, it will be archived instead of permanently deleted.'
            : 'This listing has no recorded sales and will be permanently removed along with its private asset file.'}
        </p>
      </Modal>
    </div>
  );
}

export function SellerSalesPage() {
  const [sales, setSales] = useState<SellerSaleItem[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [salesRes, statsRes] = await Promise.all([
        apiRequest<{ sales: SellerSaleItem[] }>('/api/seller/sales'),
        apiRequest<SellerStats>('/api/seller/stats?months=12'),
      ]);
      setSales(salesRes.sales || []);
      setPendingCount(statsRes.pendingOrdersCount ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sales.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const months = useMemo(() => {
    const set = new Set(sales.map((s) => s.purchaseDate.slice(0, 7)));
    return Array.from(set).sort().reverse();
  }, [sales]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (monthFilter !== 'all' && !s.purchaseDate.startsWith(monthFilter)) return false;
      if (!q) return true;
      return (
        s.orderNumber.toLowerCase().includes(q) ||
        s.productName.toLowerCase().includes(q) ||
        s.buyerName.toLowerCase().includes(q) ||
        s.buyerEmail.toLowerCase().includes(q)
      );
    });
  }, [sales, search, monthFilter]);

  const totals = useMemo(() => {
    const orderSet = new Set<string>();
    let units = 0;
    let gross = 0;
    let commission = 0;
    let net = 0;
    for (const s of filtered) {
      orderSet.add(s.orderId);
      units += s.quantity;
      gross += s.grossSale;
      commission += s.commission;
      net += s.netEarnings;
    }
    return { orders: orderSet.size, units, gross, commission, net };
  }, [filtered]);

  const handleExportCsv = () => {
    downloadCsv(
      'pixelmart-seller-sales.csv',
      ['Order ID', 'Purchase Date', 'Buyer', 'Product', 'Qty', 'Unit Price', 'Gross Sale', 'Commission (10%)', 'Net Earnings (90%)'],
      filtered.map((s) => [
        s.orderNumber,
        s.purchaseDate.slice(0, 10),
        s.buyerName,
        s.productName,
        s.quantity,
        s.unitPrice.toFixed(2),
        s.grossSale.toFixed(2),
        s.commission.toFixed(2),
        s.netEarnings.toFixed(2),
      ])
    );
    toast.success('Sales ledger exported to CSV.');
  };

  if (loading) return <LoadingPage label="Loading sales ledger..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          { label: 'Verified Paid Orders', value: String(totals.orders) },
          { label: 'Units Sold', value: String(totals.units) },
          { label: 'Gross Sales', value: formatCurrency(totals.gross) },
          { label: 'Commission (10%)', value: formatCurrency(totals.commission), valueClassName: 'text-[#4B5262]' },
          { label: 'Net Earnings (90%)', value: formatCurrency(totals.net), valueClassName: 'text-[#15803D]' },
        ]}
        columnsClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
        size="compact"
      />

      {pendingCount > 0 && (
        <p className="text-xs text-[#666E80]">
          {pendingCount} unpaid pending {pendingCount === 1 ? 'order is' : 'orders are'} excluded from sales and earnings calculations.
        </p>
      )}

      {sales.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-[#666E80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID, product, buyer..."
                aria-label="Search seller sales"
                className="w-full bg-white border border-[#CFD4DC] rounded-md pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter sales by month"
              className="bg-white border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="all">All months</option>
              {months.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5] self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      )}

      {sales.length === 0 ? (
        <EmptyState
          title="No completed sales yet"
          description="Paid order items belonging to your approved products will appear here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching sales"
          description="Try clearing your search query or month filter."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setMonthFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Product</th>
                <th className="py-3 px-4 font-medium">Buyer</th>
                <th className="py-3 px-4 font-medium">Purchase Date</th>
                <th className="py-3 px-4 font-medium text-right">Qty</th>
                <th className="py-3 px-4 font-medium text-right">Gross Sale</th>
                <th className="py-3 px-4 font-medium text-right">Commission (10%)</th>
                <th className="py-3 px-4 font-medium text-right">Net Earnings (90%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {filtered.map((s, idx) => (
                <tr key={`${s.orderId}-${s.productId}-${idx}`} className="hover:bg-[#FAFAFB]">
                  <td className="py-3 px-4 font-mono text-xs">{s.orderNumber}</td>
                  <td className="py-3 px-4 text-xs font-medium text-[#111317]">{s.productName}</td>
                  <td className="py-3 px-4 text-xs text-[#4B5262]">{s.buyerName}</td>
                  <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(s.purchaseDate)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{s.quantity}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(s.grossSale)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#666E80]">-{formatCurrency(s.commission)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-semibold text-[#15803D]">{formatCurrency(s.netEarnings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SellerEarningsPage() {
  const [months, setMonths] = useState<6 | 12>(6);
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [sales, setSales] = useState<SellerSaleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [st, sl] = await Promise.all([
        apiRequest<SellerStats>(`/api/seller/stats?months=${months}`),
        apiRequest<{ sales: SellerSaleItem[] }>('/api/seller/sales'),
      ]);
      setStats(st);
      setSales(sl.sales || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load earnings.');
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingPage label="Calculating earnings..." />;
  if (error) return <InlineError message={error} onRetry={() => void load()} />;

  const earningsSummary = [
    { label: 'Total Gross Sales', value: formatCurrency(stats?.grossSales ?? 0) },
    {
      label: 'Platform Commission (10%)',
      value: formatCurrency(stats?.platformCommission ?? 0),
      valueClassName: 'text-[#4B5262]',
    },
    {
      label: 'Net Earnings (90%)',
      value: formatCurrency(stats?.estimatedEarnings ?? 0),
      valueClassName: 'text-[#15803D]',
    },
    {
      label: 'Avg Order Value',
      value: formatCurrency(stats?.averageOrderValue ?? 0),
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#666E80]">
          Computed strictly from verified <strong>paid</strong> transactions using a fixed 90% creator / 10% platform commission split.
        </p>
        <MonthsToggle months={months} onChange={setMonths} />
      </div>

      <StatStrip
        items={earningsSummary}
        columnsClassName="grid-cols-2 lg:grid-cols-4"
        size="large"
      />

      {(stats?.refundedOrdersCount ?? 0) > 0 && (
        <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF4FF] px-4 py-3 text-xs text-[#1E3A8A]">
          Refund reconciliation: <strong className="font-mono">{stats?.refundedOrdersCount}</strong> refunded{' '}
          {stats?.refundedOrdersCount === 1 ? 'order' : 'orders'} totaling{' '}
          <strong className="font-mono tabular-nums">{formatCurrency(stats?.refundedAmount ?? 0)}</strong>{' '}
          {stats?.refundedOrdersCount === 1 ? 'is' : 'are'} excluded from gross sales, 10% platform commission, and 90% net earnings above.
        </div>
      )}

      <section className="bg-white border border-[#E4E6EB] rounded-lg p-5">
        <h2 className="font-display text-base font-semibold text-[#111317] mb-1">
          Monthly Commission vs. Net Earnings
        </h2>
        <p className="text-xs text-[#666E80] mb-4">Last {months} months (USD)</p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.monthlySeries || []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E6EB" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#666E80' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#666E80' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 6, border: '1px solid #E4E6EB', fontSize: 12 }}
                formatter={(val: unknown, name: unknown) => [formatCurrency(Number(val || 0)), String(name)]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="commission" name="Platform Commission (10%)" fill="#94A3B8" radius={[3, 3, 0, 0]} />
              <Bar dataKey="earnings" name="Net Earnings (90%)" fill="#15803D" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB]">
          <h2 className="font-display text-base font-semibold text-[#111317]">Verified Earnings History</h2>
        </div>
        {sales.length === 0 ? (
          <div className="p-8 text-sm text-[#4B5262]">No verified paid transactions yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Order</th>
                  <th className="py-2.5 px-4 font-medium">Asset</th>
                  <th className="py-2.5 px-4 font-medium text-right">Gross</th>
                  <th className="py-2.5 px-4 font-medium text-right">Fee (10%)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Net Credit (90%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {sales.map((s, i) => (
                  <tr key={`${s.orderId}-${i}`}>
                    <td className="py-3 px-4 text-xs text-[#666E80]">{formatDate(s.purchaseDate)}</td>
                    <td className="py-3 px-4 font-mono text-xs">{s.orderNumber}</td>
                    <td className="py-3 px-4 text-xs text-[#111317]">{s.productName}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(s.grossSale)}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#666E80]">-{formatCurrency(s.commission)}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#15803D] font-medium">
                      +{formatCurrency(s.netEarnings)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function SellerReportsPage() {
  const [months, setMonths] = useState<6 | 12>(6);
  const [report, setReport] = useState<SellerReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<SellerReport>(`/api/seller/report?months=${months}`);
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate seller report.');
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingPage label="Generating performance report..." />;
  if (error || !report) return <InlineError message={error || 'Report unavailable.'} onRetry={() => void load()} />;

  const { stats } = report;
  const prodPerf = stats.productPerformance || [];

  const exportMonthlyCsv = () => {
    downloadCsv(
      `pixelmart-monthly-report-${months}m.csv`,
      ['Month', 'Paid Orders', 'Units Sold', 'Gross Sales', 'Platform Commission (10%)', 'Net Earnings (90%)'],
      stats.monthlySeries.map((m) => [
        m.month,
        m.orders ?? 0,
        m.sales,
        m.gross.toFixed(2),
        (m.commission ?? 0).toFixed(2),
        m.earnings.toFixed(2),
      ])
    );
    toast.success('Monthly performance report downloaded.');
  };

  const exportProductCsv = () => {
    downloadCsv(
      'pixelmart-product-performance.csv',
      ['Product', 'Category', 'Status', 'Version', 'Price', 'Units Sold', 'Gross Revenue', 'Commission (10%)', 'Net Earnings (90%)', 'Revenue Share (%)', 'Avg Rating', 'Reviews'],
      prodPerf.map((p) => [
        p.name,
        p.categoryName,
        p.status,
        p.version,
        p.price.toFixed(2),
        p.unitsSold,
        p.grossRevenue.toFixed(2),
        p.commission.toFixed(2),
        p.netEarnings.toFixed(2),
        p.revenueShare,
        p.ratingAvg.toFixed(1),
        p.reviewCount,
      ])
    );
    toast.success('Product performance report downloaded.');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#111317]">Seller Performance Reports</h2>
          <p className="text-xs text-[#666E80] mt-1">
            Generated {formatDate(report.generatedAt)} for {report.seller.storeName} · Fixed 10% platform commission / 90% seller share on verified paid orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MonthsToggle months={months} onChange={setMonths} />
          <button
            type="button"
            onClick={exportMonthlyCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111317] bg-white border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
          >
            <Download className="w-3.5 h-3.5" />
            Monthly CSV
          </button>
          <button
            type="button"
            onClick={exportProductCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
          >
            <Download className="w-3.5 h-3.5" />
            Product CSV
          </button>
        </div>
      </div>

      <StatStrip
        items={[
          { label: 'Gross Revenue', value: formatCurrency(stats.grossSales) },
          { label: 'Commission (10%)', value: formatCurrency(stats.platformCommission), valueClassName: 'text-[#4B5262]' },
          { label: 'Net Earnings (90%)', value: formatCurrency(stats.estimatedEarnings), valueClassName: 'text-[#15803D]' },
          { label: 'Paid Orders', value: String(stats.paidOrdersCount ?? 0) },
          { label: 'Units Sold', value: String(stats.totalSales) },
          { label: 'Avg Order Value', value: formatCurrency(stats.averageOrderValue ?? 0) },
        ]}
        columnsClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
        size="compact"
      />

      {(stats.refundedOrdersCount ?? 0) > 0 && (
        <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF4FF] px-4 py-3 text-xs text-[#1E3A8A]">
          Excluded refunded volume: <strong className="font-mono">{stats.refundedOrdersCount}</strong> refunded{' '}
          {stats.refundedOrdersCount === 1 ? 'order' : 'orders'} ({formatCurrency(stats.refundedAmount ?? 0)}) are removed from paid earnings totals.
        </div>
      )}

      <section className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB]">
          <h3 className="font-display text-base font-semibold text-[#111317]">
            Monthly Sales &amp; Earnings Breakdown ({months} months)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
              <tr>
                <th className="py-2.5 px-4 font-medium">Month</th>
                <th className="py-2.5 px-4 font-medium text-right">Paid Orders</th>
                <th className="py-2.5 px-4 font-medium text-right">Units Sold</th>
                <th className="py-2.5 px-4 font-medium text-right">Gross Sales</th>
                <th className="py-2.5 px-4 font-medium text-right">Commission (10%)</th>
                <th className="py-2.5 px-4 font-medium text-right">Net Earnings (90%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {stats.monthlySeries.map((m) => (
                <tr key={m.monthKey || m.month} className="hover:bg-[#FAFAFB]">
                  <td className="py-3 px-4 text-xs font-medium text-[#111317]">{m.month}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{m.orders ?? 0}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{m.sales}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(m.gross)}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#666E80]">
                    -{formatCurrency(m.commission ?? 0)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-semibold text-[#15803D]">
                    {formatCurrency(m.earnings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E6EB]">
          <h3 className="font-display text-base font-semibold text-[#111317]">
            Product Performance Report ({prodPerf.length})
          </h3>
        </div>
        {prodPerf.length === 0 ? (
          <div className="p-8 text-sm text-[#4B5262]">No products available yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="bg-[#FAFAFB] text-xs text-[#666E80] border-b border-[#E4E6EB]">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Product</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Units</th>
                  <th className="py-2.5 px-4 font-medium text-right">Gross</th>
                  <th className="py-2.5 px-4 font-medium text-right">Fee (10%)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Net (90%)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Share</th>
                  <th className="py-2.5 px-4 font-medium text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {prodPerf.map((p) => (
                  <tr key={p.productId} className="hover:bg-[#FAFAFB]">
                    <td className="py-3 px-4">
                      <Link
                        to={`/products/${p.productId}`}
                        className="text-xs font-medium text-[#111317] hover:text-[#1D4ED8] hover:underline"
                      >
                        {p.name}
                      </Link>
                      <span className="ml-2 font-mono text-[11px] text-[#666E80]">v{p.version}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4B5262]">{p.categoryName}</td>
                    <td className="py-3 px-4"><StatusText status={p.status} /></td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{p.unitsSold}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{formatCurrency(p.grossRevenue)}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#666E80]">
                      -{formatCurrency(p.commission)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-semibold text-[#15803D]">
                      {formatCurrency(p.netEarnings)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{p.revenueShare}%</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {p.ratingAvg > 0 ? `${p.ratingAvg.toFixed(1)} (${p.reviewCount})` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function SellerReviewsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ products: Product[] }>('/api/seller/products')
      .then((r) => setProducts(r.products || []))
      .catch(() => {});
    apiRequest<SellerStats>('/api/seller/stats?months=6')
      .then(setStats)
      .catch(() => {});
  }, []);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (productId) qs.set('productId', productId);
      if (rating) qs.set('rating', rating);
      const r = await apiRequest<{ reviews: Review[] }>(`/api/seller/reviews?${qs.toString()}`);
      setReviews(r.reviews || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  }, [productId, rating]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter(
      (rev) =>
        rev.comment.toLowerCase().includes(q) ||
        rev.buyerName.toLowerCase().includes(q) ||
        rev.productName.toLowerCase().includes(q)
    );
  }, [reviews, search]);

  const dist = stats?.ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const totalActive = stats?.totalReviews ?? 0;

  return (
    <div className="space-y-6">
      {/* Rating Overview */}
      <section className="bg-white border border-[#E4E6EB] rounded-lg p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 space-y-1">
          <p className="text-xs text-[#666E80]">Average Buyer Rating</p>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-[#111317]">
              {stats && stats.averageRating > 0 ? stats.averageRating.toFixed(1) : '—'}
            </span>
            <span className="text-xs text-[#666E80]">/ 5.0</span>
          </div>
          <p className="text-xs text-[#4B5262]">{totalActive} active verified {totalActive === 1 ? 'review' : 'reviews'}</p>
        </div>
        <div className="md:col-span-8 space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = dist[star] || 0;
            const pct = totalActive > 0 ? Math.round((count / totalActive) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-8 inline-flex items-center gap-1 font-mono text-[#4B5262]">
                  {star}
                  <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                </span>
                <div className="flex-1 h-2 bg-[#F2F3F5] rounded-full overflow-hidden">
                  <div className="h-full bg-[#1D4ED8] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-10 text-right font-mono text-[#666E80]">{count}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-[#666E80] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reviews or buyer..."
            aria-label="Search customer reviews"
            className="w-full bg-white border border-[#CFD4DC] rounded-md pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <select value={productId} onChange={(e) => setProductId(e.target.value)} className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white">
          <option value="">All products</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={rating} onChange={(e) => setRating(e.target.value)} className="border border-[#CFD4DC] rounded-md px-3 py-2 text-sm bg-white">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
        </select>
        <span className="text-xs text-[#666E80] ml-auto">Customer reviews are read-only for sellers.</span>
      </div>

      {loading ? (
        <LoadingPage />
      ) : error ? (
        <InlineError message={error} onRetry={() => void loadReviews()} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching reviews" description="Verified buyer reviews on your products will appear here." />
      ) : (
        <div className="bg-white border border-[#E4E6EB] rounded-lg divide-y divide-[#E4E6EB]">
          {filtered.map((rev) => (
            <div key={rev.id} className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#111317]">{rev.buyerName}</p>
                  <p className="text-xs text-[#666E80]">
                    <Link to={`/products/${rev.productId}`} className="text-[#1D4ED8] hover:underline">
                      {rev.productName}
                    </Link>{' '}
                    · {formatDate(rev.createdAt)}
                  </p>
                </div>
                <StarRating value={rev.rating} />
              </div>
              <p className="text-sm text-[#4B5262] leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SellerProfilePage() {
  const { user, updateUserState } = useApp();
  const [appSummary, setAppSummary] = useState<SellerApplicationSummary | null>(null);
  const [website, setWebsite] = useState(user?.verification?.website || '');
  const [businessNote, setBusinessNote] = useState(user?.verification?.businessNote || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<SellerApplicationSummary>('/api/seller/application')
      .then((res) => {
        setAppSummary(res);
        if (res.verification?.website) setWebsite((w) => w || res.verification!.website);
        if (res.verification?.businessNote) setBusinessNote((n) => n || res.verification!.businessNote);
      })
      .catch(() => {});
  }, []);

  if (!user) return null;

  const handleRequestVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: typeof user }>('/api/seller/verification', {
        method: 'POST',
        body: { website, businessNote },
      });
      updateUserState(res.user);
      setAppSummary((prev) =>
        prev
          ? { ...prev, verification: res.user.verification || null, isVerifiedSeller: res.user.isVerifiedSeller }
          : prev
      );
      toast.success('Verification request submitted for Admin review.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const application = appSummary?.sellerApplication || user.sellerApplication || null;
  const verification = appSummary?.verification || user.verification || null;
  const safePortfolio = safeExternalHref(application?.portfolioUrl);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 max-w-2xl">
        <p className="text-sm text-[#4B5262]">Update your public creator studio and contact profile.</p>
        <Link to={`/creators/${user.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap">
          View Public Profile
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <ProfileEditor includeSellerFields />

      {/* Seller Application Summary */}
      <section className="bg-white border border-[#E4E6EB] rounded-lg p-6 max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#111317]">Seller Application Record</h2>
          <StatusText status={application?.status || 'approved'} />
        </div>
        {application ? (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-[#666E80]">Applied Store Name</dt>
              <dd className="text-[#111317] font-medium mt-0.5">{application.storeName}</dd>
            </div>
            <div>
              <dt className="text-[#666E80]">Specialty</dt>
              <dd className="text-[#111317] mt-0.5">{application.specialty}</dd>
            </div>
            <div>
              <dt className="text-[#666E80]">Submitted</dt>
              <dd className="font-mono text-[#111317] mt-0.5">{formatDate(application.submittedAt)}</dd>
            </div>
            <div>
              <dt className="text-[#666E80]">Reviewed</dt>
              <dd className="font-mono text-[#111317] mt-0.5">{formatDate(application.reviewedAt)}</dd>
            </div>
            {safePortfolio && (
              <div className="sm:col-span-2">
                <dt className="text-[#666E80]">Portfolio URL</dt>
                <dd className="mt-0.5">
                  <a href={safePortfolio} target="_blank" rel="noopener noreferrer" className="text-[#1D4ED8] hover:underline break-all">
                    {safePortfolio}
                  </a>
                </dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-[#666E80]">Application Summary</dt>
              <dd className="text-[#4B5262] mt-0.5 leading-relaxed">{application.storeDescription}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-xs text-[#4B5262]">
            Your studio account ({user.storeName || user.name}) is active on PixelMart as an approved seller.
          </p>
        )}
      </section>

      {/* Seller Verification Badge */}
      <section className="bg-white border border-[#E4E6EB] rounded-lg p-6 max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BadgeCheck className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-display text-base font-semibold text-[#111317]">Seller Verification Badge</h2>
          </div>
          {user.isVerifiedSeller ? (
            <StatusText status="verified" />
          ) : verification ? (
            <StatusText status={verification.status} />
          ) : null}
        </div>
        {user.isVerifiedSeller ? (
          <p className="text-sm text-[#4B5262]">
            Your studio is verified by Admin and displays the Verified Seller badge across your dashboard, public studio profile, and product listings.
          </p>
        ) : verification?.status === 'pending' ? (
          <p className="text-sm text-[#4B5262]">
            Submitted on {formatDate(verification.submittedAt)}. An administrator is reviewing your studio details. The Verified Seller badge activates automatically once approved.
          </p>
        ) : (
          <form onSubmit={handleRequestVerification} className="space-y-3">
            {verification?.status === 'rejected' && (
              <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-sm px-3 py-2">
                Previous request rejected: {verification.rejectionReason || 'Please provide additional details.'}
              </p>
            )}
            <p className="text-xs text-[#666E80]">
              Submit your official studio website and identity/catalog details to apply for Admin verification.
            </p>
            <input type="url" required value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://yourstudio.com" className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none" />
            <textarea rows={3} required minLength={15} value={businessNote} onChange={(e) => setBusinessNote(e.target.value)} placeholder="Studio registration, published portfolio links, or creator background (15+ chars)..." className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none" />
            <button type="submit" disabled={submitting} className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-60">
              {submitting ? 'Submitting...' : 'Request Verification'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
