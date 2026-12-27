import { useEffect, useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { RecentlyViewedItem } from '../types';
import { ProductCard } from './ProductCard';

export function RecentlyViewedSection({ limit = 3 }: { limit?: number }) {
  const { user } = useApp();
  const [items, setItems] = useState<RecentlyViewedItem[]>([]);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    const controller = new AbortController();
    apiRequest<{ items: RecentlyViewedItem[] }>('/api/buyer/recently-viewed', {
      signal: controller.signal,
    })
      .then((res) => setItems((res.items || []).slice(0, limit)))
      .catch(() => {
        if (!controller.signal.aborted) setItems([]);
      });
    return () => controller.abort();
  }, [user?.id, limit]);

  if (!user || items.length === 0) return null;

  const handleClear = async () => {
    setClearing(true);
    try {
      await apiRequest('/api/buyer/recently-viewed', { method: 'DELETE' });
      setItems([]);
      toast.success('Recently viewed history cleared.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to clear history.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <section className="py-14 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B21F6] mb-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pick up where you left off</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0D14]">
              Recently <span className="pm-gradient-text">Viewed</span>
            </h2>
          </div>
          <button
            type="button"
            disabled={clearing}
            onClick={() => void handleClear()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#434B61] bg-white border border-[#C9CFE5] rounded-full hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors self-start sm:self-auto disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {clearing ? 'Clearing...' : 'Clear history'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map(({ product }) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
