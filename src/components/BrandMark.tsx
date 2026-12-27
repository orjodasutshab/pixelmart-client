import { Link } from 'react-router-dom';

export function BrandMark({
  to = '/',
  inverted = false,
}: {
  to?: string;
  inverted?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 font-display text-[18px] sm:text-[21px] font-bold tracking-tight ${
        inverted ? 'text-white' : 'text-[#0A0D14]'
      }`}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        aria-hidden="true"
        className="w-[22px] h-[22px] sm:w-[26px] sm:h-[26px] shrink-0"
      >
        <rect x="1" y="1" width="10.5" height="10.5" rx="2.6" fill={inverted ? '#FFFFFF' : '#0B1120'} />
        <rect x="14.5" y="1" width="10.5" height="10.5" rx="2.6" fill={inverted ? '#60A5FA' : '#2563EB'} />
        <rect x="1" y="14.5" width="10.5" height="10.5" rx="2.6" fill={inverted ? '#A78BFA' : '#312E81'} />
        <rect x="14.5" y="14.5" width="10.5" height="10.5" rx="2.6" fill={inverted ? '#C084FC' : '#7C3AED'} />
      </svg>
      <span>
        <span>Pixel</span>
        <span className={inverted ? 'text-[#93C5FD]' : 'pm-gradient-text'}>Mart</span>
      </span>
    </Link>
  );
}

export function XSocialIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}
