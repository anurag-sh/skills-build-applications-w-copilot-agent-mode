import type { ReactNode } from 'react';

export type DataItem = Record<string, unknown>;
type Props = {
  title: string;
  description: string;
  items: DataItem[] | null;
  error: string | null;
  emptyMessage: string;
  renderItem: (item: DataItem) => ReactNode;
};

export function isDataItem(value: unknown): value is DataItem {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function CapabilityCard(props: Props) {
  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{props.title}</h2>
        <p>{props.description}</p>
        {props.error ? (
          <p role="alert">Unable to load {props.title.toLowerCase()}: {props.error}</p>
        ) : props.items === null ? (
          <p role="status">Loading {props.title.toLowerCase()}…</p>
        ) : props.items.length === 0 ? (
          <p>{props.emptyMessage}</p>
        ) : (
          <ul>
            {props.items.map((item, index) => <li key={index}>{props.renderItem(item)}</li>)}
          </ul>
        )}
      </div>
    </section>
  );
}
