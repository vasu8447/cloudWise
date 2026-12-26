import React from 'react';
import { BookOpen, CheckCircle2, Globe, Lock, Network, Users } from 'lucide-react';
import Badge from '../common/Badge';
import SectionCard from '../common/SectionCard';

const MODEL_ICONS = {
  Public: Globe,
  Private: Lock,
  Hybrid: Network,
  Community: Users,
};

export function ModelsView({ rulesData, deploymentModels, estimate }) {
  const activeServiceRuleId = estimate?.recommendation?.triggered_service_rule?.id;
  const activeDeployRuleId = estimate?.recommendation?.triggered_deployment_rule?.id;

  const rules = rulesData?.rules || [];
  const params = rulesData?.system_parameters;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* How We Decide Rules Table */}
      <SectionCard
        title='How We Decide — Transparent Rule Engine'
        description="Every recommendation rule is evaluated strictly in priority order. Highlighted rows matched your current workload."
        icon={BookOpen}
      >
        {params && (
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            <span>
              <strong>Active System Parameters:</strong> Target utilisation{' '}
              <strong className="mono">{Math.round(params.target_utilisation * 100)}%</strong> · Minimum{' '}
              <strong className="mono">{params.min_instances}</strong> instance · Scale-up delay{' '}
              <strong className="mono">{params.scale_up_delay_hours} hr</strong> · Month{' '}
              <strong className="mono">{params.month_days} days ({params.hours_per_month} hrs)</strong>
            </span>
          </div>
        )}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Category</th>
                <th>Condition</th>
                <th>Outcome</th>
                <th>Why</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => {
                const isSelected = r.id === activeServiceRuleId || r.id === activeDeployRuleId;
                return (
                  <tr key={r.id} className={isSelected ? 'row-active-rule' : ''}>
                    <td className="mono" style={{ fontWeight: 800 }}>{r.id}</td>
                    <td>
                      <Badge variant={r.category === 'service_model' ? 'primary' : 'accent'}>
                        {r.category === 'service_model' ? 'Service Model' : 'Deployment'}
                      </Badge>
                    </td>
                    <td style={{ fontWeight: 600 }}>{r.condition}</td>
                    <td><Badge variant={isSelected ? 'success' : 'neutral'}>{r.outcome}</Badge></td>
                    <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{r.explanation}</td>
                    <td>
                      {isSelected ? (
                        <Badge variant="success">
                          <CheckCircle2 size={12} /> Triggered
                        </Badge>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Deployment Models Comparison */}
      <SectionCard
        title="Cloud Deployment Models: Public, Private, Hybrid & Community"
        description="Compare ownership, security, scalability, cost efficiency, and ideal ABES/startup use cases."
      >
        <div className="grid-2">
          {deploymentModels.map((dm) => {
            const Icon = MODEL_ICONS[dm.model] || Globe;
            const isRecommended = estimate?.recommendation?.deployment_model === dm.model;
            return (
              <div
                key={dm.model}
                className="card"
                style={{
                  borderColor: isRecommended ? 'var(--primary)' : 'var(--border)',
                  boxShadow: isRecommended ? '0 0 0 2px var(--primary-soft)' : 'none',
                }}
              >
                <div className="card-header">
                  <div>
                    <h3 className="card-title">
                      <Icon size={17} style={{ color: 'var(--primary)' }} />
                      {dm.title}
                      {isRecommended && <Badge variant="success">Recommended</Badge>}
                    </h3>
                    <p className="card-desc">{dm.tagline}</p>
                  </div>
                </div>
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>{dm.description}</p>
                  <div style={{ fontSize: 12 }}>
                    <strong>Ownership:</strong> {dm.ownership}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {[
                      ['Security', dm.security_score],
                      ['Scalability', dm.scalability_score],
                      ['Cost Efficiency', dm.cost_efficiency_score],
                      ['Control', dm.control_score],
                    ].map(([label, score]) => (
                      <div key={label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 3 }}>
                          <span>{label}</span>
                          <strong className="mono">{score}%</strong>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${score}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid-2" style={{ gap: 10, fontSize: 12 }}>
                    <div>
                      <strong style={{ color: 'var(--success)' }}>Pros</strong>
                      <ul style={{ margin: '4px 0 0', paddingLeft: 16 }}>
                        {dm.pros.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <strong style={{ color: 'var(--danger)' }}>Cons</strong>
                      <ul style={{ margin: '4px 0 0', paddingLeft: 16 }}>
                        {dm.cons.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}

export default ModelsView;
