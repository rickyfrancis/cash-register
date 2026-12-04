import { useState } from 'react';
import { LEVELS } from '../lib/rounds';
import {
  describeTrend,
  formatPercent,
  formatSeconds,
  summarize,
  trend,
  type RoundRecord,
  type TimedResult,
} from '../lib/stats';
import { Sparkline } from './Sparkline';

interface Props {
  records: RoundRecord[];
  sessionStartedAt: number;
  bestTimed: TimedResult | null;
  onReset: () => void;
}

export function StatsPanel({ records, sessionStartedAt, bestTimed, onReset }: Props) {
  const [confirming, setConfirming] = useState(false);
  const session = summarize(records.filter((r) => r.at >= sessionStartedAt));
  const all = summarize(records);
  const t = trend(records);
  const byLevel = LEVELS.map((l) => ({ ...l, s: summarize(records.filter((r) => r.level === l.level)) })).filter(
    (l) => l.s.count > 0,
  );

  const rows: [string, (s: typeof all) => string][] = [
    ['Rounds', (s) => String(s.count)],
    ['First-try accuracy', (s) => formatPercent(s.accuracy)],
    ['Avg response', (s) => formatSeconds(s.avgMs)],
    ['Median response', (s) => formatSeconds(s.medianMs)],
  ];

  return (
    <div className="stats">
      <h2>Your stats</h2>
      {bestTimed && (
        <p className="stats__best">
          Rush hour high score: <strong>{bestTimed.score.toLocaleString('en-US')}</strong> ({bestTimed.firstTryCorrect} right first
          try, best streak {bestTimed.bestStreak})
        </p>
      )}
      <table className="stats-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Measure</span>
            </th>
            <th scope="col">Session</th>
            <th scope="col">All time</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, f]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{f(session)}</td>
              <td>{f(all)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {t ? (
        <p className="trend" data-testid="trend">
          {describeTrend(t)}
        </p>
      ) : (
        <p className="muted">Play 6 rounds to see whether you're getting faster.</p>
      )}

      <Sparkline records={records.slice(-30)} />

      {byLevel.length > 0 && (
        <table className="stats-table by-level">
          <caption>By level</caption>
          <thead>
            <tr>
              <th scope="col">Level</th>
              <th scope="col">Rounds</th>
              <th scope="col">Accuracy</th>
              <th scope="col">Avg</th>
            </tr>
          </thead>
          <tbody>
            {byLevel.map((l) => (
              <tr key={l.level}>
                <th scope="row">
                  {l.level}. {l.name}
                </th>
                <td>{l.s.count}</td>
                <td>{formatPercent(l.s.accuracy)}</td>
                <td>{formatSeconds(l.s.avgMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {records.length > 0 &&
        (confirming ? (
          <p className="reset-confirm">
            Clear all stats and your high score?{' '}
            <button
              type="button"
              className="danger"
              onClick={() => {
                onReset();
                setConfirming(false);
              }}
            >
              Yes, reset
            </button>{' '}
            <button type="button" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </p>
        ) : (
          <button type="button" className="link" onClick={() => setConfirming(true)}>
            Reset stats
          </button>
        ))}
    </div>
  );
}
