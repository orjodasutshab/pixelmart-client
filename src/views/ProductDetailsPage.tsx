import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Expand,
  GitCompareArrows,
  Heart,
  MessageSquare,
  Pencil,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ProductArtwork, UserAvatar } from '../components/ProductArtwork';
import { ProductCard } from '../components/ProductCard';
import { EmptyState, LoadingPage, StarRating } from '../components/StateViews';
import { StatusText } from '../components/StatusText';
import { useApp } from '../context/AppContext';
import { apiRequest, formatCurrency, formatDate, getEffectivePrice } from '../lib/api';
import type { Product, Review, SimilarProductItem } from '../types';

interface ProductDetailPayload {
  product: Product;
  seller: {
    id: string;
    name: string;
    storeName: string;
    storeDescription: string;
    photo: string;
    bio: string;
    isVerifiedSeller: boolean;
    productCount?: number;
  } | null;
  reviews: Review[];
  related: Product[];
  viewerState: {
    canReview: boolean;
    eligibleOrderId: string | null;
    hasReviewed: boolean;
    hasPurchased: boolean;
  };
}

export function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, addToCart, isWishlisted, toggleWishlist, compareIds, toggleCompare, openAiAssistant } = useApp();

  const [data, setData] = useState<ProductDetailPayload | null>(null);
  const [similarItems, setSimilarItems] = useState<SimilarProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<ProductDetailPayload>(`/api/products/${encodeURIComponent(id)}`);
      setData(res);
      setActiveImage(0);
      setLightboxOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load product.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load, user?.id]);

  // Persist recently viewed approved product into the user's embedded history
  useEffect(() => {
    if (!user || !data || data.product.status !== 'approved') return;
    apiRequest(`/api/auth/recently-viewed/${encodeURIComponent(data.product.id)}`, {
      method: 'POST',
    }).catch(() => {});
  }, [user?.id, data?.product.id, data?.product.status]);

  // Fetch catalog-grounded similar products with match reasons
  useEffect(() => {
    if (!data || data.product.status !== 'approved') {
      setSimilarItems([]);
      return;
    }
    const controller = new AbortController();
    apiRequest<{ items: SimilarProductItem[] }>(
      `/api/products/${encodeURIComponent(data.product.id)}/similar?limit=3`,
      { signal: controller.signal }
    )
      .then((res) => setSimilarItems(res.items || []))
      .catch(() => {
        if (!controller.signal.aborted) setSimilarItems([]);
      });
    return () => controller.abort();
  }, [data?.product.id, data?.product.status]);

  const galleryCount = data
    ? data.product.previewImages.length > 0
      ? data.product.previewImages.length
      : 1
    : 0;

  useEffect(() => {
    if (!lightboxOpen || galleryCount === 0) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowRight' && galleryCount > 1) {
        setActiveImage((i) => (i + 1) % galleryCount);
      } else if (e.key === 'ArrowLeft' && galleryCount > 1) {
        setActiveImage((i) => (i - 1 + galleryCount) % galleryCount);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen, galleryCount]);

  if (loading) return <LoadingPage label="Loading product details..." />;
  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-4 pb-16">
        <EmptyState
          title="Product unavailable"
          description={error || 'This digital product could not be found.'}
          actionLabel={error ? 'Try Again' : 'Explore Products'}
          actionTo={error ? undefined : '/explore'}
          onAction={error ? () => void load() : undefined}
        />
      </div>
    );
  }

  const { product, seller, reviews, related, viewerState } = data;
  const gallery = product.previewImages.length > 0 ? product.previewImages : [product.thumbnail];
  const hasDiscount = product.discountPrice !== null && product.discountPrice < product.price;
  const effectivePrice = getEffectivePrice(product.price, product.discountPrice);
  const isOwner = user?.id === product.sellerId;
  const saved = isWishlisted(product.id);
  const compared = compareIds.includes(product.id);
  const mobileHighlights =
    product.tags.length > 0
      ? [
          ...product.tags.slice(0, 4).map((tag) =>
            tag
              .split(/[-_\s]+/)
              .filter(Boolean)
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(' ')
          ),
          ...(product.tags.length < 4
            ? [`${product.fileType} Package`, 'Instant Download', `Version v${product.version}`, 'Commercial License'].slice(
                0,
                4 - product.tags.length
              )
            : []),
        ]
      : [`${product.fileType} Format`, `${product.fileSize} Download`, `Version v${product.version}`, 'Commercial License'];
  const isTopRated = product.ratingAvg >= 4.5 && reviews.length > 0;

  const handleBuyNow = () => {
    if (!user) {
      navigate('/login', { state: { from: `/products/${product.id}` } });
      return;
    }
    if (isOwner) {
      toast.error('You cannot purchase your own product.');
      return;
    }
    if (user.role === 'admin') {
      toast.error('Use a Buyer account to purchase digital products.');
      return;
    }
    addToCart(product, false);
    navigate('/checkout');
  };

  const handleAddToCart = () => {
    if (isOwner) {
      toast.error('You cannot purchase your own product.');
      return;
    }
    if (user?.role === 'admin') {
      toast.error('Use a Buyer account to purchase digital products.');
      return;
    }
    addToCart(product, true);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 8) {
      toast.error('Please write at least 8 characters.');
      return;
    }
    setSubmittingReview(true);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: { productId: product.id, rating, comment: comment.trim() },
      });
      toast.success('Review published.');
      setComment('');
      setRating(5);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleUpdateReview = async (reviewId: string) => {
    try {
      await apiRequest(`/api/reviews/${reviewId}`, {
        method: 'PATCH',
        body: { rating: editRating, comment: editComment.trim() },
      });
      toast.success('Review updated.');
      setEditingReviewId(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update review.');
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      await apiRequest(`/api/reviews/${reviewId}`, { method: 'DELETE' });
      toast.success('Review deleted.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete review.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-8 lg:pt-3 lg:pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] lg:text-xs text-[#64748B] mb-3.5 lg:mb-6 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-[#111317]">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <Link to="/explore" className="hover:text-[#111317]">Explore</Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <Link to={`/explore?category=${encodeURIComponent(product.categoryId)}`} className="hover:text-[#111317]">
          {product.categoryName}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[#111317] truncate">{product.name}</span>
      </nav>

      {product.status !== 'approved' && (
        <div className="mb-5 lg:mb-6 p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-md flex items-center justify-between gap-4 text-sm text-[#92400E]">
          <span>This listing is currently not public because its status is <strong>{product.status}</strong>.</span>
          <StatusText status={product.status} />
        </div>
      )}

      {/* Mobile-only Product Details Layout matching the reference screenshot */}
      <div className="lg:hidden space-y-5">
        {/* Hero Gallery Card */}
        <div className="relative rounded-[22px] overflow-hidden bg-white border border-white shadow-[0_14px_34px_-16px_rgba(30,27,75,0.22)]">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Open image preview fullscreen"
            className="block w-full text-left focus:outline-none"
          >
            <ProductArtwork
              src={gallery[activeImage] || product.thumbnail}
              alt={product.name}
              category={product.categoryName}
              fileType={product.fileType}
              eager
            />
          </button>

          {/* Top-left green category pill */}
          <Link
            to={`/explore?category=${encodeURIComponent(product.categoryId)}`}
            className="absolute top-3.5 left-3.5 px-3.5 py-1 rounded-full bg-[#10B981] text-white text-[12px] font-semibold shadow-[0_6px_14px_-4px_rgba(16,185,129,0.55)] whitespace-nowrap"
          >
            {product.categoryName}
          </Link>

          {/* Top-right wishlist button */}
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 text-[#334155] flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(15,23,42,0.22)] active:scale-95 transition-transform"
          >
            <Heart className={`w-[18px] h-[18px] ${saved ? 'fill-[#5B21F6] text-[#5B21F6]' : ''}`} />
          </button>

          {/* Carousel Prev/Next controls */}
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActiveImage((i) => (i - 1 + gallery.length) % gallery.length)}
                aria-label="Previous preview image"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#1E293B] flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(15,23,42,0.2)] active:scale-95 transition-transform"
              >
                <ChevronLeft className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setActiveImage((i) => (i + 1) % gallery.length)}
                aria-label="Next preview image"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#1E293B] flex items-center justify-center shadow-[0_6px_16px_-4px_rgba(15,23,42,0.2)] active:scale-95 transition-transform"
              >
                <ChevronRight className="w-[18px] h-[18px]" />
              </button>
            </>
          )}

          {/* Bottom-right counter & expand controls */}
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            {gallery.length > 1 && (
              <span className="px-3 py-1.5 rounded-full bg-[#1E293B]/82 text-white text-[12px] font-mono tabular-nums leading-none">
                {activeImage + 1} / {gallery.length}
              </span>
            )}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Expand preview"
              className="w-9 h-9 rounded-full bg-[#1E293B]/82 text-white flex items-center justify-center active:scale-95 transition-transform"
            >
              <Expand className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Thumbnail Strip */}
        {gallery.length > 1 && (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 -mx-4 px-4">
            {gallery.map((img, idx) => (
              <button
                key={`m-thumb-${img}-${idx}`}
                type="button"
                onClick={() => setActiveImage(idx)}
                aria-label={`View preview ${idx + 1}`}
                className={`w-[92px] h-[66px] shrink-0 rounded-[12px] overflow-hidden border-2 bg-white transition-all ${
                  idx === activeImage
                    ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-sm'
                    : 'border-white/90 shadow-[0_4px_12px_-6px_rgba(30,27,75,0.18)]'
                }`}
              >
                <ProductArtwork src={img} alt={`${product.name} preview ${idx + 1}`} className="!aspect-auto w-full h-full" />
              </button>
            ))}
          </div>
        )}

        {/* Title, Creator, Rating & Price/CTA Row */}
        <div>
          <h1 className="font-display text-[22px] leading-[1.2] font-bold tracking-[-0.02em] text-[#0A0D14]">
            {product.name}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-[#475569]">
            {seller ? (
              <Link
                to={`/creators/${seller.id}`}
                className="inline-flex items-center gap-1 hover:text-[#4F46E5] font-medium"
              >
                <span>by {seller.storeName}</span>
                {seller.isVerifiedSeller && (
                  <BadgeCheck
                    className="w-4 h-4 text-white fill-[#4F46E5] shrink-0"
                    aria-label="Verified seller"
                  />
                )}
              </Link>
            ) : (
              <span>{product.categoryName}</span>
            )}
            <span className="text-[#CBD5E1]" aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : 'New'}
              </span>
              <span className="text-[#64748B]">
                ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
              </span>
            </span>
            {isTopRated ? (
              <>
                <span className="text-[#CBD5E1]" aria-hidden="true">•</span>
                <span className="font-semibold text-[#D97706]">Top Rated</span>
              </>
            ) : product.totalSales > 0 ? (
              <>
                <span className="text-[#CBD5E1]" aria-hidden="true">•</span>
                <span className="tabular-nums text-[#64748B]">{product.totalSales} sales</span>
              </>
            ) : null}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5 tabular-nums">
              <span className="font-display text-[32px] leading-none font-bold text-[#4353E8]">
                {formatCurrency(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="text-[15px] text-[#64748B] line-through">
                  {formatCurrency(product.price)}
                </span>
              )}
            </div>
            {product.status === 'approved' ? (
              <button
                type="button"
                onClick={handleBuyNow}
                className="px-6 py-2.5 rounded-[12px] bg-[#4353E8] hover:bg-[#3746D6] text-white text-[14.5px] font-semibold shadow-[0_10px_22px_-8px_rgba(67,83,232,0.58)] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                {user ? 'Buy Now' : 'Login to Buy'}
              </button>
            ) : (
              <span className="text-xs font-medium text-[#92400E]">Pending approval</span>
            )}
          </div>
        </div>

        {/* Overview & Highlights */}
        <div className="pt-4 border-t border-[#E2E8F0]/90">
          <h2 className="font-display text-[17.5px] font-bold text-[#0A0D14] flex items-center gap-2">
            <Code2 className="w-5 h-5 text-[#475569] shrink-0" aria-hidden="true" />
            <span>Overview</span>
          </h2>
          <p className="mt-2.5 text-[14px] leading-[1.58] text-[#1E293B] whitespace-pre-line">
            {product.fullDescription}
          </p>
          <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2">
            {mobileHighlights.map((item) => (
              <div key={item} className="flex items-center gap-1.5 text-[13px] text-[#334155] min-w-0">
                <Check className="w-4 h-4 text-[#4353E8] shrink-0" aria-hidden="true" />
                <span className="truncate">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Secondary actions on mobile (Add to Cart, Wishlist, Compare) */}
        <div className="flex flex-col gap-2.5 pt-1">
          {product.status === 'approved' && (
            <button
              type="button"
              onClick={handleAddToCart}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0F172A] rounded-[12px] active:scale-[0.99] transition-transform"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-[12px] border transition-colors ${
                saved
                  ? 'border-[#4353E8] bg-[#EEF2FF] text-[#4353E8]'
                  : 'border-[#DCE2F0] bg-white text-[#334155]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
              {saved ? 'Saved' : 'Wishlist'}
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-[12px] border transition-colors ${
                compared
                  ? 'border-[#4353E8] bg-[#EEF2FF] text-[#4353E8]'
                  : 'border-[#DCE2F0] bg-white text-[#334155]'
              }`}
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              {compared ? 'Comparing' : 'Compare'}
            </button>
          </div>
        </div>

        {/* Specs & Seller Card on Mobile */}
        <div className="bg-white border border-white/95 rounded-[20px] p-4 shadow-[0_12px_28px_-16px_rgba(79,70,229,0.18)] space-y-4">
          <dl className="grid grid-cols-2 gap-y-2.5 text-xs">
            <dt className="text-[#64748B]">File Format</dt>
            <dd className="text-right font-mono text-[#0F172A]">{product.fileType}</dd>
            <dt className="text-[#64748B]">File Size</dt>
            <dd className="text-right font-mono tabular-nums text-[#0F172A]">{product.fileSize}</dd>
            <dt className="text-[#64748B]">Current Version</dt>
            <dd className="text-right font-mono text-[#0F172A]">v{product.version}</dd>
            <dt className="text-[#64748B]">Last Updated</dt>
            <dd className="text-right font-mono text-[#0F172A]">{formatDate(product.updatedAt)}</dd>
            <dt className="text-[#64748B]">License</dt>
            <dd className="text-right text-[#0F172A]">Standard Commercial</dd>
          </dl>

          <div className="pt-3 border-t border-[#EEF2F6] flex items-center gap-2 text-xs text-[#475569]">
            <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" />
            <span>Private server-verified download unlocked immediately after payment.</span>
          </div>

          {seller && (
            <div className="pt-3 border-t border-[#EEF2F6] flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar src={seller.photo} name={seller.name} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/creators/${seller.id}`}
                      className="text-sm font-semibold text-[#0F172A] truncate"
                    >
                      {seller.name}
                    </Link>
                    {seller.isVerifiedSeller && (
                      <BadgeCheck className="w-3.5 h-3.5 text-white fill-[#4F46E5] shrink-0" aria-label="Verified seller" />
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] truncate">{seller.storeName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {user?.id !== seller.id && user?.role !== 'admin' && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user) {
                        navigate('/login', { state: { from: `/products/${product.id}` } });
                        return;
                      }
                      try {
                        const res = await apiRequest<{ conversation: { id: string } }>(
                          '/api/messages/conversations',
                          {
                            method: 'POST',
                            body: { sellerId: seller.id, productId: product.id },
                          }
                        );
                        const base =
                          user.role === 'seller'
                            ? '/dashboard/seller/messages'
                            : '/dashboard/buyer/messages';
                        navigate(`${base}?c=${encodeURIComponent(res.conversation.id)}`);
                      } catch (err) {
                        toast.error(
                          err instanceof Error ? err.message : 'Unable to start conversation.'
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#5B21F6] bg-[#EEF0FF] border border-[#C7D2FE] rounded-full whitespace-nowrap"
                  >
                    <MessageSquare className="w-3 h-3" />
                    Message
                  </button>
                )}
                <Link
                  to={`/creators/${seller.id}`}
                  className="text-xs font-semibold text-[#4353E8] hover:underline whitespace-nowrap"
                >
                  View Studio
                </Link>
              </div>
            </div>
          )}
        </div>

        {product.updateNotes.length > 0 && (
          <div className="pt-2 border-t border-[#E2E8F0]/80">
            <h3 className="font-display text-base font-semibold text-[#0A0D14] mb-3">
              Release History
            </h3>
            <ul className="space-y-3">
              {product.updateNotes.map((entry, idx) => (
                <li key={`m-note-${idx}`} className="text-sm">
                  <div className="flex items-center gap-2 font-mono text-xs text-[#0A0D14]">
                    <span className="font-semibold">v{entry.version}</span>
                    <span className="text-[#64748B]">· {formatDate(entry.updatedAt)}</span>
                  </div>
                  <p className="text-[#475569] mt-1">{entry.note}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Desktop Main split: Gallery + Contiguous Sticky Purchase Module — untouched */}
      <div className="hidden lg:grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="group relative border border-[#E4E6EB] rounded-lg overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Open image preview fullscreen"
              className="block w-full text-left focus:outline-none"
            >
              <ProductArtwork
                src={gallery[activeImage] || product.thumbnail}
                alt={product.name}
                category={product.categoryName}
                fileType={product.fileType}
                eager
              />
            </button>
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImage((i) => (i - 1 + gallery.length) % gallery.length)}
                  aria-label="Previous preview image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 border border-[#E4E6EB] text-[#111317] flex items-center justify-center shadow-sm hover:bg-white transition-opacity"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImage((i) => (i + 1) % gallery.length)}
                  aria-label="Next preview image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 border border-[#E4E6EB] text-[#111317] flex items-center justify-center shadow-sm hover:bg-white transition-opacity"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              {gallery.length > 1 && (
                <span className="px-2.5 py-1 rounded-full bg-[#0A0D14]/75 text-white text-[11px] font-mono tabular-nums">
                  {activeImage + 1} / {gallery.length}
                </span>
              )}
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Expand preview"
                className="w-8 h-8 rounded-full bg-[#0A0D14]/75 text-white flex items-center justify-center hover:bg-[#0A0D14] transition-colors"
              >
                <Expand className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  aria-label={`View preview ${idx + 1}`}
                  className={`rounded-md overflow-hidden border transition-colors ${
                    idx === activeImage ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20' : 'border-[#E4E6EB] hover:border-[#111317]'
                  }`}
                >
                  <ProductArtwork src={img} alt={`${product.name} preview ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}

          {/* Description */}
          <div className="pt-8 border-t border-[#E4E6EB] space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#111317]">Overview</h2>
              <p className="mt-3 text-[15px] text-[#4B5262] leading-relaxed whitespace-pre-line">
                {product.fullDescription}
              </p>
            </div>

            {product.tags.length > 0 && (
              <div className="pt-5 border-t border-[#E4E6EB]">
                <h3 className="text-xs font-medium text-[#666E80] mb-2.5">Tags</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {product.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/explore?tag=${encodeURIComponent(tag)}`}
                      className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#F3F4FA] text-[#334155] border border-[#E3E6F2] hover:border-[#5B21F6] hover:text-[#5B21F6] transition-colors"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {product.updateNotes.length > 0 && (
              <div className="pt-5 border-t border-[#E4E6EB]">
                <h3 className="font-display text-base font-semibold text-[#111317] mb-3">
                  Release History
                </h3>
                <ul className="space-y-3">
                  {product.updateNotes.map((entry, idx) => (
                    <li key={idx} className="text-sm">
                      <div className="flex items-center gap-2 font-mono text-xs text-[#111317]">
                        <span className="font-medium">v{entry.version}</span>
                        <span className="text-[#666E80]">· {formatDate(entry.updatedAt)}</span>
                      </div>
                      <p className="text-[#4B5262] mt-1">{entry.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Purchase Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-6">
          <div>
            <p className="text-xs text-[#666E80]">
              {product.categoryName} · {product.fileType} · v{product.version}
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#111317] leading-tight">
              {product.name}
            </h1>
            <p className="mt-2.5 text-sm text-[#4B5262] leading-relaxed">
              {product.shortDescription}
            </p>
            <div className="mt-3.5 flex items-center gap-3 text-xs text-[#4B5262]">
              <StarRating value={product.ratingAvg} />
              <span className="font-mono tabular-nums text-[#111317]">
                {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : 'No ratings'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{reviews.length} verified {reviews.length === 1 ? 'review' : 'reviews'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{product.totalSales} sales</span>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E4E6EB] flex items-baseline gap-3 font-mono tabular-nums">
            <span className="text-3xl font-semibold text-[#111317]">
              {formatCurrency(effectivePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-base text-[#666E80] line-through">
                  {formatCurrency(product.price)}
                </span>
                <span className="text-xs font-medium text-[#15803D]">
                  Save {formatCurrency(product.price - product.discountPrice!)}
                </span>
              </>
            )}
          </div>

          <div className="space-y-2.5">
            {product.status === 'approved' ? (
              <>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full py-3 px-4 text-sm font-medium text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors"
                >
                  {user ? 'Buy Now' : 'Login to Purchase'}
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#262B36] transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add to Cart
                </button>
              </>
            ) : (
              <p className="text-xs text-[#666E80]">Purchasing is disabled until this product is approved.</p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md border transition-colors ${
                  saved
                    ? 'border-[#111317] bg-[#F2F3F5] text-[#111317]'
                    : 'border-[#CFD4DC] text-[#4B5262] hover:text-[#111317] hover:border-[#111317]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                {saved ? 'Saved' : 'Wishlist'}
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md border transition-colors ${
                  compared
                    ? 'border-[#1D4ED8] bg-[#EFF4FF] text-[#1D4ED8]'
                    : 'border-[#CFD4DC] text-[#4B5262] hover:text-[#111317] hover:border-[#111317]'
                }`}
              >
                <GitCompareArrows className="w-3.5 h-3.5" />
                {compared ? 'Comparing' : 'Compare'}
              </button>
            </div>
          </div>

          <dl className="pt-5 border-t border-[#E4E6EB] grid grid-cols-2 gap-y-3 text-xs">
            <dt className="text-[#666E80]">File Format</dt>
            <dd className="text-right font-mono text-[#111317]">{product.fileType}</dd>
            <dt className="text-[#666E80]">File Size</dt>
            <dd className="text-right font-mono tabular-nums text-[#111317]">{product.fileSize}</dd>
            {product.originalFileName && (
              <>
                <dt className="text-[#666E80]">Package File</dt>
                <dd className="text-right font-mono text-[#111317] truncate" title={product.originalFileName}>
                  {product.originalFileName}
                </dd>
              </>
            )}
            <dt className="text-[#666E80]">Current Version</dt>
            <dd className="text-right font-mono text-[#111317]">v{product.version}</dd>
            <dt className="text-[#666E80]">Last Updated</dt>
            <dd className="text-right font-mono text-[#111317]">{formatDate(product.updatedAt)}</dd>
            <dt className="text-[#666E80]">License</dt>
            <dd className="text-right text-[#111317]">Standard Commercial</dd>
          </dl>

          <div className="pt-4 border-t border-[#E4E6EB] flex items-center gap-2 text-xs text-[#4B5262]">
            <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" />
            <span>Private server-verified download unlocked immediately after payment.</span>
          </div>

          {seller && (
            <div className="pt-5 border-t border-[#E4E6EB] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar src={seller.photo} name={seller.name} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/creators/${seller.id}`}
                      className="text-sm font-semibold text-[#111317] hover:text-[#1D4ED8] truncate"
                    >
                      {seller.name}
                    </Link>
                    {seller.isVerifiedSeller && (
                      <BadgeCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-label="Verified seller" />
                    )}
                  </div>
                  <p className="text-xs text-[#666E80] truncate">
                    {seller.storeName}
                    {typeof seller.productCount === 'number' && seller.productCount > 0
                      ? ` · ${seller.productCount} ${seller.productCount === 1 ? 'listing' : 'listings'}`
                      : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {user?.id !== seller.id && user?.role !== 'admin' && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user) {
                        navigate('/login', { state: { from: `/products/${product.id}` } });
                        return;
                      }
                      try {
                        const res = await apiRequest<{ conversation: { id: string } }>(
                          '/api/messages/conversations',
                          {
                            method: 'POST',
                            body: { sellerId: seller.id, productId: product.id },
                          }
                        );
                        const base =
                          user.role === 'seller'
                            ? '/dashboard/seller/messages'
                            : '/dashboard/buyer/messages';
                        navigate(`${base}?c=${encodeURIComponent(res.conversation.id)}`);
                      } catch (err) {
                        toast.error(
                          err instanceof Error ? err.message : 'Unable to start conversation.'
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#5B21F6] bg-[#EEF0FF] border border-[#C7D2FE] rounded-full hover:bg-[#E0E7FF] transition-colors whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message Seller
                  </button>
                )}
                <Link
                  to={`/creators/${seller.id}`}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
                >
                  View Studio
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Verified Customer Reviews */}
      <section className="mt-16 pt-12 border-t border-[#E4E6EB]" id="reviews">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#111317]">
              Customer Reviews
            </h2>
            <p className="text-sm text-[#4B5262] leading-relaxed">
              Only verified buyers who purchased this product can publish a review. Each eligible buyer may post one review and edit or delete it at any time.
            </p>
            <div className="pt-3 flex items-baseline gap-3">
              <span className="font-display text-4xl font-bold tabular-nums text-[#111317]">
                {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : '—'}
              </span>
              <div>
                <StarRating value={product.ratingAvg} />
                <p className="text-xs text-[#666E80] mt-1">{reviews.length} verified reviews</p>
              </div>
            </div>

            {viewerState.canReview && (
              <form
                onSubmit={handleReviewSubmit}
                className="mt-6 bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-4"
              >
                <h3 className="font-display text-sm font-semibold text-[#111317]">
                  Write Your Review
                </h3>
                <div>
                  <label className="block text-xs text-[#666E80] mb-1.5">Your Rating</label>
                  <StarRating value={rating} onChange={setRating} size="md" />
                </div>
                <div>
                  <label htmlFor="review-comment" className="block text-xs text-[#666E80] mb-1.5">
                    Comment
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how this asset performed in your project..."
                    className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-8">
            {reviews.length === 0 ? (
              <EmptyState
                title="No reviews yet"
                description="Verified buyers can leave the first review after completing checkout."
              />
            ) : (
              <div className="divide-y divide-[#E4E6EB] border-t border-b border-[#E4E6EB]">
                {reviews.map((rev) => {
                  const isMine = user?.id === rev.buyerId;
                  const editing = editingReviewId === rev.id;
                  return (
                    <article key={rev.id} className="py-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <UserAvatar src={rev.buyerPhoto} name={rev.buyerName} size="sm" />
                          <div>
                            <p className="text-sm font-semibold text-[#111317]">{rev.buyerName}</p>
                            <p className="text-xs text-[#666E80]">
                              Verified purchase · {formatDate(rev.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {!editing && <StarRating value={rev.rating} />}
                          {isMine && !editing && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReviewId(rev.id);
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
                                onClick={() => void handleDeleteReview(rev.id)}
                                aria-label="Delete review"
                                className="p-1.5 text-[#4B5262] hover:text-[#B91C1C]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {editing ? (
                        <div className="mt-4 space-y-3 pl-11">
                          <StarRating value={editRating} onChange={setEditRating} size="md" />
                          <textarea
                            rows={3}
                            value={editComment}
                            onChange={(e) => setEditComment(e.target.value)}
                            className="w-full border border-[#CFD4DC] rounded-md px-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleUpdateReview(rev.id)}
                              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8]"
                            >
                              Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingReviewId(null)}
                              className="px-3.5 py-1.5 text-xs font-medium text-[#4B5262] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-3 pl-11 text-sm text-[#4B5262] leading-relaxed">
                          {rev.comment}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Similar & Related Products */}
      {(similarItems.length > 0 || related.length > 0) && (
        <section className="mt-16 pt-12 border-t border-[#E4E6EB]">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#111317]">
                Similar &amp; Related Products
              </h2>
              <p className="text-sm text-[#4B5262] mt-1">
                Matched by category, shared tags, file format, and price range across approved releases.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  openAiAssistant(
                    `Find approved alternatives similar to "${product.name}" in ${product.categoryName}`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#5B21F6] bg-[#EEF0FF] border border-[#C7D2FE] rounded-full hover:bg-[#E0E7FF] transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Ask AI for alternatives
              </button>
              <Link
                to={`/explore?category=${encodeURIComponent(product.categoryId)}`}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                Browse {product.categoryName}
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similarItems.length > 0
              ? similarItems.map(({ product: item, reasons }) => (
                  <div key={item.id} className="flex flex-col h-full">
                    <ProductCard product={item} />
                    {reasons.length > 0 && (
                      <p className="mt-2 px-1 text-xs text-[#646D85] line-clamp-1">
                        {reasons.join(' · ')}
                      </p>
                    )}
                  </div>
                ))
              : related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      )}

      {/* Preview Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} preview gallery`}
          className="fixed inset-0 z-50 bg-[#0A0D14]/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImage((i) => (i - 1 + gallery.length) % gallery.length);
                }}
                aria-label="Previous image"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImage((i) => (i + 1) % gallery.length);
                }}
                aria-label="Next image"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 text-white hover:bg-white/25 flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl w-full rounded-xl overflow-hidden bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ProductArtwork
              src={gallery[activeImage] || product.thumbnail}
              alt={`${product.name} preview ${activeImage + 1}`}
              category={product.categoryName}
              fileType={product.fileType}
              eager
            />
            {gallery.length > 1 && (
              <div className="px-4 py-2.5 bg-[#0A0D14] text-white flex items-center justify-between text-xs font-mono">
                <span className="truncate">{product.name}</span>
                <span className="tabular-nums shrink-0 ml-4">
                  {activeImage + 1} / {gallery.length}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
