import type { ReactNode } from 'react';

type Props<T extends object> = {
  title: string;
  description: string;
  emptyText: string;
  items: T[] | null;
  error: boolean;
  renderItem: (item: T) => ReactNode;
};

export function CapabilityCard<T extends object>({
  title,
  description,
  emptyText,
  items,
  error,
  renderItem,
}: Props<T>) {
  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {error ? (
          <p role="alert">Unable to load {title.toLowerCase()}. Please try again.</p>
        ) : items === null ? (
          <p role="status">Loading {title.toLowerCase()}...</p>
        ) : items.length === 0 ? (
          <p>{emptyText}</p>
        ) : (
          <ul className="list-group">
            {items.map((item, index) => (
              <li className="list-group-item" key={index}>{renderItem(item)}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
