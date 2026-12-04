import type { RoundRecord } from '../lib/stats';

/** Response times for recent rounds; misses are marked. Lower is faster. */
export function Sparkline({ records, width = 260, height = 56 }: { records: RoundRecord[]; width?: number; height?: number }) {
  if (records.length < 2) return null;
  const pad = 5;
  const max = Math.max(...records.map((r) => r.responseMs));
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (records.length - 1);
  const y = (ms: number) => pad + (1 - ms / max) * (height - 2 * pad);
  const points = records.map((r, i) => `${x(i).toFixed(1)},${y(r.responseMs).toFixed(1)}`).join(' ');

  return (
    <figure className="sparkline">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        role="img"
        aria-label={`Response times for the last ${records.length} rounds`}
      >
        <polyline points={points} fill="none" className="spark-line" />
        {records.map((r, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(r.responseMs)}
            r={r.firstTryCorrect ? 2.2 : 3.4}
            className={r.firstTryCorrect ? 'spark-hit' : 'spark-miss'}
          >
            <title>
              {(r.responseMs / 1000).toFixed(1)}s, {r.firstTryCorrect ? 'right on the first try' : 'missed'}
            </title>
          </circle>
        ))}
      </svg>
      <figcaption>
        Response time, last {records.length} rounds (higher is faster) · <span className="key-miss">●</span> missed
      </figcaption>
    </figure>
  );
}
