import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard, isDataItem, type DataItem } from './CapabilityCard.js';

export default function Teams() {
  const [teams, setTeams] = useState<DataItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getJson<{ teams: unknown }>('/api/teams')
      .then(({ teams: results }) => {
        if (!Array.isArray(results) || !results.every(isDataItem)) {
          throw new Error('Invalid teams response');
        }
        if (!cancelled) setTeams(results);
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
      title="Teams"
      description="Manage teams and members."
      items={teams}
      error={error}
      emptyMessage="No teams yet."
      renderItem={(team) => `${String(team.name)}${Array.isArray(team.members) && team.members.length > 0 ? ` — ${team.members.map(String).join(', ')}` : ''}`}
    />
  );
}
