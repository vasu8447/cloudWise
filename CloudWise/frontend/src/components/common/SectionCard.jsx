import React from 'react';

export function SectionCard({ title, description, icon: Icon, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-header">
          <div>
            {title && (
              <h2 className="card-title">
                {Icon && <Icon size={17} style={{ color: 'var(--primary)' }} />}
                {title}
              </h2>
            )}
            {description && <p className="card-desc">{description}</p>}
          </div>
          {actions && <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
        </div>
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}

export default SectionCard;
