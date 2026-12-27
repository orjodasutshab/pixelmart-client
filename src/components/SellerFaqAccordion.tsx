import React, { useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SellerFaqItem {
  id: string;
  question: string;
  answer: string;
}

interface SellerFaqAccordionProps {
  items: SellerFaqItem[];
  defaultOpenId?: string;
}

export function SellerFaqAccordion({ items, defaultOpenId }: SellerFaqAccordionProps) {
  const baseId = useId();
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? items[0]?.id ?? null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const lastIndex = items.length - 1;
    if (lastIndex < 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = index === lastIndex ? 0 : index + 1;
      triggerRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = index === 0 ? lastIndex : index - 1;
      triggerRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      triggerRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      triggerRefs.current[lastIndex]?.focus();
    }
  };

  return (
    <div className="divide-y divide-[#E3E6F2] rounded-[24px] bg-white border border-[#E3E6F2] shadow-[0_14px_34px_-20px_rgba(67,56,202,0.18)] overflow-hidden">
      {items.map((item, index) => {
        const isOpen = openId === item.id;
        const triggerId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id}>
            <h3>
              <button
                ref={(el) => {
                  triggerRefs.current[index] = el;
                }}
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId((prev) => (prev === item.id ? null : item.id))}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className="w-full px-5 sm:px-7 py-5 text-left flex items-center justify-between gap-4 hover:bg-[#F8F7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5B21F6] transition-colors"
              >
                <span className="font-display text-[15.5px] sm:text-[17px] font-semibold text-[#0A0D14] leading-snug">
                  {item.question}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border transition-all duration-200 ${
                    isOpen
                      ? 'bg-[#5B21F6] border-[#5B21F6] text-white rotate-180'
                      : 'bg-[#F5F3FF] border-[#E3E6F2] text-[#5B21F6]'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={!isOpen}
              className="px-5 sm:px-7 pb-6 pt-0 text-[14.5px] text-[#434B61] leading-[1.68]"
            >
              <p className="max-w-[70ch]">{item.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
