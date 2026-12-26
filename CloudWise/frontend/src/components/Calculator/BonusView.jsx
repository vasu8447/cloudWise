import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Layers, TrendingUp } from 'lucide-react';
import Badge from '../common/Badge';
import SectionCard from '../common/SectionCard';
import StatCard from '../common/StatCard';
import { formatCompactINR, formatINR } from '../../utils/formatters';

function formatMonth(m) {
  return m ? `Month ${m}` : 'Never (48m+)';
}

export function BonusView({ estimate }) {
  if (!estimate) {
    return (
      <SectionCard title="Break-Even & Mixed Plan">
        <div className="empty-state">Run an estimate on the Advisor view to unlock bonus analytics.</div>
      </SectionCard>
    );
  }

  const be = estimate.break_even;
  const mp = estimate.mixed_plan;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* BONUS #1: Break-Even Chart */}
      <SectionCard
        title="Bonus 1 · On-Premise Break-Even Chart (48 Months)"
        description={`On-premise upfront CapEx: ${formatINR(be.on_premise_one_time_capex)} (${be.on_premise_servers} server(s)) + ${formatINR(be.on_premise_monthly_opex)}/mo power, upkeep, storage & transfer.`}
        icon={TrendingUp}
      >
        <div className="grid-kpi" style={{ marginBottom: 16 }}>
          <StatCard
            label="vs On-Demand IaaS"
            value={formatMonth(be.break_even_month_vs_ondemand)}
            sub="Cumulative crossover point"
            tone={be.break_even_month_vs_ondemand && be.break_even_month_vs_ondemand <= 36 ? 'warning' : 'success'}
          />
          <StatCard
            label="vs Reserved IaaS"
            value={formatMonth(be.break_even_month_vs_reserved)}
            sub="40% off × 720 hrs/mo"
            tone="primary"
          />
          <StatCard
            label="vs Optimal Mixed Plan"
            value={formatMonth(be.break_even_month_vs_mixed)}
            sub={`${mp.reserved_instances}R + ${mp.max_ondemand_burst_instances}OD`}
            tone="accent"
          />
          <StatCard
            label="vs PaaS / SaaS"
            value={`${formatMonth(be.break_even_month_vs_paas)}`}
            sub={`SaaS: ${formatMonth(be.break_even_month_vs_saas)}`}
            tone="primary"
          />
        </div>

        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={be.series} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="month"
                tickFormatter={(m) => `M${m}`}
                tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
              />
              <YAxis
                tickFormatter={(v) => formatCompactINR(v)}
                tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
              />
              <Tooltip
                formatter={(val, name) => [formatINR(val, 0), name]}
                labelFormatter={(m) => `Month ${m}`}
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine
                x={36}
                stroke="var(--text-muted)"
                strokeDasharray="4 4"
                label={{ value: '36m Hardware Life', fontSize: 11, fill: 'var(--text-muted)' }}
              />
              <Line type="monotone" dataKey="on_premise" name="On-Premise (Cumulative)" stroke="#dc2626" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="iaas_on_demand" name="On-Demand IaaS" stroke="#2563eb" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="iaas_reserved" name="Reserved IaaS" stroke="#059669" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="iaas_mixed" name="Optimal Mixed" stroke="#7c3aed" strokeWidth={2.5} strokeDasharray="5 3" dot={false} />
              <Line type="monotone" dataKey="paas" name="PaaS" stroke="#f59e0b" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="saas" name="SaaS" stroke="#0891b2" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      {/* BONUS #2: Mixed Reserved + On-Demand Optimiser */}
      <SectionCard
        title="Bonus 2 · Optimal Mixed Plan (Reserved Base + On-Demand Peak)"
        description={`Automatically evaluated every combination of reserved base instances (0 → max) on ${mp.vm_name} to find the cheapest 30-day mix.`}
        icon={Layers}
        actions={
          <Badge variant="success">
            Best Mix: {mp.reserved_instances} Reserved + {mp.max_ondemand_burst_instances} On-Demand Burst
          </Badge>
        }
      >
        <div className="grid-kpi" style={{ marginBottom: 16 }}>
          <StatCard
            label="Optimal Reserved Base"
            value={`${mp.reserved_instances} inst`}
            sub={`${formatINR(mp.reserved_monthly_cost, 2)}/mo @ 40% off`}
            tone="success"
          />
          <StatCard
            label="On-Demand Peak Burst"
            value={`up to ${mp.max_ondemand_burst_instances} inst`}
            sub={`${formatINR(mp.ondemand_monthly_cost, 2)}/mo burst compute`}
            tone="primary"
          />
          <StatCard
            label="Saved vs Pure On-Demand"
            value={formatINR(mp.savings_vs_pure_ondemand, 2)}
            sub="Monthly compute savings"
            tone="success"
          />
          <StatCard
            label="Saved vs Pure Reserved"
            value={formatINR(mp.savings_vs_pure_reserved, 2)}
            sub={`Total bill: ${formatINR(mp.monthly_total, 2)}/mo`}
            tone="accent"
          />
        </div>

        <div className="chart-box-sm">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={mp.mix_sweep} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="reserved_instances"
                tickFormatter={(r) => `${r} Res`}
                tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
              />
              <YAxis
                tickFormatter={(v) => formatCompactINR(v)}
                tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
              />
              <Tooltip
                formatter={(val, name) => [formatINR(val, 2), name]}
                labelFormatter={(r) => `${r} Reserved Base Instance(s)`}
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="reserved_cost" name="Reserved Compute" stackId="mix" fill="#059669" />
              <Bar dataKey="ondemand_cost" name="On-Demand Burst" stackId="mix" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>
    </div>
  );
}

export default BonusView;
