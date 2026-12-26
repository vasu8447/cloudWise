import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Copy, ExternalLink, GitCompare, Trash2 } from 'lucide-react';
import Badge from '../common/Badge';
import SectionCard from '../common/SectionCard';
import { formatDateTime, formatINR, formatNumber, hourLabel } from '../../utils/formatters';

export function ScenariosView({
  scenarios,
  onOpenScenario,
  onDeleteScenario,
  onCopyShareUrl,
  onCompare,
  comparison,
  comparing,
}) {
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');

  useEffect(() => {
    if (scenarios.length >= 1 && !leftId) setLeftId(scenarios[0].id);
    if (scenarios.length >= 2 && !rightId) setRightId(scenarios[1].id);
  }, [scenarios, leftId, rightId]);

  const overlaidCurve = useMemo(() => {
    if (!comparison) return [];
    return Array.from({ length: 24 }, (_, h) => ({
      hour: hourLabel(h),
      left: comparison.left.workload.traffic_curve[h],
      right: comparison.right.workload.traffic_curve[h],
    }));
  }, [comparison]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <SectionCard
        title="Saved Cloud Scenarios"
        description="Stored in your stateless cloud database (Neon / Supabase Postgres via DATABASE_URL, or SQLite locally). Every scenario has a shareable /scenario/{id} URL."
        icon={GitCompare}
      >
        {scenarios.length === 0 ? (
          <div className="empty-state">
            No saved scenarios yet. Go to <strong>Advisor &amp; Cost Estimator</strong>, click{' '}
            <strong>Save &amp; Share URL</strong>, and it will appear here with a unique link!
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th>Recommendation</th>
                  <th className="text-right">Peak RPS</th>
                  <th className="text-right">Users</th>
                  <th className="text-right">Lowest Cloud</th>
                  <th className="text-right">On-Premise</th>
                  <th>Saved</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.map((sc) => (
                  <tr key={sc.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{sc.name}</div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        /scenario/{sc.id}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <Badge variant="primary">{sc.recommended_service_model}</Badge>
                        <Badge variant="accent">{sc.recommended_deployment_model}</Badge>
                      </div>
                    </td>
                    <td className="text-right mono">{formatNumber(sc.peak_rps)}</td>
                    <td className="text-right mono">{formatNumber(sc.users)}</td>
                    <td className="text-right mono" style={{ fontWeight: 700 }}>
                      {formatINR(sc.cheapest_cloud_total)}
                    </td>
                    <td className="text-right mono">{formatINR(sc.on_premise_total)}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatDateTime(sc.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-sm"
                          title="Open scenario"
                          onClick={() => onOpenScenario(sc.id)}
                        >
                          <ExternalLink size={13} /> Open
                        </button>
                        <button
                          className="icon-btn"
                          title="Copy share URL"
                          onClick={() => onCopyShareUrl(sc.id)}
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          className="icon-btn"
                          style={{ color: 'var(--danger)' }}
                          title="Delete scenario"
                          onClick={() => onDeleteScenario(sc.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Side-by-Side Comparison */}
      <SectionCard
        title="Side-by-Side Comparison"
        description="Pick any two saved scenarios to compare recommendations, costs, traffic curves, and SLA breach hours."
        icon={GitCompare}
      >
        {scenarios.length < 2 ? (
          <div className="empty-state">
            Save at least <strong>two scenarios</strong> to unlock side-by-side comparison.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-grid" style={{ alignItems: 'end' }}>
              <div className="field">
                <label>Scenario A</label>
                <select className="select" value={leftId} onChange={(e) => setLeftId(e.target.value)}>
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Scenario B</label>
                <select className="select" value={rightId} onChange={(e) => setRightId(e.target.value)}>
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <button
                  className="btn btn-primary"
                  disabled={!leftId || !rightId || leftId === rightId || comparing}
                  onClick={() => onCompare(leftId, rightId)}
                >
                  <GitCompare size={14} />
                  {comparing ? 'Comparing...' : 'Compare Scenarios'}
                </button>
              </div>
            </div>

            {comparison && (
              <>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Metric</th>
                        <th>{comparison.left.name}</th>
                        <th>{comparison.right.name}</th>
                        <th className="text-right">Delta (B − A)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Service + Deployment</td>
                        <td>
                          <Badge variant="primary">{comparison.left.recommended_service_model}</Badge>{' '}
                          <Badge variant="accent">{comparison.left.recommended_deployment_model}</Badge>
                        </td>
                        <td>
                          <Badge variant="primary">{comparison.right.recommended_service_model}</Badge>{' '}
                          <Badge variant="accent">{comparison.right.recommended_deployment_model}</Badge>
                        </td>
                        <td className="text-right">—</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Lowest Cloud Bill (30d)</td>
                        <td className="mono">{formatINR(comparison.left.cheapest_cloud_total, 2)}</td>
                        <td className="mono">{formatINR(comparison.right.cheapest_cloud_total, 2)}</td>
                        <td className="text-right mono" style={{ fontWeight: 700, color: comparison.deltas.cheapest_cloud_diff <= 0 ? 'var(--success)' : 'var(--danger)' }}>
                          {comparison.deltas.cheapest_cloud_diff >= 0 ? '+' : ''}
                          {formatINR(comparison.deltas.cheapest_cloud_diff, 2)}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>On-Premise Monthly</td>
                        <td className="mono">{formatINR(comparison.left.on_premise_total, 2)}</td>
                        <td className="mono">{formatINR(comparison.right.on_premise_total, 2)}</td>
                        <td className="text-right mono">
                          {comparison.deltas.on_premise_diff >= 0 ? '+' : ''}
                          {formatINR(comparison.deltas.on_premise_diff, 2)}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Peak Traffic (req/s)</td>
                        <td className="mono">{formatNumber(comparison.left.peak_rps)}</td>
                        <td className="mono">{formatNumber(comparison.right.peak_rps)}</td>
                        <td className="text-right mono">
                          {comparison.deltas.peak_rps_diff >= 0 ? '+' : ''}
                          {formatNumber(comparison.deltas.peak_rps_diff)}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>Users</td>
                        <td className="mono">{formatNumber(comparison.left.workload.users)}</td>
                        <td className="mono">{formatNumber(comparison.right.workload.users)}</td>
                        <td className="text-right mono">
                          {comparison.deltas.users_diff >= 0 ? '+' : ''}
                          {formatNumber(comparison.deltas.users_diff)}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 600 }}>SLA Breach Hours</td>
                        <td className="mono">{comparison.left.sla_breach_hours} hrs</td>
                        <td className="mono">{comparison.right.sla_breach_hours} hrs</td>
                        <td className="text-right mono">
                          {comparison.deltas.sla_breach_diff >= 0 ? '+' : ''}
                          {comparison.deltas.sla_breach_diff} hrs
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="chart-box-sm">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overlaidCurve}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="hour" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval={2} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line type="monotone" dataKey="left" name={comparison.left.name} stroke="#2563eb" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="right" name={comparison.right.name} stroke="#7c3aed" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export default ScenariosView;
