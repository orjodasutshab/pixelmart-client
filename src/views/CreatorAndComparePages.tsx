import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Check, Heart, Minus, RefreshCw, Search, Star, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ProductArtwork, UserAvatar } from '../components/ProductArtwork';
import { ProductCard } from '../components/ProductCard';
import { CardGridSkeleton, EmptyState, LoadingPage, StarRating } from '../components/StateViews';
import { useApp } from '../context/AppContext';
import { apiRequest, formatCurrency, formatDate, getEffectivePrice } from '../lib/api';
import type { CreatorSummary, Product, Review } from '../types';

interface CreatorProfilePayload {
  creator: CreatorSummary;
  categories?: Array<{ id: string; name: string; count: number }>;
  products: Product[];
  reviews?: Review[];
}

export function CreatorProfilePage() {
  const { id } = useParams();
  const [data, setData] = useState<CreatorProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [filtering, setFiltering] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sort, setSort] = useState('popular');

  const fetchProfile = useCallback(
    async (opts?: { isFilter?: boolean; signal?: AbortSignal }) => {
      if (!id) return;
      if (opts?.isFilter) setFiltering(true);
      else setLoading(true);
      setError('');
      try {
        const qs = new URLSearchParams();
        if (search.trim()) qs.set('q', search.trim());
        if (selectedCategory !== 'all') qs.set('category', selectedCategory);
        qs.set('sort', sort);
        const res = await apiRequest<CreatorProfilePayload>(
          `/api/creators/${encodeURIComponent(id)}?${qs.toString()}`,
          { signal: opts?.signal }
        );
        setData(res);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Creator not found.');
      } finally {
        if (!opts?.signal?.aborted) {
          setLoading(false);
          setFiltering(false);
        }
      }
    },
    [id, search, selectedCategory, sort]
  );

  useEffect(() => {
    const controller = new AbortController();
    const isInitial = !data || data.creator.id !== id;
    const timer = window.setTimeout(() => {
      void fetchProfile({ isFilter: !isInitial, signal: controller.signal });
    }, isInitial ? 0 : 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, search, selectedCategory, sort]);

  if (loading && !data) return <LoadingPage label="Loading creator studio..." />;
  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-4 pb-16">
        <EmptyState
          title="Creator profile not found"
          description={error || 'This studio is unavailable.'}
          actionLabel={error ? 'Try Again' : 'Explore Products'}
          actionTo={error ? undefined : '/explore'}
          onAction={error ? () => void fetchProfile() : undefined}
        />
      </div>
    );
  }

  const { creator, products, categories = [], reviews = [] } = data;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-12 lg:pt-3 lg:pb-16 space-y-10">
      <div className="bg-white border border-[#E3E6F2] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-[0_8px_22px_-16px_rgba(67,56,202,0.14)]">
        <div className="flex items-start gap-5">
          <UserAvatar src={creator.photo} name={creator.name} size="xl" />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0D14]">
                {creator.storeName}
              </h1>
              {creator.isVerifiedSeller && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
                  <BadgeCheck className="w-4 h-4" />
                  Verified Seller
                </span>
              )}
            </div>
            <p className="text-sm text-[#434B61]">
              By {creator.name} · Joined {formatDate(creator.createdAt)}
            </p>
            <p className="text-sm text-[#434B61] max-w-2xl leading-relaxed pt-1">
              {creator.bio || creator.storeDescription}
            </p>
          </div>
        </div>
        <dl className="flex flex-wrap items-center gap-6 sm:gap-8 border-t md:border-t-0 md:border-l border-[#E3E6F2] pt-4 md:pt-0 md:pl-8 shrink-0 font-mono tabular-nums">
          <div>
            <dt className="text-xs text-[#646D85] font-sans">Assets</dt>
            <dd className="text-xl font-semibold text-[#0A0D14] mt-0.5">{creator.productCount}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#646D85] font-sans">Sales</dt>
            <dd className="text-xl font-semibold text-[#0A0D14] mt-0.5">{creator.totalSales}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#646D85] font-sans">Avg Rating</dt>
            <dd className="text-xl font-semibold text-[#0A0D14] mt-0.5">
              {creator.avgRating > 0 ? creator.avgRating.toFixed(1) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#646D85] font-sans">Reviews</dt>
            <dd className="text-xl font-semibold text-[#0A0D14] mt-0.5">
              {creator.reviewCount ?? reviews.length}
            </dd>
          </div>
        </dl>
      </div>

      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-[#0A0D14]">
            Published Listings ({products.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#646D85] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search studio..."
                aria-label="Search this creator's products"
                className="bg-white border border-[#C9CFE5] rounded-full pl-9 pr-3.5 py-2 text-sm text-[#0A0D14] focus:border-[#5B21F6] focus:outline-none w-48 sm:w-56"
              />
            </div>
            {categories.length > 1 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter studio by category"
                className="bg-white border border-[#C9CFE5] rounded-full px-3.5 py-2 text-sm text-[#0A0D14] focus:border-[#5B21F6] focus:outline-none"
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            )}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort studio products"
              className="bg-white border border-[#C9CFE5] rounded-full px-3.5 py-2 text-sm text-[#0A0D14] focus:border-[#5B21F6] focus:outline-none"
            >
              <option value="popular">Popular</option>
              <option value="recent">Newest</option>
              <option value="rating_desc">Highest Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {filtering ? (
          <CardGridSkeleton count={3} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No matching listings"
            description={
              search || selectedCategory !== 'all'
                ? 'Try clearing your studio search or switching categories.'
                : 'Check back soon for new releases from this studio.'
            }
            actionLabel={search || selectedCategory !== 'all' ? 'Reset Studio Filters' : undefined}
            onAction={
              search || selectedCategory !== 'all'
                ? () => {
                    setSearch('');
                    setSelectedCategory('all');
                  }
                : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {reviews.length > 0 && (
        <section className="pt-8 border-t border-[#E3E6F2]">
          <h2 className="font-display text-2xl font-bold text-[#0A0D14] mb-6">
            Verified Buyer Reviews ({creator.reviewCount ?? reviews.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white border border-[#E3E6F2] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <StarRating value={rev.rating} />
                    <span className="text-xs font-mono text-[#646D85]">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#334155] leading-relaxed">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <div className="pt-3 border-t border-[#F1F2FA] flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[#0A0D14]">{rev.buyerName}</span>
                  <Link
                    to={`/products/${rev.productId}`}
                    className="text-[#5B21F6] font-medium hover:underline truncate max-w-[200px]"
                  >
                    {rev.productName}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function ComparePage() {
  const { compareIds, toggleCompare, clearCompare, addToCart, isWishlisted, toggleWishlist } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadComparison = useCallback(async () => {
    if (compareIds.length === 0) {
      setProducts([]);
      setError('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ products: Product[] }>(
        `/api/products/compare?ids=${encodeURIComponent(compareIds.slice(0, 3).join(','))}`
      );
      setProducts(res.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load product comparison.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [compareIds]);

  useEffect(() => {
    void loadComparison();
  }, [loadComparison]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-12 lg:pt-3 lg:pb-16">
      <div className="pb-6 border-b border-[#E4E6EB] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111317]">
            Compare Products
          </h1>
          <p className="text-sm text-[#4B5262] mt-1">
            Compare price, rating, category, file type, and features across up to three products.
          </p>
        </div>
        <div className="flex items-center gap-4 self-start sm:self-auto">
          <span className="font-mono text-xs font-medium text-[#4B5262] bg-[#F2F3F5] px-2.5 py-1 rounded-md">
            {Math.min(products.length || compareIds.length, 3)} / 3 products selected
          </span>
          {products.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="text-xs font-medium text-[#B91C1C] hover:underline"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingPage label="Loading comparison..." />
      ) : error ? (
        <div className="mt-8 bg-white border border-[#FECACA] rounded-lg p-8 text-center space-y-3">
          <p className="font-display text-sm font-semibold text-[#111317]">Comparison failed to load</p>
          <p className="text-xs text-[#4B5262]">{error}</p>
          <button
            type="button"
            onClick={() => void loadComparison()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No products selected for comparison"
            description="Click the compare icon on any product card, wishlist item, or product detail page to compare up to three items side by side."
            actionLabel="Explore Products"
            actionTo="/explore"
          />
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto bg-white border border-[#E4E6EB] rounded-lg">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E6EB] align-top">
                <th className="w-48 p-5 text-xs font-medium text-[#666E80]">Specification</th>
                {products.map((p) => {
                  const saved = isWishlisted(p.id);
                  return (
                    <th key={p.id} className="p-5 border-l border-[#E4E6EB] font-normal">
                      <div className="flex items-center justify-end gap-1 mb-2">
                        <button
                          type="button"
                          onClick={() => void toggleWishlist(p.id)}
                          aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
                          title={saved ? 'Saved in wishlist' : 'Save to wishlist'}
                          className={`p-1 rounded-sm ${saved ? 'text-[#B91C1C]' : 'text-[#666E80] hover:text-[#111317]'}`}
                        >
                          <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="p-1 text-[#666E80] hover:text-[#111317]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <Link to={`/products/${p.id}`} className="block rounded-md overflow-hidden border border-[#E4E6EB]">
                        <ProductArtwork src={p.thumbnail} alt={p.name} category={p.categoryName} fileType={p.fileType} />
                      </Link>
                      <Link
                        to={`/products/${p.id}`}
                        className="block mt-3 font-display text-base font-semibold text-[#111317] hover:text-[#1D4ED8]"
                      >
                        {p.name}
                      </Link>
                      <Link
                        to={`/creators/${p.sellerId}`}
                        className="inline-block text-xs text-[#666E80] hover:text-[#1D4ED8] mt-0.5"
                      >
                        {p.sellerStoreName}
                      </Link>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB] text-sm">
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Price & Savings</td>
                {products.map((p) => {
                  const hasDiscount = p.discountPrice !== null && p.discountPrice < p.price;
                  const savings = hasDiscount ? p.price - (p.discountPrice as number) : 0;
                  const pct = hasDiscount && p.price > 0 ? Math.round((savings / p.price) * 100) : 0;
                  return (
                    <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB] font-mono tabular-nums font-semibold">
                      {formatCurrency(getEffectivePrice(p.price, p.discountPrice))}
                      {hasDiscount && (
                        <>
                          <span className="ml-2 text-xs text-[#666E80] line-through font-normal">
                            {formatCurrency(p.price)}
                          </span>
                          <span className="ml-2 text-[11px] font-medium text-[#15803D] bg-[#F0FDF4] px-1.5 py-0.5 rounded-sm">
                            -{pct}% (-{formatCurrency(savings)})
                          </span>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Category</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB]">{p.categoryName}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">File Type / Size</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB] font-mono text-xs">
                    {p.fileType} · {p.fileSize}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Rating</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB] font-mono tabular-nums text-xs">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                      {p.ratingAvg > 0 ? `${p.ratingAvg.toFixed(1)} (${p.ratingCount})` : 'New'}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Total Sales</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB] font-mono tabular-nums">{p.totalSales}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Version</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB] font-mono text-xs">v{p.version}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Features & Specs</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB] text-xs space-y-1.5">
                    <div className="flex items-center gap-2 text-[#111317]">
                      {p.hasPrivateFile ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                      )}
                      <span>Private Download Included</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#111317]">
                      {p.sellerVerified ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                      )}
                      <span>Verified Seller</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#111317]">
                      {p.isFeatured ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      ) : (
                        <Minus className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                      )}
                      <span>Featured Release</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#4B5262] font-mono pt-0.5">
                      <span>Release notes: {p.updateNotes?.length ?? 0}</span>
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Tags</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB]">
                    <div className="flex flex-wrap gap-1.5">
                      {p.tags.length > 0 ? (
                        p.tags.map((tag) => (
                          <Link
                            key={tag}
                            to={`/explore?tag=${encodeURIComponent(tag)}`}
                            className="px-2 py-0.5 rounded-full text-[11px] bg-[#F3F4FA] text-[#334155] border border-[#E3E6F2] hover:border-[#5B21F6]"
                          >
                            {tag}
                          </Link>
                        ))
                      ) : (
                        <span className="text-xs text-[#666E80]">—</span>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Summary</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB] text-xs text-[#4B5262] leading-relaxed">
                    {p.shortDescription}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 px-5 text-xs font-medium text-[#666E80] bg-[#FAFAFB]">Action</td>
                {products.map((p) => (
                  <td key={p.id} className="p-4 px-5 border-l border-[#E4E6EB]">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => addToCart(p, true)}
                        className="px-3.5 py-2 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
                      >
                        Add to Cart
                      </button>
                      <Link
                        to={`/products/${p.id}`}
                        className="px-3.5 py-2 text-xs font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
                      >
                        Details
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
