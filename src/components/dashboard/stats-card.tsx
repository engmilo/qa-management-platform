interface StatsCardProps {
  label: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down';
}

export function StatsCard({ label, value, change, trend = 'up' }: StatsCardProps) {
  return (
    <div className="modern-card rounded-lg p-5 shadow-sm border-t-2 border-t-[#d8dee4]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-[#64748b] uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-[#1d2d3e] mt-1.5">{value}</p>
        </div>
        {change && (
          <span className={`text-xs font-normal px-1.5 py-0.5 rounded ${trend === 'up' ? 'bg-[#d8dee4]' text-[#3d8c36]' : 'bg-[#f5f7f9]' text-red-600'}`}>
            {change}
          </span>
        )}
      </div>
    </div>
  );
}
