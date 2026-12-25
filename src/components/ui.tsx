import type { ReactNode } from 'react';

export function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="ext" aria-hidden="true">↗</span>
    </a>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'red' | 'amber' | 'green' | 'blue'; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="steps">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ol>
  );
}

export function Callout({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'ok'; title?: string; children: ReactNode }) {
  return (
    <div className={`callout callout-${tone}`} role={tone === 'warn' ? 'note' : undefined}>
      {title && <strong className="callout-title">{title}</strong>}
      <div>{children}</div>
    </div>
  );
}

export function NextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div className="next-row">
      <a className="btn btn-primary" href={`#/${to}`}>
        {children} →
      </a>
    </div>
  );
}
