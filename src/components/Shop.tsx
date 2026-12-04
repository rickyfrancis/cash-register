const INK = '#2d1b4e';

/** Jars, boxes and bottles for the shelves: [x, width, height, colour, kind]. */
const TOP_SHELF: [number, number, number, string, 'jar' | 'box' | 'bottle'][] = [
  [640, 34, 46, '#ff5d5d', 'jar'],
  [682, 30, 60, '#3ecf8e', 'bottle'],
  [720, 44, 38, '#ffc93c', 'box'],
  [772, 34, 50, '#7a5cff', 'jar'],
  [814, 30, 64, '#ff8fc7', 'bottle'],
  [852, 46, 42, '#19b5a5', 'box'],
  [906, 34, 48, '#ff9a3c', 'jar'],
];
const LOW_SHELF: [number, number, number, string, 'jar' | 'box' | 'bottle'][] = [
  [636, 46, 40, '#4a90ff', 'box'],
  [690, 34, 52, '#ffc93c', 'jar'],
  [732, 30, 62, '#ff5d5d', 'bottle'],
  [770, 44, 36, '#3ecf8e', 'box'],
  [822, 34, 48, '#ff8fc7', 'jar'],
  [864, 30, 58, '#7a5cff', 'bottle'],
  [902, 40, 40, '#ff9a3c', 'box'],
];

function Product(props: { x: number; w: number; h: number; color: string; kind: string; shelfY: number }) {
  // Each product takes its turn to hop, so a little wave runs along the shelves.
  return (
    <g className="shop__product" style={{ animationDelay: `${((props.x - 600) / 360) * 1.2 + (props.shelfY > 200 ? 0.6 : 0)}s` }}>
      <ProductShape {...props} />
    </g>
  );
}

function ProductShape({ x, w, h, color, kind, shelfY }: { x: number; w: number; h: number; color: string; kind: string; shelfY: number }) {
  const y = shelfY - h;
  const s = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round' as const };
  if (kind === 'jar') {
    return (
      <g>
        <rect x={x} y={y + 8} width={w} height={h - 8} rx="8" fill={color} {...s} />
        <rect x={x + 3} y={y} width={w - 6} height="11" rx="4" fill="#fff6e0" {...s} />
        <rect x={x + 6} y={y + 20} width={w - 12} height={(h - 8) * 0.38} rx="3" fill="#fff6e0" opacity="0.85" />
      </g>
    );
  }
  if (kind === 'bottle') {
    return (
      <g>
        <path
          d={`M${x + w * 0.36} ${y} h${w * 0.28} v${h * 0.26} q${w * 0.36} ${h * 0.08} ${w * 0.36} ${h * 0.24} V${shelfY} H${x} V${y + h * 0.5} q0 -${h * 0.16} ${w * 0.36} -${h * 0.24} Z`}
          fill={color}
          {...s}
        />
        <rect x={x + 4} y={y + h * 0.56} width={w - 8} height={h * 0.24} fill="#fff6e0" opacity="0.85" />
      </g>
    );
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="4" fill={color} {...s} />
      <circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) * 0.26} fill="#fff6e0" opacity="0.9" />
    </g>
  );
}

/** The shop behind the counter: window, shelves, bunting and a swinging sign. Purely decorative. */
export function Shop({ rush = false }: { rush?: boolean }) {
  return (
    <svg className={`shop ${rush ? 'shop--rush' : ''}`} viewBox="0 0 1000 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <pattern id="wall-stripes" width="56" height="56" patternUnits="userSpaceOnUse">
          <rect width="56" height="56" className="shop__wall" />
          <rect width="28" height="56" className="shop__stripe" />
        </pattern>
        <clipPath id="window-clip">
          <rect x="52" y="78" width="236" height="170" rx="18" />
        </clipPath>
      </defs>
      <rect width="1000" height="360" fill="url(#wall-stripes)" />

      {/* window */}
      <g clipPath="url(#window-clip)">
        <rect x="52" y="78" width="236" height="170" className="shop__sky" />
        <g className="shop__rays" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.7">
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return <path key={i} d={`M${236 + Math.cos(a) * 34} ${124 + Math.sin(a) * 34} L${236 + Math.cos(a) * 44} ${124 + Math.sin(a) * 44}`} />;
          })}
        </g>
        <circle cx="236" cy="124" r="26" className="shop__sun" />
        <g className="shop__cloud shop__cloud--a" fill="#fff">
          <ellipse cx="100" cy="126" rx="30" ry="13" />
          <ellipse cx="122" cy="116" rx="20" ry="13" />
        </g>
        <g className="shop__cloud shop__cloud--b" fill="#fff">
          <ellipse cx="190" cy="170" rx="26" ry="11" />
          <ellipse cx="172" cy="162" rx="16" ry="10" />
        </g>
        <path d="M52 248 V214 Q110 176 170 212 Q230 184 288 216 V248 Z" className="shop__hill" />
      </g>
      <rect x="52" y="78" width="236" height="170" rx="18" fill="none" stroke={INK} strokeWidth="7" />
      <path d="M170 78 V248 M52 163 H288" stroke={INK} strokeWidth="5" />
      <rect x="38" y="244" width="264" height="16" rx="8" fill="#fff6e0" stroke={INK} strokeWidth="5" />

      {/* shelves */}
      {TOP_SHELF.map(([x, w, h, color, kind]) => (
        <Product key={x} x={x} w={w} h={h} color={color} kind={kind} shelfY={150} />
      ))}
      <rect x="616" y="150" width="344" height="16" rx="6" fill="#c98b4f" stroke={INK} strokeWidth="5" />
      {LOW_SHELF.map(([x, w, h, color, kind]) => (
        <Product key={x} x={x} w={w} h={h} color={color} kind={kind} shelfY={250} />
      ))}
      <rect x="616" y="250" width="344" height="16" rx="6" fill="#c98b4f" stroke={INK} strokeWidth="5" />

      {/* swinging sign */}
      <g className="shop__sign">
        <path d="M322 34 L336 70 M410 34 L396 70" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <rect x="310" y="68" width="112" height="46" rx="12" className="shop__signboard" stroke={INK} strokeWidth="5" />
        <text x="366" y="101" textAnchor="middle" fontSize="26" fontWeight="700" fill="#fff" letterSpacing="2">
          {rush ? 'RUSH!' : 'OPEN'}
        </text>
      </g>

      {/* awning */}
      <g stroke={INK} strokeWidth="5">
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${i * 80 - 20} 0 h80 v22 a40 30 0 0 1 -80 0 Z`} fill={i % 2 ? '#fff6e0' : '#ff5d5d'} />
        ))}
      </g>
    </svg>
  );
}
