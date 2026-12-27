import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Code2,
  Flame,
  GitCompareArrows,
  Globe,
  Heart,
  Layers,
  LayoutGrid,
  Monitor,
  PenTool,
  Star,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/api';
import type { Product } from '../types';
import { ProductArtwork } from './ProductArtwork';

function getCategoryStyle(categoryId: string, categoryName: string) {
  const key = `${categoryId} ${categoryName}`.toLowerCase();
  if (key.includes('ebook') || key.includes('e-book') || key.includes('guide')) {
    return {
      icon: BookOpen,
      className: 'bg-gradient-to-r from-[#2563EB]/90 to-[#7C3AED]/90',
    };
  }
  if (key.includes('presentation') || key.includes('deck')) {
    return {
      icon: Monitor,
      className: 'bg-gradient-to-r from-[#4F46E5]/90 to-[#9333EA]/90',
    };
  }
  if (key.includes('graphic') || key.includes('icon')) {
    return {
      icon: PenTool,
      className: 'bg-gradient-to-r from-[#3B82F6]/90 to-[#6366F1]/90',
    };
  }
  if (key.includes('code') || key.includes('starter') || key.includes('script')) {
    return {
      icon: Code2,
      className: 'bg-gradient-to-r from-[#10B981]/90 to-[#059669]/90',
    };
  }
  if (key.includes('template') || key.includes('website')) {
    return {
      icon: Globe,
      className: 'bg-gradient-to-r from-[#2563EB]/90 to-[#0EA5E9]/90',
    };
  }
  if (key.includes('ui') || key.includes('kit')) {
    return {
      icon: LayoutGrid,
      className: 'bg-gradient-to-r from-[#7C3AED]/90 to-[#4F46E5]/90',
    };
  }
  return {
    icon: Layers,
    className: 'bg-gradient-to-r from-[#5B21F6]/90 to-[#2563EB]/90',
  };
}

function getHighlightMeta(product: Product, hasDiscount: boolean): { label: string; colorClass: string } {
  if (product.ratingAvg >= 4.8 && product.ratingCount > 0) {
    return { label: 'Top Rated', colorClass: 'text-[#B91C1C]' };
  }
  if (product.totalSales >= 80) {
    return { label: 'Trending', colorClass: 'text-[#C2410C]' };
  }
  if (hasDiscount || product.totalSales >= 40) {
    return { label: 'Hot', colorClass: 'text-[#B91C1C]' };
  }
  return { label: 'New', colorClass: 'text-[#4F46E5]' };
}

function getShortBadge(categoryName: string): string {
  const key = categoryName.toLowerCase();
  if (key.includes('book') || key.includes('guide')) return 'Book';
  if (key.includes('presentation') || key.includes('deck')) return 'Deck';
  if (key.includes('graphic') || key.includes('icon')) return 'Icons';
  if (key.includes('code') || key.includes('starter')) return 'Code';
  if (key.includes('web') || key.includes('template')) return 'Web';
  if (key.includes('ui') || key.includes('kit')) return 'UI Kit';
  return categoryName.split(' ')[0] || 'Asset';
}

