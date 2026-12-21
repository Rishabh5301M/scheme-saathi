interface AffordabilityArcGaugeProps {
  ratioPct: number;
  limitPct: number;
}

const SEGMENT_COUNT = 22;
const CENTER_X = 110;
const CENTER_Y = 98;
const INNER_RADIUS = 64;
const OUTER_RADIUS = 82;

export function AffordabilityArcGauge({ ratioPct, limitPct }: AffordabilityArcGaugeProps) {
  const clamped = Math.max(0, Math.min(100, ratioPct));
  const activeSegments = Math.round((clamped / 100) * SEGMENT_COUNT);

  const segmentColor = (index: number): string => {
    const pctAtSegment = ((index + 1) / SEGMENT_COUNT) * 100;
    if (pctAtSegment > limitPct) return '#B91C1C'; // muted crimson > 40%
    if (pctAtSegment >= 30) return '#B45309'; // muted amber 30-40%
    return '#0F5C5C'; // deep forest teal < 30%
  };

  const statusTextColor =
    clamped > limitPct
      ? '#B91C1C'
      : clamped >= 30
        ? '#B45309'
        : '#0F5C5C';

  return (
    <div className="relative mx-auto flex w-full max-w-[220px] flex-col items-center">
      <svg
        viewBox="0 0 220 112"
        className="w-full overflow-visible"
        role="img"
        aria-label={`EMI to income ratio ${clamped.toFixed(1)} percent, limit ${limitPct.toFixed(0)} percent`}
      >
        {Array.from({ length: SEGMENT_COUNT }).map((_, i) => {
          // Spread 180deg from left (PI) to right (0)
          const t = i / (SEGMENT_COUNT - 1);
          const angle = Math.PI - t * Math.PI;
          const x1 = CENTER_X + Math.cos(angle) * INNER_RADIUS;
          const y1 = CENTER_Y - Math.sin(angle) * INNER_RADIUS;
          const x2 = CENTER_X + Math.cos(angle) * OUTER_RADIUS;
          const y2 = CENTER_Y - Math.sin(angle) * OUTER_RADIUS;
          const filled = i < activeSegments;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={filled ? segmentColor(i) : 'rgba(31, 27, 22, 0.12)'}
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          );
        })}

        <text
          x={CENTER_X}
          y={CENTER_Y - 18}
          textAnchor="middle"
          fill={statusTextColor}
          className="font-mono tabular-nums"
          style={{ fontSize: '26px', fontWeight: 600 }}
        >
          {clamped.toFixed(1)}%
        </text>
        <text
          x={CENTER_X}
          y={CENTER_Y}
          textAnchor="middle"
          fill="#6F665B"
          className="font-mono tabular-nums"
          style={{ fontSize: '11px', fontWeight: 500 }}
        >
          / {limitPct.toFixed(0)}% max
        </text>
      </svg>
    </div>
  );
}
