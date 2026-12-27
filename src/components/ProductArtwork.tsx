import { useState } from 'react';
import { resolveAssetUrl, safeExternalHref } from '../services/api';

function StudioPlate({
  variant,
  title,
  category,
  fileType,
}: {
  variant: string;
  title: string;
  category?: string;
  fileType?: string;
}) {
  if (variant === 'wireframe-commerce') {
    return (
      <div className="w-full h-full bg-[#ECEEF2] p-5 flex items-center justify-center">
        <div className="w-full h-full bg-white border border-[#D8DCE3] rounded-md shadow-xs overflow-hidden flex flex-col">
          <div className="h-6 border-b border-[#E8EBEF] px-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-xs bg-[#111317]" />
              <span className="w-10 h-1.5 bg-[#111317]/80 rounded-xs" />
            </div>
            <div className="flex gap-2">
              <span className="w-5 h-1 bg-[#CBD1DC] rounded-xs" />
              <span className="w-5 h-1 bg-[#CBD1DC] rounded-xs" />
              <span className="w-5 h-1 bg-[#1D4ED8] rounded-xs" />
            </div>
          </div>
          <div className="flex-1 p-3 grid grid-cols-12 gap-2.5">
            <div className="col-span-7 bg-[#F5F6F8] rounded-xs p-2.5 flex flex-col justify-between">
              <div className="w-12 h-1.5 bg-[#1D4ED8]/70 rounded-xs" />
              <div className="space-y-1.5">
                <div className="w-3/4 h-2.5 bg-[#111317] rounded-xs" />
                <div className="w-1/2 h-2.5 bg-[#111317] rounded-xs" />
              </div>
              <div className="w-16 h-5 bg-[#111317] rounded-xs" />
            </div>
            <div className="col-span-5 grid grid-rows-2 gap-2">
              <div className="bg-[#111317] rounded-xs p-2 flex flex-col justify-end">
                <div className="w-2/3 h-1.5 bg-white/80 rounded-xs" />
                <div className="w-1/3 h-1 bg-white/40 rounded-xs mt-1" />
              </div>
              <div className="bg-[#EFF4FF] border border-[#BFDBFE] rounded-xs p-2 flex flex-col justify-end">
                <div className="w-1/2 h-1.5 bg-[#1D4ED8] rounded-xs" />
                <div className="w-1/3 h-1 bg-[#1D4ED8]/50 rounded-xs mt-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'mobile-fintech-kit') {
    return (
      <div className="w-full h-full bg-[#E9ECF1] px-6 py-4 flex items-end justify-center gap-4">
        <div className="w-[38%] h-[86%] bg-white border border-[#D4D9E2] rounded-t-xl p-2.5 flex flex-col gap-2">
          <div className="w-8 h-1 bg-[#D4D9E2] rounded-full mx-auto" />
          <div className="bg-[#111317] text-white rounded-md p-2">
            <div className="text-[7px] text-white/60 font-mono">BALANCE</div>
            <div className="text-[11px] font-mono font-medium mt-0.5">$42,810</div>
          </div>
          <div className="space-y-1.5 mt-1">
            {['w-[75%]', 'w-[58%]', 'w-[86%]', 'w-[42%]'].map((wClass, i) => (
              <div key={i} className="flex items-center justify-between py-1 border-b border-[#F0F2F5]">
                <div className={`h-1.5 bg-[#CBD1DC] rounded-xs ${wClass}`} />
                <div className="w-4 h-1.5 bg-[#111317]/70 rounded-xs" />
              </div>
            ))}
          </div>
        </div>
        <div className="w-[38%] h-[96%] bg-[#111317] border border-[#262B36] rounded-t-xl p-2.5 flex flex-col gap-2">
          <div className="w-8 h-1 bg-white/20 rounded-full mx-auto" />
          <div className="bg-[#1D4ED8] rounded-md p-2 text-white">
            <div className="text-[7px] text-white/75 font-mono">LEDGER CARD</div>
            <div className="text-[10px] font-mono mt-2">4820 •••• 9104</div>
          </div>
          <div className="flex items-end gap-1 flex-1 pt-2 px-1">
            {['h-[38%]', 'h-[62%]', 'h-[48%]', 'h-[82%]', 'h-[70%]', 'h-[94%]'].map((hClass, i) => (
              <div
                key={i}
                className={`flex-1 rounded-t-xs ${hClass} ${i === 5 ? 'bg-[#60A5FA]' : 'bg-white/25'}`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'api-boiler-docs') {
    return (
      <div className="w-full h-full bg-[#F0F2F5] p-5 flex items-center justify-center">
        <div className="w-full h-full bg-white border border-[#D8DCE3] rounded-md overflow-hidden grid grid-cols-12">
          <div className="col-span-3 border-r border-[#E8EBEF] bg-[#FAFAFB] p-2.5 space-y-2">
            <div className="w-12 h-2 bg-[#111317] rounded-xs" />
            <div className="w-full h-1.5 bg-[#1D4ED8] rounded-xs" />
            <div className="w-4/5 h-1.5 bg-[#D4D9E2] rounded-xs" />
            <div className="w-3/4 h-1.5 bg-[#D4D9E2] rounded-xs" />
            <div className="w-5/6 h-1.5 bg-[#D4D9E2] rounded-xs" />
          </div>
          <div className="col-span-5 p-3 space-y-2">
            <div className="w-14 h-1.5 bg-[#1D4ED8]/70 rounded-xs" />
            <div className="w-4/5 h-2.5 bg-[#111317] rounded-xs" />
            <div className="space-y-1 pt-1">
              <div className="w-full h-1.5 bg-[#E2E6ED] rounded-xs" />
              <div className="w-11/12 h-1.5 bg-[#E2E6ED] rounded-xs" />
              <div className="w-2/3 h-1.5 bg-[#E2E6ED] rounded-xs" />
            </div>
            <div className="pt-2 space-y-1.5">
              <div className="h-5 border border-[#E4E6EB] rounded-xs px-1.5 flex items-center justify-between">
                <span className="text-[7px] font-mono text-[#1D4ED8]">GET</span>
                <span className="w-16 h-1 bg-[#CBD1DC] rounded-xs" />
              </div>
              <div className="h-5 border border-[#E4E6EB] rounded-xs px-1.5 flex items-center justify-between">
                <span className="text-[7px] font-mono text-[#15803D]">POST</span>
                <span className="w-14 h-1 bg-[#CBD1DC] rounded-xs" />
              </div>
            </div>
          </div>
          <div className="col-span-4 bg-[#111317] p-3 font-mono text-[8px] leading-relaxed text-[#CBD5E1]">
            <div className="text-[#60A5FA]">const spec = {'{'}</div>
            <div className="pl-2 text-white/80">auth: &apos;jwt&apos;,</div>
            <div className="pl-2 text-white/80">rbac: true,</div>
            <div className="pl-2 text-[#86EFAC]">status: 200</div>
            <div className="text-[#60A5FA]">{'};'}</div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'brand-grid-system') {
    return (
      <div className="w-full h-full bg-[#E8EBEF] p-5 flex items-center justify-center">
        <div className="w-full h-full grid grid-cols-3 gap-2">
          <div className="bg-[#111317] text-white p-3 rounded-xs flex flex-col justify-between">
            <span className="font-mono text-[8px] text-white/60">01 / INK</span>
            <span className="font-display text-2xl font-bold leading-none">Aa</span>
            <span className="font-mono text-[7px] text-white/50">#111317</span>
          </div>
          <div className="bg-[#1D4ED8] text-white p-3 rounded-xs flex flex-col justify-between">
            <span className="font-mono text-[8px] text-white/75">02 / SIGNAL</span>
            <div className="grid grid-cols-2 gap-1 w-8 h-8">
              <div className="bg-white rounded-xs" />
              <div className="bg-white/30 rounded-xs" />
              <div className="bg-white/30 rounded-xs" />
              <div className="bg-white rounded-xs" />
            </div>
            <span className="font-mono text-[7px] text-white/70">#1D4ED8</span>
          </div>
          <div className="bg-white border border-[#D4D9E2] text-[#111317] p-3 rounded-xs flex flex-col justify-between">
            <span className="font-mono text-[8px] text-[#666E80]">03 / GRID</span>
            <div className="grid grid-cols-4 gap-0.5 h-10">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="bg-[#ECEEF2]" />
              ))}
            </div>
            <span className="font-mono text-[7px] text-[#666E80]">8PT BASE</span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'vector-line-icons') {
    const glyphs = [
      <rect key="1" x="4" y="4" width="16" height="16" rx="2" />,
      <circle key="2" cx="12" cy="12" r="8" />,
      <polygon key="3" points="12 3 21 19 3 19" />,
      <path key="4" d="M4 12h16M12 4v16" />,
      <path key="5" d="M4 6h16M4 12h10M4 18h14" />,
      <path key="6" d="M5 12l5 5L20 7" />,
      <path key="7" d="M12 3l9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5" />,
      <path key="8" d="M7 17L17 7M9 7h8v8" />,
      <path key="9" d="M4 7a3 3 0 013-3h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3z" />,
      <path key="10" d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />,
      <path key="11" d="M6 3h12l2 6-8 12L4 9z" />,
      <path key="12" d="M4 19V5l8 7 8-7v14" />,
    ];
    return (
      <div className="w-full h-full bg-[#F3F4F6] p-5 flex items-center justify-center">
        <div className="grid grid-cols-4 gap-2 w-full h-full">
          {glyphs.map((g, i) => (
            <div
              key={i}
              className={`rounded-xs border flex items-center justify-center ${
                i === 6
                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                  : 'bg-white border-[#E1E4EA] text-[#111317]'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.6">
                {g}
              </svg>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'dashboard-dark-kit') {
    return (
      <div className="w-full h-full bg-[#111317] p-5 flex items-center justify-center">
        <div className="w-full h-full bg-[#181B22] border border-[#2A2F3B] rounded-md p-3 flex flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-2">
            {['99.98%', '1.42s', '14.8k'].map((v, i) => (
              <div key={i} className="bg-[#111317] border border-[#252A35] rounded-xs p-2">
                <div className="w-8 h-1 bg-white/25 rounded-xs" />
                <div className="font-mono text-[10px] text-white mt-1.5">{v}</div>
              </div>
            ))}
          </div>
          <div className="flex-1 bg-[#111317] border border-[#252A35] rounded-xs p-2.5 flex items-end gap-1.5">
            {['h-[28%]', 'h-[45%]', 'h-[38%]', 'h-[62%]', 'h-[54%]', 'h-[76%]', 'h-[68%]', 'h-[88%]', 'h-[72%]', 'h-[92%]'].map((hClass, i) => (
              <div
                key={i}
                className={`flex-1 rounded-t-xs ${hClass} ${i >= 7 ? 'bg-[#3B82F6]' : 'bg-white/20'}`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'editorial-mag-template') {
    return (
      <div className="w-full h-full bg-[#ECEEF2] p-5 flex items-center justify-center">
        <div className="w-full h-full bg-white border border-[#D8DCE3] rounded-md p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-[#111317] pb-1.5">
            <span className="font-display font-bold text-xs tracking-tight text-[#111317]">CHRONICLE</span>
            <span className="font-mono text-[8px] text-[#666E80]">ISSUE 09</span>
          </div>
          <div className="grid grid-cols-12 gap-3 my-auto py-2">
            <div className="col-span-7 space-y-2">
              <div className="font-display text-sm font-semibold leading-tight text-[#111317]">
                Form Follows Clarity in Modern Digital Publishing
              </div>
              <div className="space-y-1">
                <div className="w-full h-1 bg-[#D8DCE3]" />
                <div className="w-5/6 h-1 bg-[#D8DCE3]" />
                <div className="w-3/4 h-1 bg-[#D8DCE3]" />
              </div>
            </div>
            <div className="col-span-5 bg-[#111317] rounded-xs min-h-[70px] flex items-end p-2">
              <div className="w-5 h-5 bg-[#1D4ED8] rounded-xs" />
            </div>
          </div>
          <div className="flex justify-between font-mono text-[7px] text-[#666E80] border-t border-[#E4E6EB] pt-1.5">
            <span>ESSAYS · ARCHIVE</span>
            <span>68CH MEASURE</span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'mono-type-specimen') {
    return (
      <div className="w-full h-full bg-[#15181F] p-5 flex flex-col justify-between text-white">
        <div className="flex justify-between font-mono text-[9px] text-white/55">
          <span>SPECIMEN SHEET</span>
          <span>A2 / 300 DPI</span>
        </div>
        <div className="font-display text-5xl font-bold tracking-tight leading-none">
          Ag<span className="text-[#60A5FA]">01</span>
        </div>
        <div className="font-mono text-[9px] text-white/65 border-t border-white/15 pt-2 truncate">
          ABCDEFGHIJKLMNOPQRSTUVWXYZ · 0123456789
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#EEF0F4] p-6 flex flex-col justify-between border-b border-[#E4E6EB]">
      <div className="flex items-center justify-between font-mono text-[11px] text-[#666E80]">
        <span>{category || 'Digital Asset'}</span>
        <span>{fileType || 'FILE'}</span>
      </div>
      <div className="font-display text-lg font-semibold text-[#111317] line-clamp-2 leading-snug">
        {title}
      </div>
      <div className="w-10 h-0.5 bg-[#1D4ED8]" />
    </div>
  );
}

export function ProductArtwork({
  src,
  alt,
  category,
  fileType,
  priority = false,
  eager = false,
  className = '',
}: {
  src?: string;
  alt: string;
  category?: string;
  fileType?: string;
  priority?: boolean;
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (src?.startsWith('artwork://')) {
    const variant = src.replace('artwork://', '');
    return (
      <div className={`w-full aspect-[4/3] overflow-hidden bg-[#F2F3F5] ${className}`}>
        <StudioPlate variant={variant} title={alt} category={category} fileType={fileType} />
      </div>
    );
  }

  const validSrc =
    src && ((src.startsWith('/') && !src.startsWith('//')) || safeExternalHref(src))
      ? resolveAssetUrl(src)
      : '';

  if (!validSrc || failed) {
    return (
      <div className={`w-full aspect-[4/3] overflow-hidden bg-[#F2F3F5] ${className}`}>
        <StudioPlate variant="default" title={alt} category={category} fileType={fileType} />
      </div>
    );
  }

  return (
    <div className={`w-full aspect-[4/3] overflow-hidden bg-[#F2F3F5] ${className}`}>
      <img
        src={validSrc}
        alt={alt}
        width={800}
        height={600}
        referrerPolicy="no-referrer"
        loading={priority || eager ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}

export function UserAvatar({
  src,
  name,
  size = 'md',
  rounded = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'md' | 'xl';
}) {
  const [failed, setFailed] = useState(false);
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  };
  const radiusClass = rounded === 'xl' ? 'rounded-[12px]' : 'rounded-md';
  const fallbackBgClass = rounded === 'xl' ? 'bg-[#0B0F19] font-bold text-[17px]' : 'bg-[#111317] font-semibold';
  const initials = (name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const validSrc =
    src && ((src.startsWith('/') && !src.startsWith('//')) || safeExternalHref(src))
      ? resolveAssetUrl(src)
      : '';

  if (validSrc && !failed) {
    return (
      <img
        src={validSrc}
        alt={name}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizes[size]} ${radiusClass} object-cover border border-[#E4E6EB] shrink-0 bg-[#F2F3F5]`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizes[size]} ${radiusClass} ${fallbackBgClass} text-white font-display flex items-center justify-center shrink-0 tracking-tight`}
    >
      {initials || 'PM'}
    </div>
  );
}