export function ProductCard({
  product,
  eager = false,
  compactMobile = false,
}: {
  product: Product;
  eager?: boolean;
  compactMobile?: boolean;
}) {
  const { isWishlisted, toggleWishlist, compareIds, toggleCompare } = useApp();
  const saved = isWishlisted(product.id);
  const compared = compareIds.includes(product.id);
  const hasDiscount = product.discountPrice !== null && product.discountPrice < product.price;
  const categoryMeta = getCategoryStyle(product.categoryId, product.categoryName);
  const CategoryIcon = categoryMeta.icon;
  const highlight = getHighlightMeta(product, hasDiscount);
  const reviewLabel =
    product.ratingCount > 0
      ? `(${product.ratingCount} ${product.ratingCount === 1 ? 'review' : 'reviews'})`
      : '(new)';
  const shortReviewLabel = product.ratingCount > 0 ? `(${product.ratingCount})` : '(new)';
  const shortBadge = getShortBadge(product.categoryName);

  return (
    <article
      className={`group flex flex-col h-full transition-all duration-200 ${
        compactMobile
          ? 'bg-white rounded-[10px] overflow-hidden shadow-[0_1px_5px_rgba(30,27,75,0.07)] sm:rounded-[24px] sm:p-2.5 sm:overflow-visible sm:border-[1.5px] sm:border-[#E2E8F8]/95 sm:shadow-[0_10px_24px_-14px_rgba(67,56,202,0.2)] sm:hover:border-[#A5B4FC]/95 sm:hover:shadow-[0_16px_32px_-14px_rgba(91,33,246,0.26)] sm:hover:-translate-y-1'
          : 'pm-product-card rounded-[24px] p-2.5 hover:-translate-y-1'
      }`}
    >
      {/* Artwork container (flush edge-to-edge square on mobile compact mode, inset rounded on desktop) */}
      <div
        className={`relative overflow-hidden bg-[#F1F2FA] ${
          compactMobile ? 'rounded-none sm:rounded-[16px]' : 'rounded-[16px]'
        }`}
      >
        <Link to={`/products/${product.id}`} className="block focus:outline-none">
          <ProductArtwork
            src={product.thumbnail}
            alt={product.name}
            category={product.categoryName}
            fileType={product.fileType}
            eager={eager}
            className={compactMobile ? 'aspect-square sm:aspect-[4/3]' : ''}
          />
        </Link>

        {/* Top-left gradient category pill (desktop only in compactMobile mode) */}
        <Link
          to={`/explore?category=${encodeURIComponent(product.categoryId)}`}
          className={`${
            compactMobile ? 'hidden sm:inline-flex' : 'inline-flex'
          } absolute top-2.5 left-2.5 items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold text-white shadow-sm border border-white/25 whitespace-nowrap max-w-[68%] truncate ${categoryMeta.className}`}
        >
          <CategoryIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{product.categoryName}</span>
        </Link>

        {/* Top-right circular compare (hover) & wishlist (always visible) */}
        <div
          className={`absolute flex items-center gap-1.5 ${
            compactMobile ? 'top-2 right-2 sm:top-2.5 sm:right-2.5' : 'top-2.5 right-2.5'
          }`}
        >
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            aria-label={compared ? `Remove ${product.name} from comparison` : `Compare ${product.name}`}
            className={`${compactMobile ? 'hidden sm:flex' : 'flex'} w-8 h-8 rounded-full items-center justify-center border-2 transition-opacity ${
              compared
                ? 'bg-[#2563EB] border-white text-white opacity-100'
                : 'bg-[#1E1B4B]/75 border-white/90 text-white hover:bg-[#2563EB] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`${
              compactMobile ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-8 h-8'
            } rounded-full flex items-center justify-center border-2 transition-colors ${
              saved
                ? 'pm-gradient-bg border-white text-white shadow-sm'
                : 'bg-[#1E1B4B]/65 border-white/90 text-white hover:bg-[#5B21F6]'
            }`}
          >
            <Heart
              className={`${compactMobile ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-4 h-4'} ${saved ? 'fill-current' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Compact mobile card body matching reference screenshot */}
      {compactMobile && (
        <Link
          to={`/products/${product.id}`}
          className="sm:hidden p-2.5 flex flex-col flex-1 focus:outline-none"
        >
          <p className="text-[13px] font-medium leading-[1.35] text-[#0F172A] line-clamp-2">
            <span className="inline-flex items-center px-1.5 py-[1px] mr-1.5 rounded-[4px] bg-[#5B21F6] text-white text-[9.5px] font-bold leading-[1.3] align-middle uppercase tracking-tight">
              {shortBadge}
            </span>
            {product.name}
          </p>

          <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums whitespace-nowrap">
            <span className="text-[16px] font-bold text-[#5B21F6] leading-none">
              {formatCurrency(hasDiscount ? product.discountPrice! : product.price)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] font-medium text-[#94A3B8] line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <div className="mt-auto pt-1.5 flex items-center gap-1 text-[11px]">
            <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span className="font-medium text-[#0F172A] tabular-nums">
              {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : 'New'}
            </span>
            <span className="text-[#64748B] tabular-nums">{shortReviewLabel}</span>
          </div>
        </Link>
      )}

      {/* Standard / Desktop Card Body */}
      <div
        className={`${
          compactMobile ? 'hidden sm:flex' : 'flex'
        } px-2.5 pt-3.5 pb-2 flex-col flex-1`}
      >
        {/* Rating, review count & crimson/orange flame tag */}
        <div className="flex items-center gap-2 text-xs text-[#646D85] min-w-0">
          <span className="inline-flex items-center gap-1 font-bold text-[#0A0D14] font-mono tabular-nums shrink-0">
            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
            {product.ratingAvg > 0 ? product.ratingAvg.toFixed(1) : 'New'}
          </span>
          <span className="truncate">{reviewLabel}</span>
          <span className="text-[#CBD5E1] shrink-0" aria-hidden="true">|</span>
          <span className={`inline-flex items-center gap-1 font-semibold shrink-0 ${highlight.colorClass}`}>
            <Flame className="w-3.5 h-3.5 text-[#EF4444] fill-[#FB923C]" aria-hidden="true" />
            {highlight.label}
          </span>
        </div>

        {/* Title */}
        <Link
          to={`/products/${product.id}`}
          className="mt-2 font-display text-[17px] font-bold text-[#0A0D14] hover:text-[#5B21F6] transition-colors line-clamp-1 leading-snug"
        >
          {product.name}
        </Link>

        {/* Creator row */}
        <div className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[#434B61] min-w-0">
          <User className="w-3.5 h-3.5 text-[#646D85] shrink-0" aria-hidden="true" />
          <Link
            to={`/creators/${product.sellerId}`}
            className="hover:text-[#5B21F6] hover:underline truncate"
          >
            {product.sellerStoreName || product.sellerName}
          </Link>
          {product.sellerVerified && (
            <BadgeCheck
              className="w-4 h-4 text-white fill-[#2563EB] shrink-0"
              aria-label="Verified seller"
            />
          )}
        </div>

        {/* Price & vibrant gradient View Details pill */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-3 min-[520px]:max-sm:gap-2">
          <div className="flex items-baseline gap-2 min-[520px]:max-sm:gap-1.5 font-display tabular-nums whitespace-nowrap">
            <span className="text-[25px] min-[520px]:max-sm:text-[19px] font-bold pm-gradient-text leading-none">
              {formatCurrency(hasDiscount ? product.discountPrice! : product.price)}
            </span>
            {hasDiscount && (
              <span className="text-sm min-[520px]:max-sm:text-[11px] font-medium text-[#646D85] line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>
          <Link
            to={`/products/${product.id}`}
            className="pm-details-pill inline-flex items-center gap-1.5 min-[520px]:max-sm:gap-1 px-4 sm:px-5 min-[520px]:max-sm:px-3 py-2.5 min-[520px]:max-sm:py-2 text-xs min-[520px]:max-sm:text-[11px] font-semibold text-white rounded-full transition-all hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5 min-[520px]:max-sm:w-3 min-[520px]:max-sm:h-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
