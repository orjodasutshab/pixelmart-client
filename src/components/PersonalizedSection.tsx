import { useEffect, useState } from 'react';
import { ArrowRight, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { PersonalizedDiscoveryResponse } from '../types';
import { ProductCard } from './ProductCard';
import { CardGridSkeleton } from './StateViews';

export function PersonalizedSection({ limit = 3 }: { limit?: number }) {
  const { user, aiPreferences, openAiAssistant } = useApp();
  const [data, setData] = useState<PersonalizedDiscoveryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  const prefCatsKey = aiPreferences.categories.join(',');
  const prefFtKey = aiPreferences.fileTypes.join(',');
  const maxPriceKey = aiPreferences.maxPrice !== null ? String(aiPreferences.maxPrice) : '';

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const qs = new URLSearchParams();
    qs.set('limit', String(limit));
    if (prefCatsKey) qs.set('categories', prefCatsKey);
    if (prefFtKey) qs.set('fileTypes', prefFtKey);
    if (maxPriceKey) qs.set('maxPrice', maxPriceKey);

    apiRequest<PersonalizedDiscoveryResponse>(`/api/discovery/personalized?${qs.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => setData(res))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load recommendations.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user?.id, user?.wishlist?.length, prefCatsKey, prefFtKey, maxPriceKey, limit, tick]);

  if (!loading && !error && (!data || data.items.length === 0)) {
    return null;
  }

  const heading =
    data?.mode === 'personalized'
      ? 'Recommended'
      : data?.mode === 'preferences'
        ? 'Matched to'
        : 'Curated';
  const accent =
    data?.mode === 'personalized'
      ? 'For You'
      : data?.mode === 'preferences'
        ? 'Your Preferences'
        : 'Smart Picks';

  return (
    <section className="py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
              {heading} <span className="pm-gradient-text">{accent}</span>
            </h2>
            <p className="text-sm sm:text-[15px] text-[#434B61] mt-1.5">
              {data?.basis.summary || 'Approved digital assets matched to your browsing interests and preferences.'}
            </p>
            {data?.basis.excludedOwnedCount ? (
              <p className="text-xs text-[#646D85] mt-1">
                Excluding {data.basis.excludedOwnedCount} asset{data.basis.excludedOwnedCount === 1 ? '' : 's'} you already own.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={() => openAiAssistant()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#5B21F6] bg-[#EEF0FF] border border-[#C7D2FE] rounded-full hover:bg-[#E0E7FF] transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              Ask AI Assistant
            </button>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#1E1B4B] bg-white border-[1.5px] border-[#C9CFE5] rounded-full hover:border-[#5B21F6] hover:text-[#5B21F6] transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Explore all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {error ? (
          <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B] flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setTick((t) => t + 1)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#FECACA] rounded-full hover:bg-[#FEE2E2]"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <CardGridSkeleton count={limit} />
        ) : (
          <div className="grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-3 gap-6 min-[520px]:gap-4 sm:gap-6">
            {(data?.items || []).map(({ product, reason }) => (
              <div key={product.id} className="flex flex-col h-full">
                <ProductCard product={product} eager />
                <p className="mt-2 px-1 text-xs text-[#646D85] line-clamp-1">{reason}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
