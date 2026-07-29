interface EmptyStateProps {
  title: string;
  description?: string;
  tone?: 'neutral' | 'danger';
}

export function EmptyState({ title, description, tone = 'neutral' }: EmptyStateProps) {
  return (
    <div className={`empty-state empty-state--${tone}`}>
      <p className="empty-state-title">{title}</p>
      {description && <p className="empty-state-desc">{description}</p>}
    </div>
  );
}
