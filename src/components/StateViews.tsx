import React from 'react';
import { Loader2, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

export function LoadingPage({ label = 'Loading PixelMart...' }: { label?: string }) {
  return (
    <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 px-6 py-20 bg-transparent">
      <Loader2 className="w-6 h-6 text-[#5B21F6] animate-spin" aria-hidden="true" />
      <p className="text-sm text-[#434B61]">{label}</p>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="pm-product-card rounded-[24px] p-2.5 animate-pulse">
          <div className="w-full aspect-[4/3] rounded-[16px] bg-[#ECEEF7]" />
          <div className="px-2.5 pt-3.5 pb-2 space-y-3">
            <div className="w-28 h-3 bg-[#ECEEF7] rounded-full" />
            <div className="w-3/4 h-4 bg-[#E3E6F2] rounded-full" />
            <div className="w-1/2 h-3 bg-[#ECEEF7] rounded-full" />
            <div className="pt-3 flex justify-between items-center">
              <div className="w-14 h-5 bg-[#E3E6F2] rounded-full" />
              <div className="w-24 h-8 bg-[#ECEEF7] rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SectionReveal({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return <div className={className}>{children}</div>;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}) {
  return (
    <div className="w-full bg-white border border-[#E4E6EB] rounded-lg px-6 py-14 text-center">
      <h3 className="font-display text-lg font-semibold text-[#111317]">{title}</h3>
      <p className="text-sm text-[#4B5262] max-w-md mx-auto mt-2 leading-relaxed">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center justify-center mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center justify-center mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function StarRating({
  value,
  onChange,
  size = 'sm',
}: {
  value: number;
  onChange?: (val: number) => void;
  size?: 'sm' | 'md';
}) {
  const cls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5';
  if (onChange) {
    return (
      <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`Rate ${n} out of 5`}
            className="p-0.5 text-[#111317] hover:scale-110 transition-transform"
          >
            <Star
              className={`${cls} ${n <= value ? 'fill-[#D97706] text-[#D97706]' : 'text-[#CFD4DC]'}`}
            />
          </button>
        ))}
      </div>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${cls} ${n <= Math.round(value) ? 'fill-[#D97706] text-[#D97706]' : 'text-[#D8DCE3]'}`}
        />
      ))}
    </span>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFB] flex items-center justify-center px-6 py-20">
          <div className="max-w-md w-full bg-white border border-[#E4E6EB] rounded-lg p-8 text-center">
            <p className="font-mono text-xs text-[#B91C1C]">Application Error</p>
            <h1 className="font-display text-2xl font-semibold text-[#111317] mt-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#4B5262] mt-3 leading-relaxed">{this.state.message}</p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium text-white bg-[#111317] rounded-md hover:bg-[#1D4ED8] transition-colors"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="px-4 py-2 text-sm font-medium text-[#111317] border border-[#CFD4DC] rounded-md hover:bg-[#F2F3F5] transition-colors"
              >
                Back to Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
