export interface StatStripItem {
  label: string;
  value: string;
  valueClassName?: string;
}

interface StatStripProps {
  items: StatStripItem[];
  columnsClassName?: string;
  size?: 'compact' | 'default' | 'large';
}

export function StatStrip({
  items,
  columnsClassName = 'grid-cols-2 lg:grid-cols-4',
  size = 'default',
}: StatStripProps) {
  const paddingClass = size === 'compact' ? 'p-4' : size === 'large' ? 'p-6' : 'p-5';
  const labelClass =
    size === 'compact'
      ? 'text-[11px] text-[#666E80] truncate'
      : 'text-xs text-[#666E80]';
  const valueClass =
    size === 'compact'
      ? 'mt-1.5 font-mono text-xl font-semibold tabular-nums'
      : size === 'large'
        ? 'mt-2 font-mono text-3xl font-semibold tabular-nums'
        : 'mt-2 font-display text-2xl sm:text-3xl font-semibold font-mono tabular-nums';

  return (
    <div
      className={`grid ${columnsClassName} bg-white border border-[#E4E6EB] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E4E6EB]`}
    >
      {items.map((item) => (
        <div key={item.label} className={paddingClass}>
          <p className={labelClass}>{item.label}</p>
          <p className={`${valueClass} ${item.valueClassName ?? 'text-[#111317]'}`}>
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
