import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard, isDataItem, type DataItem } from './CapabilityCard.js';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<DataItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<{ suggestions: unknown }>('/api/workouts/suggestions/mona%40example.com')
      .then(({ suggestions: results }) => {
        if (!Array.isArray(results) || !results.every(isDataItem)) {
          throw new Error('Invalid workout suggestions response');
        }
        if (!cancelled) setSuggestions(results);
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
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      items={suggestions}
      error={error}
      emptyMessage="No workout suggestions yet."
      renderItem={(workout) => `${String(workout.title)}${typeof workout.reason === 'string' ? ` — ${workout.reason}` : ''}`}
    />
  );
}
