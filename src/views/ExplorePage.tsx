import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutGrid,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { SearchBar } from '../components/SearchBar';
import { EmptyState } from '../components/StateViews';
import { useApp } from '../context/AppContext';
import { apiRequest, formatCurrency, getEffectivePrice } from '../lib/api';
import type { Category, CategorySuggestionItem, PaginatedProducts } from '../types';

const PRICE_PRESETS = [
  { label: 'Under $25', min: '', max: '25' },
  { label: '$25 – $50', min: '25', max: '50' },
  { label: '$50+', min: '50', max: '' },
];

const SORT_OPTIONS = [
  { value: 'popular', label: 'Best Selling / Popular', shortLabel: 'Best Selling' },
  { value: 'recent', label: 'Recently Added', shortLabel: 'Recently Added' },
  { value: 'rating_desc', label: 'Highest Rated', shortLabel: 'Highest Rated' },
  { value: 'price_asc', label: 'Price: Low to High', shortLabel: 'Price: Low–High' },
  { value: 'price_desc', label: 'Price: High to Low', shortLabel: 'Price: High–Low' },
];

const PAGE_SIZE_OPTIONS = [6, 12, 24];

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { setAiOpen, openAiAssistant } = useApp();

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const tag = searchParams.get('tag') || '';
  const featured = searchParams.get('featured') === 'true' || searchParams.get('featured') === '1';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const rating = searchParams.get('rating') || '';
  const fileType = searchParams.get('fileType') || 'all';
  const sort = searchParams.get('sort') || 'popular';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSizeRaw = Number(searchParams.get('pageSize')) || 6;
  const pageSize = [6, 12, 24].includes(pageSizeRaw) ? pageSizeRaw : 6;

  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<PaginatedProducts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);
  const [pageSizeMenuOpen, setPageSizeMenuOpen] = useState(false);
  const pageSizeMenuRef = useRef<HTMLDivElement | null>(null);
  const [catSuggestions, setCatSuggestions] = useState<CategorySuggestionItem[]>([]);

  const activeSortOption = SORT_OPTIONS.find((opt) => opt.value === sort) || SORT_OPTIONS[0];

  useEffect(() => {
    if (!sortMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [sortMenuOpen]);

  useEffect(() => {
    if (!pageSizeMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (pageSizeMenuRef.current && !pageSizeMenuRef.current.contains(e.target as Node)) {
        setPageSizeMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPageSizeMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [pageSizeMenuOpen]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [mobileFiltersOpen]);

  const [minDraft, setMinDraft] = useState(minPrice);
  const [maxDraft, setMaxDraft] = useState(maxPrice);
  const [priceError, setPriceError] = useState('');

  const isNaturalLanguageQuery = useMemo(() => {
    const trimmed = q.trim();
    if (!trimmed) return false;
    const words = trimmed.split(/\s+/).length;
    return words >= 5 || /under\s+\$?\d+|i\s+need|looking\s+for|recommend|best\s+for|with\s+\w+\s+and/i.test(trimmed);
  }, [q]);

  useEffect(() => {
    setMinDraft(minPrice);
    setMaxDraft(maxPrice);
    setPriceError('');
  }, [minPrice, maxPrice]);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!category || category === 'all') {
      setCatSuggestions([]);
      return;
    }
    const controller = new AbortController();
    apiRequest<{ items: CategorySuggestionItem[] }>(
      `/api/discovery/category-suggestions?category=${encodeURIComponent(category)}&limit=3`,
      { signal: controller.signal }
    )
      .then((res) => setCatSuggestions(res.items || []))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setCatSuggestions([]);
      });
    return () => controller.abort();
  }, [category]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (category && category !== 'all') qs.set('category', category);
    if (tag) qs.set('tag', tag);
    if (featured) qs.set('featured', 'true');
    if (minPrice) qs.set('minPrice', minPrice);
    if (maxPrice) qs.set('maxPrice', maxPrice);
    if (rating) qs.set('rating', rating);
    if (fileType && fileType !== 'all') qs.set('fileType', fileType);
    qs.set('sort', sort);
    qs.set('page', String(page));
    qs.set('pageSize', String(pageSize));

    apiRequest<PaginatedProducts>(`/api/products?${qs.toString()}`, { signal: controller.signal })
      .then((res) => setResult(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to fetch products.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, category, tag, featured, minPrice, maxPrice, rating, fileType, sort, page, pageSize, retryTick]);

  const updateParam = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [k, v] of Object.entries(updates)) {
        if (!v || v === 'all') next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.set('page', '1');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const resetAll = () => {
    setSearchParams(new URLSearchParams());
    setPriceError('');
  };

  const applyPriceFilter = () => {
    const minStr = minDraft.trim();
    const maxStr = maxDraft.trim();
    const minNum = minStr ? Number(minStr) : undefined;
    const maxNum = maxStr ? Number(maxStr) : undefined;
    if ((minNum !== undefined && (Number.isNaN(minNum) || minNum < 0)) || (maxNum !== undefined && (Number.isNaN(maxNum) || maxNum < 0))) {
      setPriceError('Enter valid non-negative amounts.');
      return;
    }
    if (minNum !== undefined && maxNum !== undefined && minNum > maxNum) {
      setPriceError('Minimum price cannot exceed maximum price.');
      return;
    }
    setPriceError('');
    updateParam({ minPrice: minStr || null, maxPrice: maxStr || null });
  };

  const activeCategoryName = useMemo(() => {
    if (category === 'all') return '';
    return categories.find((c) => c.id === category || c.slug === category)?.name || category;
  }, [category, categories]);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (q) chips.push({ key: 'q', label: `Search: "${q}"`, onRemove: () => updateParam({ q: null }) });
    if (category !== 'all') {
      chips.push({ key: 'category', label: `Category: ${activeCategoryName}`, onRemove: () => updateParam({ category: null }) });
    }
    if (tag) chips.push({ key: 'tag', label: `Tag: ${tag}`, onRemove: () => updateParam({ tag: null }) });
    if (featured) chips.push({ key: 'featured', label: 'Featured Only', onRemove: () => updateParam({ featured: null }) });
    if (minPrice || maxPrice) {
      const label =
        minPrice && maxPrice
          ? `Price: $${minPrice} – $${maxPrice}`
          : minPrice
            ? `Price: $${minPrice}+`
            : `Price: Under $${maxPrice}`;
      chips.push({ key: 'price', label, onRemove: () => updateParam({ minPrice: null, maxPrice: null }) });
    }
    if (rating) chips.push({ key: 'rating', label: `Rating: ${rating}+ stars`, onRemove: () => updateParam({ rating: null }) });
    if (fileType !== 'all') {
      chips.push({ key: 'fileType', label: `Format: ${fileType}`, onRemove: () => updateParam({ fileType: null }) });
    }
    return chips;
  }, [q, category, activeCategoryName, tag, featured, minPrice, maxPrice, rating, fileType, updateParam]);

  const hasFilters = activeChips.length > 0;

  const pageNumbers = useMemo(() => {
    if (!result) return [];
    const total = result.totalPages;
    const current = result.page;
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: Array<number | 'ellipsis'> = [1];
    if (current > 3) pages.push('ellipsis');
    for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
      pages.push(p);
    }
    if (current < total - 2) pages.push('ellipsis');
    pages.push(total);
    return pages;
  }, [result]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-20 sm:pb-12 lg:pt-3 lg:pb-16">
      {/* Header & Search */}
      <div className="pb-7 border-b border-[#E3E6F2] flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14] truncate">
                {featured ? 'Featured Digital Assets' : 'Explore Products'}
              </h1>
              <p className="hidden sm:block text-sm sm:text-[15px] text-[#434B61] mt-1.5">
                Browse moderator-approved digital assets with live suggestions, combined filters, and server-side sorting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              aria-label="Open AI Product Finder"
              className="sm:hidden shrink-0 h-9 pl-1.5 pr-3.5 rounded-full bg-white/95 backdrop-blur-md border border-white/95 shadow-[0_6px_18px_-10px_rgba(91,33,246,0.38)] inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#5B21F6] active:scale-[0.97] transition-transform whitespace-nowrap"
            >
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span>AI Finder</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#5B21F6] bg-[#EEF0FF] border border-[#C7D2FE] rounded-full hover:bg-[#E0E7FF] transition-colors whitespace-nowrap self-start md:self-auto"
          >
            <Compass className="w-4 h-4" />
            AI Product Finder
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center gap-3.5">
          <div className="lg:flex-1 min-w-0">
            <SearchBar
              initialValue={q}
              onSubmit={(kw) => updateParam({ q: kw || null })}
              placeholder="Search by product name, description, tags, file type, or creator..."
            />
          </div>
          <div className="flex items-center gap-2.5 lg:justify-end lg:shrink-0">
            <button
              type="button"
              onClick={() => {
                setSortMenuOpen(false);
                setMobileFiltersOpen((v) => !v);
              }}
              aria-expanded={mobileFiltersOpen}
              className={`lg:hidden h-11 pl-2 pr-3.5 rounded-2xl inline-flex items-center gap-2 text-[13.5px] font-semibold transition-all whitespace-nowrap shrink-0 border shadow-[0_6px_18px_-10px_rgba(67,56,202,0.28)] active:scale-[0.98] ${
                mobileFiltersOpen || hasFilters
                  ? 'bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] text-white border-transparent shadow-[0_10px_22px_-8px_rgba(91,33,246,0.48)]'
                  : 'bg-white/95 backdrop-blur-md text-[#0F172A] border-white/95 hover:border-[#C7D2FE]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  mobileFiltersOpen || hasFilters
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F3EFFF] text-[#5B21F6]'
                }`}
              >
                <SlidersHorizontal className="w-[15px] h-[15px]" aria-hidden="true" />
              </span>
              <span>Filters</span>
              {hasFilters && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums bg-white/25 text-white">
                  {activeChips.length}
                </span>
              )}
            </button>

            <div ref={sortMenuRef} className="relative flex-1 sm:flex-none min-w-0">
              <button
                type="button"
                id="sort-select"
                onClick={() => {
                  setPageSizeMenuOpen(false);
                  setSortMenuOpen((v) => !v);
                }}
                aria-haspopup="listbox"
                aria-expanded={sortMenuOpen}
                aria-label={`Sort products: ${activeSortOption.label}`}
                className={`w-full sm:w-auto sm:min-w-[215px] h-11 pl-2 pr-3.5 rounded-2xl bg-white/95 backdrop-blur-md border inline-flex items-center justify-between gap-2 text-[13.5px] font-semibold text-[#0F172A] shadow-[0_6px_18px_-10px_rgba(67,56,202,0.28)] transition-all active:scale-[0.99] ${
                  sortMenuOpen
                    ? 'border-[#6366F1] ring-4 ring-[#6366F1]/12'
                    : 'border-white/95 hover:border-[#C7D2FE]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <ArrowUpDown className="w-[15px] h-[15px]" aria-hidden="true" />
                  </span>
                  <span className="flex flex-col items-start leading-tight min-w-0">
                    <span className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#64748B]">
                      Sort by
                    </span>
                    <span className="text-[13px] font-semibold text-[#0A0D14] truncate max-w-full sm:hidden">
                      {activeSortOption.shortLabel}
                    </span>
                    <span className="hidden sm:inline text-[13px] font-semibold text-[#0A0D14] truncate">
                      {activeSortOption.label}
                    </span>
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform duration-200 ${
                    sortMenuOpen ? 'rotate-180 text-[#5B21F6]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {sortMenuOpen && (
                <div
                  role="listbox"
                  aria-labelledby="sort-select"
                  className="absolute right-0 mt-2 w-full min-w-[210px] bg-white/96 backdrop-blur-xl border border-[#E3E6F2] rounded-2xl shadow-[0_18px_44px_-12px_rgba(30,27,75,0.26)] p-1.5 z-30"
                >
                  {SORT_OPTIONS.map((opt) => {
                    const isSelected = opt.value === sort;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          updateParam({ sort: opt.value });
                          setSortMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13px] transition-colors ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#F3EFFF] to-[#EEF2FF] text-[#5B21F6] font-semibold'
                            : 'text-[#0F172A] font-medium hover:bg-[#F6F7FB]'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-[#5B21F6] shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div ref={pageSizeMenuRef} className="hidden sm:block relative shrink-0">
              <button
                type="button"
                id="pagesize-select"
                onClick={() => {
                  setSortMenuOpen(false);
                  setPageSizeMenuOpen((v) => !v);
                }}
                aria-haspopup="listbox"
                aria-expanded={pageSizeMenuOpen}
                aria-label={`Items per page: ${pageSize}`}
                className={`h-11 pl-2 pr-3 rounded-2xl bg-white/95 backdrop-blur-md border inline-flex items-center justify-between gap-2 text-[13.5px] font-semibold text-[#0F172A] shadow-[0_6px_18px_-10px_rgba(67,56,202,0.28)] transition-all active:scale-[0.99] whitespace-nowrap ${
                  pageSizeMenuOpen
                    ? 'border-[#6366F1] ring-4 ring-[#6366F1]/12'
                    : 'border-white/95 hover:border-[#C7D2FE]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-[#F3EFFF] text-[#5B21F6] flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-[15px] h-[15px]" aria-hidden="true" />
                  </span>
                  <span className="flex flex-col items-start leading-tight">
                    <span className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#64748B]">
                      Show
                    </span>
                    <span className="text-[13px] font-semibold font-mono tabular-nums text-[#0A0D14]">
                      {pageSize}
                    </span>
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform duration-200 ${
                    pageSizeMenuOpen ? 'rotate-180 text-[#5B21F6]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {pageSizeMenuOpen && (
                <div
                  role="listbox"
                  aria-labelledby="pagesize-select"
                  className="absolute right-0 mt-2 min-w-[140px] bg-white/96 backdrop-blur-xl border border-[#E3E6F2] rounded-2xl shadow-[0_18px_44px_-12px_rgba(30,27,75,0.26)] p-1.5 z-30"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => {
                    const isSelected = pageSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          updateParam({ pageSize: String(size) });
                          setPageSizeMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] transition-colors ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#F3EFFF] to-[#EEF2FF] text-[#5B21F6] font-semibold'
                            : 'text-[#0F172A] font-medium hover:bg-[#F6F7FB]'
                        }`}
                      >
                        <span className="tabular-nums">{size} per page</span>
                        {isSelected && <Check className="w-4 h-4 text-[#5B21F6] shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar + Grid */}
      <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-[#E3E6F2] rounded-2xl p-5 space-y-5 shadow-[0_8px_22px_-16px_rgba(67,56,202,0.14)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#0A0D14]">Filters</h2>
            {hasFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B21F6] hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          {/* Featured Toggle */}
          <div className="pt-4 border-t border-[#E3E6F2]">
            <label className="flex items-center justify-between cursor-pointer select-none">
              <span className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0D14]">
                <Sparkles className="w-4 h-4 text-[#5B21F6]" />
                Featured Only
              </span>
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => updateParam({ featured: e.target.checked ? 'true' : null })}
                className="w-4 h-4 accent-[#5B21F6] rounded"
              />
            </label>
          </div>

          {/* Category */}
          <div className="space-y-2 pt-4 border-t border-[#E3E6F2]">
            <p className="text-xs font-semibold text-[#646D85]">Category</p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => updateParam({ category: null })}
                className={`w-full text-left px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  category === 'all'
                    ? 'bg-[#0A0D14] text-white font-medium'
                    : 'text-[#434B61] hover:bg-[#F3F4FA] hover:text-[#0A0D14]'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => updateParam({ category: cat.id })}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    category === cat.id || category === cat.slug
                      ? 'bg-[#0A0D14] text-white font-medium'
                      : 'text-[#434B61] hover:bg-[#F3F4FA] hover:text-[#0A0D14]'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="font-mono text-xs opacity-70 tabular-nums">{cat.productCount ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div className="space-y-2.5 pt-4 border-t border-[#E3E6F2]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#646D85]">Price Range (USD)</p>
              {result?.priceBounds && result.priceBounds.max > 0 && (
                <span className="font-mono text-[11px] text-[#646D85] tabular-nums">
                  ${result.priceBounds.min}–${result.priceBounds.max}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((preset) => {
                const active = minPrice === preset.min && maxPrice === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      updateParam({
                        minPrice: preset.min || null,
                        maxPrice: preset.max || null,
                      })
                    }
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-full border transition-colors ${
                      active
                        ? 'bg-[#5B21F6] border-[#5B21F6] text-white'
                        : 'bg-[#F8F9FD] border-[#E3E6F2] text-[#334155] hover:border-[#7C3AED]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={minDraft}
                onChange={(e) => {
                  setMinDraft(e.target.value);
                  if (priceError) setPriceError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && applyPriceFilter()}
                placeholder="Min"
                aria-label="Minimum price"
                className="w-full border border-[#C9CFE5] rounded-lg px-2.5 py-2 text-sm font-mono tabular-nums focus:border-[#5B21F6] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={maxDraft}
                onChange={(e) => {
                  setMaxDraft(e.target.value);
                  if (priceError) setPriceError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && applyPriceFilter()}
                placeholder="Max"
                aria-label="Maximum price"
                className="w-full border border-[#C9CFE5] rounded-lg px-2.5 py-2 text-sm font-mono tabular-nums focus:border-[#5B21F6] focus:outline-none"
              />
            </div>
            {priceError && <p className="text-xs text-[#B91C1C]">{priceError}</p>}
            <button
              type="button"
              onClick={applyPriceFilter}
              className="w-full py-2 text-xs font-semibold text-[#0A0D14] border border-[#C9CFE5] rounded-lg hover:bg-[#F3F4FA] transition-colors"
            >
              Apply Price
            </button>
          </div>

          {/* Rating */}
          <div className="space-y-2 pt-4 border-t border-[#E3E6F2]">
            <label htmlFor="rating-select" className="block text-xs font-semibold text-[#646D85]">
              Minimum Rating
            </label>
            <select
              id="rating-select"
              value={rating}
              onChange={(e) => updateParam({ rating: e.target.value || null })}
              className="w-full border border-[#C9CFE5] rounded-lg px-2.5 py-2 text-sm bg-white focus:border-[#5B21F6] focus:outline-none"
            >
              <option value="">Any rating</option>
              <option value="4.5">4.5 stars &amp; up</option>
              <option value="4">4.0 stars &amp; up</option>
              <option value="3">3.0 stars &amp; up</option>
            </select>
          </div>

          {/* File Type / Product Format */}
          <div className="space-y-2 pt-4 border-t border-[#E3E6F2]">
            <label htmlFor="filetype-select" className="block text-xs font-semibold text-[#646D85]">
              Product File Type
            </label>
            <select
              id="filetype-select"
              value={fileType}
              onChange={(e) => updateParam({ fileType: e.target.value === 'all' ? null : e.target.value })}
              className="w-full border border-[#C9CFE5] rounded-lg px-2.5 py-2 text-sm bg-white focus:border-[#5B21F6] focus:outline-none"
            >
              <option value="all">All formats</option>
              {(result?.fileTypes || []).map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>

          {/* Real Popular Tags */}
          {result?.availableTags && result.availableTags.length > 0 && (
            <div className="space-y-2.5 pt-4 border-t border-[#E3E6F2]">
              <p className="text-xs font-semibold text-[#646D85] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                Tags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.availableTags.map((t) => {
                  const active = tag.toLowerCase() === t.tag.toLowerCase();
                  return (
                    <button
                      key={t.tag}
                      type="button"
                      onClick={() => updateParam({ tag: active ? null : t.tag })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                        active
                          ? 'bg-[#0A0D14] border-[#0A0D14] text-white'
                          : 'bg-[#F8F9FD] border-[#E3E6F2] text-[#334155] hover:border-[#7C3AED] hover:text-[#5B21F6]'
                      }`}
                    >
                      <span>{t.tag}</span>
                      <span className="font-mono text-[10px] opacity-65 tabular-nums">{t.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>

        {/* Mobile left-side slide-over Filters drawer */}
        {createPortal(
          <div
            className={`lg:hidden fixed inset-0 z-[90] transition-opacity duration-300 ${
              mobileFiltersOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            aria-hidden={!mobileFiltersOpen}
          >
            <div
              className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[2px]"
              onClick={() => setMobileFiltersOpen(false)}
            />
            <aside
              className={`fixed inset-y-0 left-0 w-[min(320px,86vw)] bg-white/97 backdrop-blur-xl rounded-r-3xl shadow-[16px_0_48px_-12px_rgba(30,27,75,0.28)] flex flex-col transform transition-transform duration-300 ease-out ${
                mobileFiltersOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              {/* Drawer Header */}
              <div className="px-5 py-4 border-b border-[#E3E6F2] bg-gradient-to-r from-[#F7F4FF] via-white to-[#EEF2FF] rounded-tr-3xl flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] text-white flex items-center justify-center shadow-sm shrink-0">
                    <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="font-display text-[15px] font-bold text-[#0A0D14]">Filters</h2>
                    {hasFilters && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#EEF0FF] text-[#5B21F6] text-[11px] font-bold flex items-center justify-center tabular-nums">
                        {activeChips.length}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold text-[#5B21F6] hover:bg-[#EEF0FF] transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    aria-label="Close filters"
                    className="w-8 h-8 rounded-full bg-white border border-[#E3E6F2] flex items-center justify-center text-[#475569] hover:text-[#0A0D14] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Drawer Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                {/* Featured Toggle */}
                <div>
                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-[#0A0D14]">
                      <Sparkles className="w-4 h-4 text-[#5B21F6]" />
                      Featured Only
                    </span>
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => updateParam({ featured: e.target.checked ? 'true' : null })}
                      className="w-4 h-4 accent-[#5B21F6] rounded"
                    />
                  </label>
                </div>

                {/* Category */}
                <div className="space-y-2 pt-4 border-t border-[#E3E6F2]">
                  <p className="text-xs font-semibold text-[#646D85]">Category</p>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => updateParam({ category: null })}
                      className={`w-full text-left px-3 py-2 text-sm rounded-xl transition-colors ${
                        category === 'all'
                          ? 'bg-[#0A0D14] text-white font-medium'
                          : 'text-[#434B61] hover:bg-[#F3F4FA] hover:text-[#0A0D14]'
                      }`}
                    >
                      All Categories
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={`m-${cat.id}`}
                        type="button"
                        onClick={() => updateParam({ category: cat.id })}
                        className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl transition-colors ${
                          category === cat.id || category === cat.slug
                            ? 'bg-[#0A0D14] text-white font-medium'
                            : 'text-[#434B61] hover:bg-[#F3F4FA] hover:text-[#0A0D14]'
                        }`}
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="font-mono text-xs opacity-70 tabular-nums">{cat.productCount ?? 0}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div className="space-y-2.5 pt-4 border-t border-[#E3E6F2]">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#646D85]">Price Range (USD)</p>
                    {result?.priceBounds && result.priceBounds.max > 0 && (
                      <span className="font-mono text-[11px] text-[#646D85] tabular-nums">
                        ${result.priceBounds.min}–${result.priceBounds.max}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRICE_PRESETS.map((preset) => {
                      const active = minPrice === preset.min && maxPrice === preset.max;
                      return (
                        <button
                          key={`m-${preset.label}`}
                          type="button"
                          onClick={() =>
                            updateParam({
                              minPrice: preset.min || null,
                              maxPrice: preset.max || null,
                            })
                          }
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-full border transition-colors ${
                            active
                              ? 'bg-[#5B21F6] border-[#5B21F6] text-white'
                              : 'bg-[#F8F9FD] border-[#E3E6F2] text-[#334155] hover:border-[#7C3AED]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={minDraft}
                      onChange={(e) => {
                        setMinDraft(e.target.value);
                        if (priceError) setPriceError('');
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && applyPriceFilter()}
                      placeholder="Min"
                      aria-label="Minimum price"
                      className="w-full border border-[#C9CFE5] rounded-xl px-2.5 py-2 text-sm font-mono tabular-nums focus:border-[#5B21F6] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      value={maxDraft}
                      onChange={(e) => {
                        setMaxDraft(e.target.value);
                        if (priceError) setPriceError('');
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && applyPriceFilter()}
                      placeholder="Max"
                      aria-label="Maximum price"
                      className="w-full border border-[#C9CFE5] rounded-xl px-2.5 py-2 text-sm font-mono tabular-nums focus:border-[#5B21F6] focus:outline-none"
                    />
                  </div>
                  {priceError && <p className="text-xs text-[#B91C1C]">{priceError}</p>}
                  <button
                    type="button"
                    onClick={applyPriceFilter}
                    className="w-full py-2 text-xs font-semibold text-[#0A0D14] border border-[#C9CFE5] rounded-xl hover:bg-[#F3F4FA] transition-colors"
                  >
                    Apply Price
                  </button>
                </div>

                {/* Rating */}
                <div className="space-y-2 pt-4 border-t border-[#E3E6F2]">
                  <label htmlFor="mobile-rating-select" className="block text-xs font-semibold text-[#646D85]">
                    Minimum Rating
                  </label>
                  <select
                    id="mobile-rating-select"
                    value={rating}
                    onChange={(e) => updateParam({ rating: e.target.value || null })}
                    className="w-full border border-[#C9CFE5] rounded-xl px-2.5 py-2.5 text-sm bg-white focus:border-[#5B21F6] focus:outline-none"
                  >
                    <option value="">Any rating</option>
                    <option value="4.5">4.5 stars &amp; up</option>
                    <option value="4">4.0 stars &amp; up</option>
                    <option value="3">3.0 stars &amp; up</option>
                  </select>
                </div>

                {/* File Type / Product Format */}
                <div className="space-y-2 pt-4 border-t border-[#E3E6F2]">
                  <label htmlFor="mobile-filetype-select" className="block text-xs font-semibold text-[#646D85]">
                    Product File Type
                  </label>
                  <select
                    id="mobile-filetype-select"
                    value={fileType}
                    onChange={(e) => updateParam({ fileType: e.target.value === 'all' ? null : e.target.value })}
                    className="w-full border border-[#C9CFE5] rounded-xl px-2.5 py-2.5 text-sm bg-white focus:border-[#5B21F6] focus:outline-none"
                  >
                    <option value="all">All formats</option>
                    {(result?.fileTypes || []).map((ft) => (
                      <option key={`m-${ft}`} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Real Popular Tags */}
                {result?.availableTags && result.availableTags.length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-[#E3E6F2]">
                    <p className="text-xs font-semibold text-[#646D85] flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      Tags
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.availableTags.map((t) => {
                        const active = tag.toLowerCase() === t.tag.toLowerCase();
                        return (
                          <button
                            key={`m-${t.tag}`}
                            type="button"
                            onClick={() => updateParam({ tag: active ? null : t.tag })}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                              active
                                ? 'bg-[#0A0D14] border-[#0A0D14] text-white'
                                : 'bg-[#F8F9FD] border-[#E3E6F2] text-[#334155] hover:border-[#7C3AED] hover:text-[#5B21F6]'
                            }`}
                          >
                            <span>{t.tag}</span>
                            <span className="font-mono text-[10px] opacity-65 tabular-nums">{t.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Sticky Footer */}
              <div className="px-5 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))] border-t border-[#E3E6F2] bg-white/95 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#5B21F6] to-[#2563EB] text-white text-sm font-semibold shadow-[0_10px_22px_-8px_rgba(91,33,246,0.48)] active:scale-[0.98] transition-transform"
                >
                  {result ? `Show ${result.total} ${result.total === 1 ? 'Product' : 'Products'}` : 'Done'}
                </button>
              </div>
            </aside>
          </div>,
          document.body
        )}

        {/* Results */}
        <div className="lg:col-span-9">
          {/* Active filter chips */}
          {hasFilters && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#EEF0FF] text-[#4C1D95] border border-[#C7D2FE] hover:bg-[#E0E7FF] transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-semibold text-[#646D85] hover:text-[#0A0D14] px-1.5"
              >
                Clear all
              </button>
            </div>
          )}

          {isNaturalLanguageQuery && (
            <div className="mb-5 p-4 rounded-2xl bg-[#EEF0FF] border border-[#C7D2FE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 text-[#5B21F6] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-[#1E1B4B] leading-relaxed">
                  Searching with a detailed request? Try natural-language AI matching for <span className="font-semibold">&ldquo;{q}&rdquo;</span>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAiAssistant(q)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white pm-gradient-bg pm-btn-glow rounded-full whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                Ask AI Assistant
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {category !== 'all' && catSuggestions.length > 0 && (
            <div className="mb-6 bg-white border border-[#E3E6F2] rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#5B21F6]" />
                  <h3 className="font-display text-sm font-bold text-[#0A0D14]">
                    Smart Picks in {activeCategoryName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => openAiAssistant(`Recommend the best ${activeCategoryName} assets on PixelMart`)}
                  className="text-xs font-semibold text-[#5B21F6] hover:underline"
                >
                  Ask AI about {activeCategoryName}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {catSuggestions.map((s) => (
                  <Link
                    key={s.product.id}
                    to={`/products/${s.product.id}`}
                    className="group p-3 rounded-xl bg-[#FAFBFD] border border-[#E3E6F2] hover:border-[#5B21F6] hover:bg-white transition-colors flex flex-col"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5B21F6]">
                      {s.label}
                    </span>
                    <span className="font-display text-sm font-bold text-[#0A0D14] group-hover:text-[#5B21F6] line-clamp-1 mt-0.5">
                      {s.product.name}
                    </span>
                    <span className="text-xs text-[#646D85] mt-1 line-clamp-1">{s.reason}</span>
                    <span className="font-mono text-xs font-semibold text-[#0A0D14] mt-2 tabular-nums">
                      {formatCurrency(getEffectivePrice(s.product.price, s.product.discountPrice))}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#646D85]">
            <p className="font-mono tabular-nums">
              {loading
                ? 'Loading catalog...'
                : `Showing ${result?.items.length ?? 0} of ${result?.total ?? 0} approved ${
                    result?.total === 1 ? 'product' : 'products'
                  }${q ? ` for "${q}"` : ''}`}
            </p>
            {result && result.totalPages > 1 && (
              <p className="font-mono tabular-nums">
                Page {result.page} of {result.totalPages}
              </p>
            )}
          </div>

          {error && (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#991B1B] mb-6 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-[#FECACA] rounded-full text-[#991B1B] hover:bg-[#FEE2E2] transition-colors"
              >
                Retry
              </button>
            </div>
          )}

          {loading && !result ? (
            <div className="min-h-[260px] flex items-center justify-center py-14">
              <Loader2 className="w-6 h-6 text-[#5B21F6] animate-spin" aria-label="Loading products" />
            </div>
          ) : error && !result ? null : !result || result.items.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description="Try adjusting your search keywords, widening your price range, or removing one of the active filters."
              actionLabel={hasFilters ? 'Reset All Filters' : 'Browse All Products'}
              onAction={resetAll}
            />
          ) : (
            <>
              <div
                className={`grid grid-cols-2 xl:grid-cols-3 gap-2.5 -mx-1.5 sm:mx-0 sm:gap-6 transition-opacity duration-150 ${
                  loading ? 'opacity-60 pointer-events-none' : 'opacity-100'
                }`}
              >
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} compactMobile />
                ))}
              </div>

              {/* Pagination */}
              {result.totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-10 pt-6 border-t border-[#E3E6F2] flex flex-wrap items-center justify-between gap-4"
                >
                  <button
                    type="button"
                    disabled={result.page <= 1}
                    onClick={() => updateParam({ page: String(result.page - 1) }, false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0A0D14] bg-white border border-[#C9CFE5] rounded-full hover:bg-[#F3F4FA] disabled:opacity-45 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>

                  <div className="flex items-center gap-1.5">
                    {pageNumbers.map((entry, idx) =>
                      entry === 'ellipsis' ? (
                        <span key={`el-${idx}`} className="px-1.5 text-sm text-[#646D85]">
                          …
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          onClick={() => updateParam({ page: String(entry) }, false)}
                          aria-current={entry === result.page ? 'page' : undefined}
                          className={`w-9 h-9 text-sm font-mono tabular-nums rounded-full border transition-colors ${
                            entry === result.page
                              ? 'bg-[#0A0D14] border-[#0A0D14] text-white'
                              : 'bg-white border-[#C9CFE5] text-[#0A0D14] hover:bg-[#F3F4FA]'
                          }`}
                        >
                          {entry}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={result.page >= result.totalPages}
                    onClick={() => updateParam({ page: String(result.page + 1) }, false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0A0D14] bg-white border border-[#C9CFE5] rounded-full hover:bg-[#F3F4FA] disabled:opacity-45 disabled:pointer-events-none"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
