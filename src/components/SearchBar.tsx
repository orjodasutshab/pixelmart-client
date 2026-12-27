import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  FolderOpen,
  Loader2,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, formatCurrency, getEffectivePrice } from '../lib/api';
import type { SearchSuggestions } from '../types';
import { ProductArtwork, UserAvatar } from './ProductArtwork';

interface SuggestionOption {
  key: string;
  to: string;
}

export function SearchBar({
  initialValue = '',
  onSubmit,
  placeholder = 'Search UI kits, templates, Figma, React, or creators...',
  mobilePlaceholder,
  buttonLabel = 'Search',
  variant = 'default',
  className = '',
  enableSuggestions = true,
}: {
  initialValue?: string;
  onSubmit?: (keyword: string) => void;
  placeholder?: string;
  mobilePlaceholder?: string;
  buttonLabel?: string;
  variant?: 'default' | 'hero';
  className?: string;
  enableSuggestions?: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestions | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!mobilePlaceholder || typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [mobilePlaceholder]);

  const activePlaceholder = mobilePlaceholder && isMobile ? mobilePlaceholder : placeholder;

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  // Dismiss dropdown when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Debounced live suggestions fetch from real backend database
  useEffect(() => {
    if (!enableSuggestions || !open) return;
    const controller = new AbortController();
    const trimmed = value.trim();
    const timer = window.setTimeout(() => {
      setLoading(true);
      const qs = trimmed ? `?q=${encodeURIComponent(trimmed)}` : '';
      apiRequest<SearchSuggestions>(`/api/products/suggestions${qs}`, {
        signal: controller.signal,
      })
        .then((res) => {
          setSuggestions(res);
          setActiveIndex(-1);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, trimmed ? 180 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, open, enableSuggestions]);

  const flatOptions = useMemo<SuggestionOption[]>(() => {
    if (!suggestions) return [];
    const list: SuggestionOption[] = [];
    for (const p of suggestions.products) {
      list.push({ key: `p-${p.id}`, to: `/products/${encodeURIComponent(p.id)}` });
    }
    for (const c of suggestions.categories) {
      list.push({ key: `c-${c.id}`, to: `/explore?category=${encodeURIComponent(c.id)}` });
    }
    for (const t of suggestions.tags) {
      list.push({ key: `t-${t.tag}`, to: `/explore?tag=${encodeURIComponent(t.tag)}` });
    }
    for (const cr of suggestions.creators) {
      list.push({ key: `cr-${cr.id}`, to: `/creators/${encodeURIComponent(cr.id)}` });
    }
    return list;
  }, [suggestions]);

  const hasAnyResults = flatOptions.length > 0;

  const commitNavigation = (to: string) => {
    setOpen(false);
    setActiveIndex(-1);
    navigate(to);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && flatOptions[activeIndex]) {
      commitNavigation(flatOptions[activeIndex].to);
      return;
    }
    setOpen(false);
    setActiveIndex(-1);
    const trimmed = value.trim();
    if (onSubmit) {
      onSubmit(trimmed);
    } else if (trimmed) {
      navigate(`/explore?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/explore');
    }
  };

  const handleClear = () => {
    setValue('');
    setActiveIndex(-1);
    if (onSubmit) onSubmit('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!enableSuggestions) return;
    if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (!open || flatOptions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatOptions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatOptions.length - 1 : prev - 1));
    }
  };

  const indexByKey = (key: string) => flatOptions.findIndex((o) => o.key === key);

  const dropdown = enableSuggestions && open && (
    <div
      role="listbox"
      aria-label="Search suggestions"
      className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 bg-white border border-[#E3E6F2] rounded-2xl shadow-[0_20px_48px_-14px_rgba(15,23,42,0.22)] overflow-hidden max-h-[420px] overflow-y-auto"
    >
      {loading && !suggestions ? (
        <div className="px-4 py-6 flex items-center justify-center gap-2 text-xs text-[#646D85]">
          <Loader2 className="w-4 h-4 animate-spin text-[#5B21F6]" />
          <span>Finding matching assets...</span>
        </div>
      ) : !hasAnyResults && !loading ? (
        <div className="px-4 py-6 text-center text-xs text-[#646D85]">
          No direct matches for <span className="font-semibold text-[#0A0D14]">&ldquo;{value.trim()}&rdquo;</span>. Press Enter to run a full catalog search.
        </div>
      ) : (
        <div className="divide-y divide-[#F1F2FA]">
          {suggestions && suggestions.products.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold text-[#646D85]">
                {value.trim() ? 'Matching Products' : 'Popular Products'}
              </p>
              <div className="space-y-0.5">
                {suggestions.products.map((item) => {
                  const key = `p-${item.id}`;
                  const active = activeIndex === indexByKey(key);
                  const eff = getEffectivePrice(item.price, item.discountPrice);
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        commitNavigation(`/products/${encodeURIComponent(item.id)}`);
                      }}
                      className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left transition-colors ${
                        active ? 'bg-[#EEF0FF]' : 'hover:bg-[#F7F8FC]'
                      }`}
                    >
                      <div className="w-12 h-9 rounded-lg overflow-hidden bg-[#F1F2FA] shrink-0 border border-[#E3E6F2]">
                        <ProductArtwork src={item.thumbnail} alt={item.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#0A0D14] truncate">{item.name}</p>
                        <p className="text-[11px] text-[#646D85] truncate">
                          {item.categoryName} · {item.fileType} · {item.sellerStoreName}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#5B21F6] tabular-nums shrink-0">
                        {formatCurrency(eff)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {suggestions && suggestions.categories.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold text-[#646D85]">
                Categories
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {suggestions.categories.map((cat) => {
                  const key = `c-${cat.id}`;
                  const active = activeIndex === indexByKey(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        commitNavigation(`/explore?category=${encodeURIComponent(cat.id)}`);
                      }}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors ${
                        active ? 'bg-[#EEF0FF] text-[#4C1D95]' : 'text-[#1E293B] hover:bg-[#F7F8FC]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <FolderOpen className="w-3.5 h-3.5 text-[#5B21F6] shrink-0" />
                        <span className="font-medium truncate">{cat.name}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#646D85] tabular-nums shrink-0">
                        {cat.productCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {suggestions && suggestions.tags.length > 0 && (
            <div className="p-2.5">
              <p className="px-1.5 pb-1.5 text-[11px] font-semibold text-[#646D85]">
                {value.trim() ? 'Matching Tags' : 'Popular Tags'}
              </p>
              <div className="flex flex-wrap gap-1.5 px-1">
                {suggestions.tags.map((t) => {
                  const key = `t-${t.tag}`;
                  const active = activeIndex === indexByKey(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        commitNavigation(`/explore?tag=${encodeURIComponent(t.tag)}`);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#5B21F6] border-[#5B21F6] text-white'
                          : 'bg-[#F8F9FD] border-[#E3E6F2] text-[#334155] hover:border-[#7C3AED] hover:text-[#5B21F6]'
                      }`}
                    >
                      <Tag className="w-3 h-3" />
                      <span>{t.tag}</span>
                      <span className="font-mono text-[10px] opacity-70 tabular-nums">{t.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {suggestions && suggestions.creators.length > 0 && (
            <div className="p-2">
              <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold text-[#646D85]">
                Creators
              </p>
              <div className="space-y-0.5">
                {suggestions.creators.map((cr) => {
                  const key = `cr-${cr.id}`;
                  const active = activeIndex === indexByKey(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        commitNavigation(`/creators/${encodeURIComponent(cr.id)}`);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl text-left transition-colors ${
                        active ? 'bg-[#EEF0FF]' : 'hover:bg-[#F7F8FC]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar src={cr.photo} name={cr.name} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0A0D14] flex items-center gap-1 truncate">
                            <span className="truncate">{cr.storeName}</span>
                            {cr.isVerifiedSeller && (
                              <BadgeCheck className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                            )}
                          </p>
                          <p className="text-[11px] text-[#646D85] truncate">{cr.name}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[#646D85] tabular-nums shrink-0">
                        {cr.productCount} {cr.productCount === 1 ? 'asset' : 'assets'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {value.trim() && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setOpen(false);
                if (onSubmit) onSubmit(value.trim());
                else navigate(`/explore?q=${encodeURIComponent(value.trim())}`);
              }}
              className="w-full px-4 py-2.5 text-xs font-semibold text-[#5B21F6] hover:bg-[#F5F3FF] flex items-center justify-between transition-colors"
            >
              <span>Search all products for &ldquo;{value.trim()}&rdquo;</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (variant === 'hero') {
    return (
      <div ref={containerRef} className={`relative ${className}`}>
        <form
          onSubmit={handleSubmit}
          className="flex items-center bg-white/95 backdrop-blur-md border border-white rounded-full p-1 pl-3.5 sm:p-1.5 sm:pl-4 shadow-[0_12px_28px_-12px_rgba(79,70,229,0.28)] sm:shadow-[0_12px_28px_-10px_rgba(79,70,229,0.18)] focus-within:ring-2 focus-within:ring-[#5B21F6]/25 sm:focus-within:ring-[#7C3AED]/30 transition-all min-h-[48px] sm:min-h-0"
          role="search"
        >
          <Search className="w-4 h-4 text-[#5B21F6] sm:text-[#4F46E5] shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={value}
            onFocus={() => enableSuggestions && setOpen(true)}
            onChange={(e) => {
              setValue(e.target.value);
              if (enableSuggestions) setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={activePlaceholder}
            aria-label="Search digital products"
            aria-expanded={open}
            aria-autocomplete="list"
            autoComplete="off"
            className="flex-1 min-w-0 bg-transparent px-2.5 sm:px-3 py-2 text-sm text-[#0A0D14] placeholder:text-[#64748B] sm:placeholder:text-[#646D85] focus:outline-none"
          />
          {loading && open && (
            <Loader2 className="w-3.5 h-3.5 text-[#5B21F6] animate-spin mr-1 shrink-0" aria-hidden="true" />
          )}
          {value && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="p-1.5 text-[#64748B] sm:text-[#646D85] hover:text-[#0A0D14] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="sm:hidden inline-flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#8B2DF5] via-[#5B21F6] to-[#2563EB] text-white rounded-full shadow-[0_6px_14px_-4px_rgba(91,33,246,0.48)] active:scale-[0.96] transition-transform shrink-0"
            aria-label={buttonLabel}
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="submit"
            className="hidden sm:inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white pm-gradient-bg-alt pm-btn-glow rounded-full transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <span>{buttonLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
        {dropdown}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        onSubmit={handleSubmit}
        className="flex items-center bg-white border border-[#C9CFE5] rounded-full p-1 pl-3 focus-within:border-[#5B21F6] focus-within:ring-2 focus-within:ring-[#5B21F6]/15 transition-all"
        role="search"
      >
        <Search className="w-4 h-4 text-[#5B21F6] ml-1 shrink-0" aria-hidden="true" />
        <input
          type="text"
          value={value}
          onFocus={() => enableSuggestions && setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value);
            if (enableSuggestions) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Search digital products"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm text-[#0A0D14] placeholder:text-[#646D85] focus:outline-none"
        />
        {loading && open && (
          <Loader2 className="w-3.5 h-3.5 text-[#5B21F6] animate-spin mr-1 shrink-0" aria-hidden="true" />
        )}
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="p-1.5 text-[#646D85] hover:text-[#0A0D14] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white pm-gradient-bg rounded-full hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
        >
          <span>{buttonLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </form>
      {dropdown}
    </div>
  );
}
