import React from 'react';

export type StatusBadgeKind = 'ready' | 'wait' | 'out' | 'paid' | 'unpaid' | 'info';

interface StatusBadgeProps {
  kind: StatusBadgeKind;
  children: React.ReactNode;
  className?: string;
}

const KIND_CLASSES: Record<StatusBadgeKind, string> = {
  ready: 'bg-status-ok-bg text-status-ok-text',
  paid: 'bg-status-ok-bg text-status-ok-text',
  wait: 'bg-status-wait-bg text-status-wait-text',
  out: 'bg-status-out-bg text-status-out-text',
  unpaid: 'bg-status-neutral-bg text-status-neutral-text',
  info: 'bg-status-neutral-bg text-status-neutral-text',
};

export function StatusBadge({ kind, children, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${KIND_CLASSES[kind]} ${className}`}
    >
      {children}
    </span>
  );
}
