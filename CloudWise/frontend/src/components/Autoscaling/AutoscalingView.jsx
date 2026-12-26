import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertTriangle, CheckCircle2, IndianRupee, Server, Zap } from 'lucide-react';
import Badge from '../common/Badge';
import SectionCard from '../common/SectionCard';
import StatCard from '../common/StatCard';
import { formatINR, formatNumber } from '../../utils/formatters';

const SIM_OPTIONS = [
  { key: 'best_iaas', label: 'Best IaaS VM' },
  { key: 'paas', label: 'PaaS App Instance' },
  { key: 'iaas_small', label: 'IaaS VM Small (100 req/s)' },
  { key: 'iaas_medium', label: 'IaaS VM Medium (200 req/s)' },
  { key: 'iaas_large', label: 'IaaS VM Large (400 req/s)' },
];

export function AutoscalingView({ estimate }) {
  const [selectedKey, setSelectedKey] = useState('paas');

  const sim = useMemo(() => {
    if (!estimate) return null;
    return estimate.elasticity[selectedKey] || estimate.elasticity.best_iaas;
  }, [estimate, selectedKey]);

  if (!estimate || !sim) {
    return (
      <SectionCard title="Elasticity Simulator">
        <div className="empty-state">Run an estimate on the Advisor view to see the 24-hour simulation.</div>
      </SectionCard>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Option Picker */}
      <SectionCard
        title="Elasticity Simulator — 24-Hour Scaling Curve"
        description={`Formula: instances = max(${sim.min_instances}, ceil(req/s ÷ (${sim.instance_capacity_rps} × ${sim.target_utilisation_pct}%))) · ${sim.scale_up_delay_hours}-hour scale-up delay`}
        icon={Activity}
        actions={
          <div className="template-bar">
            {SIM_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`tpl-pill ${selectedKey === opt.key ? 'active' : ''}`}
                onClick={() => setSelectedKey(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid-kpi" style={{ marginBottom: 16 }}>
          <StatCard
            label="Over-Provisioning Waste"
            value={`${sim.over_provisioning_waste_pct}%`}
            sub={`${sim.total_fixed_instance_hours - sim.total_needed_instance_hours} wasted inst-hrs/day`}
            icon={Zap}
            tone="warning"
          />
          <StatCard
            label="Money Saved by Scaling"
            value={`${formatINR(sim.monthly_savings)}/mo`}
            sub={`${formatINR(sim.daily_savings)}/day vs fixed peak`}
            icon={IndianRupee}
            tone="success"
          />
          <StatCard
            label="Peak vs Fixed Provisioning"
            value={`${sim.peak_instances} inst`}
            sub={`${sim.option_label} · ₹${sim.hourly_rate}/hr`}
            icon={Server}
            tone="primary"
          />
          <StatCard
            label="SLA Breach Hours"
            value={`${sim.sla_breach_hours} hrs`}
            sub={
              sim.sla_breach_hours > 0
                ? `At: ${sim.sla_breach_hour_labels.join(', ')}`
                : 'Zero delay-induced breaches'
            }
            icon={sim.sla_breach_hours > 0 ? AlertTriangle : CheckCircle2}
            tone={sim.sla_breach_hours > 0 ? 'danger' : 'success'}
          />
        </div>

        {sim.sla_breach_hours > 0 ? (
          <div className="alert alert-danger" style={{ marginBottom: 16 }}>
            <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>{sim.sla_breach_hours} SLA breach hour(s) caused by the 1-hour scale-up delay:</strong>{' '}
              {sim.sla_breach_hour_labels.join(', ')}. During these hours traffic jumped faster than active
              instances could scale, because newly launched instances serve traffic only from the next hour.
            </div>
          </div>
        ) : (
          <div className="alert alert-success" style={{ marginBottom: 16 }}>
            <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>No SLA breach hours! Traffic never jumped above active capacity during this 24-hour curve.</span>
          </div>
        )}

        {/* Chart 1: Needed vs Active vs Fixed Peak */}
        <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>
          Instances Needed vs. Active (1-hr Scale-Up Delay) vs. Fixed Peak Provisioning
        </div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={sim.hourly} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                type="stepAfter"
                dataKey="fixed_peak_instances"
                name="Fixed Peak Provisioned"
                fill="rgba(245, 158, 11, 0.14)"
                stroke="#f59e0b"
                strokeDasharray="6 4"
                strokeWidth={2}
              />
              <Area
                type="stepAfter"
                dataKey="instances_needed"
                name="Instances Needed"
                fill="rgba(37, 99, 235, 0.18)"
                stroke="#2563eb"
                strokeWidth={2.5}
              />
              <Line
                type="stepAfter"
                dataKey="active_instances"
                name="Active Instances (1h delay)"
                stroke="#dc2626"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (!payload.sla_breach) return <g key={payload.hour} />;
                  return (
                    <circle
                      key={payload.hour}
                      cx={cx}
                      cy={cy}
                      r={5.5}
                      fill="#dc2626"
                      stroke="#fff"
                      strokeWidth={2}
                    />
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      {/* Chart 2: RPS & Utilisation */}
      <div className="grid-2">
        <SectionCard title="24-Hour Incoming Traffic (req/s)" description={`Min ${formatNumber(sim.min_rps)} · Avg ${formatNumber(sim.avg_rps, 1)} · Peak ${formatNumber(sim.peak_rps)} req/s`}>
          <div className="chart-box-sm">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sim.hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval={2} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  formatter={(v) => [`${v} req/s`, 'Traffic']}
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}
                />
                <Area type="monotone" dataKey="rps" fill="rgba(124, 58, 237, 0.18)" stroke="#7c3aed" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Effective Active Utilisation (%)" description="Against the mandatory 70% target utilisation threshold">
          <div className="chart-box-sm">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={sim.hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} interval={2} />
                <YAxis domain={[0, (max) => Math.max(110, Math.ceil(max / 10) * 10)]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  formatter={(v) => [`${v}%`, 'Utilisation']}
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}
                />
                <ReferenceLine y={sim.target_utilisation_pct} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: '70% Target', fontSize: 11, fill: '#d97706' }} />
                <ReferenceLine y={100} stroke="#dc2626" strokeDasharray="3 3" label={{ value: '100% Cap', fontSize: 11, fill: '#dc2626' }} />
                <Area type="monotone" dataKey="utilisation_pct" fill="rgba(16, 185, 129, 0.16)" stroke="#059669" strokeWidth={2.5} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Hourly Log Table */}
      <SectionCard title="Hourly Simulation Breakdown (24 Hours)" description="Rows highlighted in red indicate SLA breaches caused by the 1-hour scale-up delay.">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hour</th>
                <th className="text-right">Req/s</th>
                <th className="text-right">Needed</th>
                <th className="text-right">Active (1h delay)</th>
                <th className="text-right">Fixed Peak</th>
                <th className="text-right">Over-Prov</th>
                <th className="text-right">Util %</th>
                <th>SLA Status</th>
                <th className="text-right">Elastic ₹/hr</th>
              </tr>
            </thead>
            <tbody>
              {sim.hourly.map((pt) => (
                <tr key={pt.hour} className={pt.sla_breach ? 'row-breach' : ''}>
                  <td className="mono" style={{ fontWeight: 600 }}>{pt.label}</td>
                  <td className="text-right mono">{pt.rps}</td>
                  <td className="text-right mono" style={{ fontWeight: 700 }}>{pt.instances_needed}</td>
                  <td className="text-right mono">{pt.active_instances}</td>
                  <td className="text-right mono">{pt.fixed_peak_instances}</td>
                  <td className="text-right mono">{pt.over_provisioned_instances}</td>
                  <td className="text-right mono">{pt.utilisation_pct}%</td>
                  <td>
                    {pt.sla_breach ? (
                      <Badge variant="danger">SLA BREACH (-{pt.shortfall_instances})</Badge>
                    ) : (
                      <Badge variant="success">OK</Badge>
                    )}
                  </td>
                  <td className="text-right mono">{formatINR(pt.elastic_hourly_cost, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

export default AutoscalingView;
