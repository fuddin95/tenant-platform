import React from 'react';

export type PageHeaderProps = {
  readonly title: string;
  readonly description?: string;
  readonly actions?: React.ReactNode;
};

/**
 * PageHeader — the `.main-head` region at the top of a dashboard-style page
 * (vault, properties, applicants, …). Pure layout: a serif title, an
 * optional one-line description, and a right-aligned actions slot for
 * primary buttons. No data fetching — callers (views/containers) pass
 * everything in as props.
 */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="main-head">
      <div>
        <h1>{title}</h1>
        {description !== undefined && <p>{description}</p>}
      </div>
      {actions !== undefined && <div className="main-head-actions">{actions}</div>}
    </div>
  );
}
