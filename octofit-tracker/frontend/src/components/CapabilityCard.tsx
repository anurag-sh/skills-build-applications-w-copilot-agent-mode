import { useEffect, useState, type ReactNode } from 'react';
import { getJson } from '../api/client.js';

type DataItem = Record<string, unknown>;
type Props = {
  title: string;
  description: string;
  endpoint: string;
  collection: string;
  emptyMessage: string;
  renderItem: (item: DataItem) => ReactNode;
};

function isDataItem(value: unknown): value is DataItem {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function CapabilityCard(props: Props) {
  const [items, setItems] = useState<DataItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    setError(null);
    getJson<Record<string, unknown>>(props.endpoint)
      .then((response) => {
        const collection = response[props.collection];
        if (!Array.isArray(collection) || !collection.every(isDataItem)) {
          throw new Error(`Invalid ${props.collection} response`);
        }
        return collection;
      })
      .then((results) => {
        if (!cancelled) setItems(results);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Unknown error');
      });

    return () => {
      cancelled = true;
    };
  }, [props.collection, props.endpoint]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{props.title}</h2>
        <p>{props.description}</p>
        {error ? (
          <p role="alert">Unable to load {props.title.toLowerCase()}: {error}</p>
        ) : items === null ? (
          <p role="status">Loading {props.title.toLowerCase()}…</p>
        ) : items.length === 0 ? (
          <p>{props.emptyMessage}</p>
        ) : (
          <ul>
            {items.map((item, index) => <li key={index}>{props.renderItem(item)}</li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
