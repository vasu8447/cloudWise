import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  IndianRupee,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
  Zap,
} from 'lucide-react';
import Badge from '../common/Badge';
import SectionCard from '../common/SectionCard';
import StatCard from '../common/StatCard';
import { formatCompactINR, formatINR, formatNumber, hourLabel } from '../../utils/formatters';

export function OverviewView({
  workload,
  onChangeWorkload,
  templates,
  estimate,
  loading,
  error,
  onRunEstimate,
  onApplyTemplate,
  onParsePrompt,
  aiLoading,
  aiNote,
  onSaveScenario,
  saving,
  activeScenarioId,
  onCopyShareUrl,
  onNavigate,
}) {
  const [prompt, setPrompt] = useState('');
  const [notes, setNotes] = useState('');
  const [showCurveEditor, setShowCurveEditor] = useState(true);

  const maxCurveVal = useMemo(
    () => Math.max(10, ...workload.traffic_curve.map((v) => Number(v) || 0)),
    [workload.traffic_curve]
  );

  const handleHourChange = (idx, raw) => {
    const val = raw === '' ? 0 : Math.max(0, Math.min(100000, Number(raw) || 0));
    const next = [...workload.traffic_curve];
    next[idx] = val;
    onChangeWorkload({ ...workload, template_id: null, traffic_curve: next });
  };

  const handleAiFill = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    await onParsePrompt(prompt.trim());
  };

  const chartData = useMemo(() => {
    if (!estimate) return [];
    return estimate.cost_comparison.map((row) => ({
      name: row.label
        .replace('On-Demand IaaS VM ', 'OD ')
        .replace('Reserved IaaS VM ', 'Res ')
        .replace('Mixed IaaS VM ', 'Mix ')
        .replace(' (Best Mix)', '')
        .replace('App Instance', '')
        .replace('Subscription', '')
        .replace('Server', ''),
      fullName: row.label,
      Compute: row.compute_cost,
      Storage: row.storage_cost,
      Transfer: row.transfer_cost,
      total: row.monthly_total,
    }));
  }, [estimate]);

  const bestCloud = useMemo(() => {
    if (!estimate) return null;
    return estimate.cost_comparison.find((r) => r.id === estimate.cheapest_cloud_option_id);
  }, [estimate]);

  const activeSim = useMemo(() => {
    if (!estimate) return null;
    return estimate.recommendation.service_model === 'PaaS'
      ? estimate.elasticity.paas
      : estimate.elasticity.best_iaas;
  }, [estimate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {activeScenarioId && (
        <div className="alert alert-info no-print" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Share2 size={16} />
            <span>
              Viewing saved scenario <strong className="mono">/scenario/{activeScenarioId}</strong>
            </span>
          </div>
          <button className="btn btn-sm" onClick={() => onCopyShareUrl(activeScenarioId)}>
            Copy Share Link
          </button>
        </div>
      )}

      {/* Optional Card-Free AI Prompt Helper */}
      <form className="ai-bar no-print" onSubmit={handleAiFill}>
        <Sparkles size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
        <input
          className="input"
          style={{ background: 'var(--surface)' }}
          placeholder="Optional AI Fill: e.g. 'College ERP for 1200 students, 200 GB storage, 500 req/s peak, data must stay on campus'"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={aiLoading || !prompt.trim()}>
          <Sparkles size={14} />
          {aiLoading ? 'Parsing...' : 'Auto-Fill Form'}
        </button>
      </form>
      {aiNote && <div className="alert alert-success no-print">{aiNote}</div>}

      {/* Workload Form */}
      <SectionCard
        title="Workload Profile"
        description="Enter your startup's usage or pick a template. All prices come from the fictional ABES Cloud rate card (₹ INR)."
        icon={Zap}
        actions={
          <>
            <button
              className="btn btn-sm"
              type="button"
              onClick={() => setShowCurveEditor((v) => !v)}
            >
              {showCurveEditor ? 'Hide 24h Curve' : 'Edit 24h Curve'}
            </button>
            <button
              className="btn btn-primary btn-sm"
              type="button"
              onClick={onRunEstimate}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              {loading ? 'Calculating...' : 'Estimate Costs'}
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Templates */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Quick Templates (fills 24-hour traffic curve &amp; defaults)
            </div>
            <div className="template-bar">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className={`tpl-pill ${workload.template_id === tpl.id ? 'active' : ''}`}
                  onClick={() => onApplyTemplate(tpl)}
                  title={tpl.description}
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="wl-name">Scenario Name</label>
              <input
                id="wl-name"
                className="input"
                value={workload.name}
                onChange={(e) => onChangeWorkload({ ...workload, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="wl-users">Total Users</label>
              <input
                id="wl-users"
                type="number"
                min={1}
                className="input"
                value={workload.users}
                onChange={(e) =>
                  onChangeWorkload({ ...workload, users: Math.max(1, Number(e.target.value) || 1) })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="wl-storage">Storage (GB · ₹2/GB-mo)</label>
              <input
                id="wl-storage"
                type="number"
                min={0}
                className="input"
                value={workload.storage_gb}
                onChange={(e) =>
                  onChangeWorkload({
                    ...workload,
                    storage_gb: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="wl-egress">Data Transfer Out (GB · ₹5/GB)</label>
              <input
                id="wl-egress"
                type="number"
                min={0}
                className="input"
                value={workload.data_out_gb}
                onChange={(e) =>
                  onChangeWorkload({
                    ...workload,
                    data_out_gb: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </div>
          </div>

          <div className="toggle-row">
            <label className={`toggle-chip ${workload.os_control_needed ? 'active' : ''}`}>
              <input
                type="checkbox"
                checked={workload.os_control_needed}
                onChange={(e) =>
                  onChangeWorkload({ ...workload, os_control_needed: e.target.checked })
                }
              />
              OS-level control needed (IaaS rule S1)
            </label>
            <label className={`toggle-chip ${workload.data_on_campus ? 'active' : ''}`}>
              <input
                type="checkbox"
                checked={workload.data_on_campus}
                onChange={(e) =>
                  onChangeWorkload({ ...workload, data_on_campus: e.target.checked })
                }
              />
              Data must stay on campus (D1/D2)
            </label>
            <label className={`toggle-chip ${workload.shared_consortium ? 'active' : ''}`}>
              <input
                type="checkbox"
                checked={workload.shared_consortium}
                onChange={(e) =>
                  onChangeWorkload({ ...workload, shared_consortium: e.target.checked })
                }
              />
              Shared consortium (Community rule D3)
            </label>
          </div>

          {showCurveEditor && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  24-Hour Traffic Curve (requests/sec for hours 00:00 – 23:00)
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  Peak: <strong>{formatNumber(Math.max(...workload.traffic_curve))} req/s</strong> ·
                  Avg:{' '}
                  <strong>
                    {formatNumber(
                      workload.traffic_curve.reduce((a, b) => a + (Number(b) || 0), 0) / 24,
                      1
                    )}{' '}
                    req/s
                  </strong>
                </span>
              </div>
              <div className="curve-editor">
                {workload.traffic_curve.map((val, idx) => (
                  <div key={idx} className="curve-cell">
                    <div className="curve-bar-wrap">
                      <div
                        className="curve-bar"
                        style={{ height: `${Math.max(4, ((Number(val) || 0) / maxCurveVal) * 100)}%` }}
                      />
                    </div>
                    <input
                      className="curve-input"
                      type="number"
                      min={0}
                      aria-label={`Traffic at ${hourLabel(idx)}`}
                      value={val}
                      onChange={(e) => handleHourChange(idx, e.target.value)}
                    />
                    <span className="curve-hour">{String(idx).padStart(2, '0')}h</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="alert alert-danger">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}
        </div>
      </SectionCard>

      {estimate && (
        <>
          {/* Recommendation Hero */}
          <div className="hero-rec">
            <div>
              <div className="hero-rec-label">CloudWise Recommendation · {estimate.workload.name}</div>
              <h2 className="hero-rec-title">
                <span>{estimate.recommendation.service_model}</span>
                <span style={{ opacity: 0.6 }}>+</span>
                <span>{estimate.recommendation.deployment_model} Cloud</span>
                <span className="hero-pill">
                  Rules {estimate.recommendation.triggered_service_rule.id} &amp;{' '}
                  {estimate.recommendation.triggered_deployment_rule.id}
                </span>
              </h2>
              <p className="hero-rec-text">{estimate.recommendation.combined_summary}</p>
              <div className="no-print" style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                <input
                  className="input"
                  style={{
                    maxWidth: 230,
                    background: 'rgba(255,255,255,0.12)',
                    borderColor: 'rgba(255,255,255,0.28)',
                    color: '#fff',
                  }}
                  placeholder="Optional scenario note..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <button
                  className="btn btn-success"
                  type="button"
                  disabled={saving}
                  onClick={() => onSaveScenario(notes)}
                >
                  <Save size={14} />
                  {saving ? 'Saving...' : 'Save & Share URL'}
                </button>
                <button
                  className="btn"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    borderColor: 'rgba(255,255,255,0.3)',
                    color: '#fff',
                  }}
                  type="button"
                  onClick={() => onNavigate('rules')}
                >
                  How we decide <ArrowRight size={14} />
                </button>
              </div>
            </div>

            <div className="hero-reasons">
              <div>
                <div style={{ fontWeight: 700, color: '#93c5fd', marginBottom: 2 }}>
                  Service Model ({estimate.recommendation.triggered_service_rule.id})
                </div>
                <div>{estimate.recommendation.service_reason}</div>
              </div>
              <div>
                <div style={{ fontWeight: 700, color: '#c4b5fd', marginBottom: 2 }}>
                  Deployment Model ({estimate.recommendation.triggered_deployment_rule.id})
                </div>
                <div>{estimate.recommendation.deployment_reason}</div>
              </div>
            </div>
          </div>

          {/* KPI Summary */}
          <div className="grid-kpi">
            <StatCard
              label="Cheapest Cloud Option"
              value={bestCloud ? formatINR(bestCloud.monthly_total) : '—'}
              sub={bestCloud ? `${bestCloud.label} / 30 days` : ''}
              icon={IndianRupee}
              tone="success"
            />
            <StatCard
              label="Peak Traffic"
              value={`${formatNumber(estimate.traffic_stats.peak_rps)} req/s`}
              sub={`Avg ${formatNumber(estimate.traffic_stats.avg_rps, 1)} · Ratio ${estimate.traffic_stats.peak_to_avg_ratio}×`}
              icon={Activity}
              tone="primary"
            />
            <StatCard
              label="Over-Provisioning Waste"
              value={activeSim ? `${activeSim.over_provisioning_waste_pct}%` : '—'}
              sub={activeSim ? `Saves ${formatINR(activeSim.monthly_savings)}/mo scaling` : ''}
              icon={Zap}
              tone="warning"
            />
            <StatCard
              label="SLA Breach Hours (1h delay)"
              value={activeSim ? `${activeSim.sla_breach_hours} hrs` : '0 hrs'}
              sub={
                activeSim && activeSim.sla_breach_hours > 0
                  ? activeSim.sla_breach_hour_labels.join(', ')
                  : 'No breaches detected'
              }
              icon={activeSim && activeSim.sla_breach_hours > 0 ? AlertTriangle : CheckCircle2}
              tone={activeSim && activeSim.sla_breach_hours > 0 ? 'danger' : 'success'}
            />
          </div>

          {/* Monthly Cost Stacked Chart */}
          <SectionCard
            title="30-Day Monthly Cost Breakdown (Compute + Storage + Transfer Out)"
            description="All simulated costs for a 30-day (720-hour) month using the fictional ABES Cloud rate card."
            icon={IndianRupee}
          >
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    formatter={(val, name) => [formatINR(val, 2), name]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Compute" stackId="cost" fill="#2563eb" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Storage" stackId="cost" fill="#10b981" />
                  <Bar dataKey="Transfer" stackId="cost" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          {/* Detailed Cost Table */}
          <SectionCard
            title="Monthly Cost Comparison Table (₹ INR)"
            description="Compute, Storage (₹2/GB-mo), and Data Transfer Out (₹5/GB) shown separately for every option."
          >
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Option</th>
                    <th>Model</th>
                    <th className="text-right">Compute / Sub</th>
                    <th className="text-right">Storage</th>
                    <th className="text-right">Data Transfer</th>
                    <th className="text-right">30-Day Total</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {estimate.cost_comparison.map((row) => (
                    <tr key={row.id} className={row.is_best_cloud ? 'row-best' : ''}>
                      <td style={{ fontWeight: 600 }}>
                        {row.label}{' '}
                        {row.is_best_cloud && <Badge variant="success">Lowest Cloud</Badge>}
                      </td>
                      <td>
                        <Badge
                          variant={
                            row.service_model === 'PaaS'
                              ? 'primary'
                              : row.service_model === 'SaaS'
                              ? 'accent'
                              : row.service_model === 'On-Premise'
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {row.service_model}
                        </Badge>
                      </td>
                      <td className="text-right mono">{formatINR(row.compute_cost, 2)}</td>
                      <td className="text-right mono">{formatINR(row.storage_cost, 2)}</td>
                      <td className="text-right mono">{formatINR(row.transfer_cost, 2)}</td>
                      <td className="text-right mono" style={{ fontWeight: 700 }}>
                        {formatINR(row.monthly_total, 2)}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}

export default OverviewView;
