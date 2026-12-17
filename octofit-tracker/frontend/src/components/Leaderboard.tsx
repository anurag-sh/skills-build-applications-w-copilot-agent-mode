import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard, isDataItem, type DataItem } from './CapabilityCard.js';

export default function Leaderboard() {
  const [entries, setEntries] = useState<DataItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<{ leaderboard: unknown }>('/api/leaderboard')
      .then(({ leaderboard }) => {
        if (!Array.isArray(leaderboard) || !leaderboard.every(isDataItem)) {
          throw new Error('Invalid leaderboard response');
        }
        if (!cancelled) setEntries(leaderboard);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Unknown error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      items={entries}
      error={error}
      emptyMessage="No leaderboard rankings yet."
      renderItem={(entry) => `#${String(entry.rank)} ${String(entry.teamName)}: ${String(entry.totalPoints)} points`}
    />
  );
}
