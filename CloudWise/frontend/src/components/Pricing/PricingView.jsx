import React, { useEffect, useState } from 'react';
import { IndianRupee, RotateCcw, Save, Settings } from 'lucide-react';
import Badge from '../common/Badge';
import SectionCard from '../common/SectionCard';
import { formatINR } from '../../utils/formatters';

export function PricingView({ config, onUpdateConfig, onResetConfig, saving }) {
  const [draft, setDraft] = useState(config);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  if (!draft) {
    return (
      <SectionCard title="ABES Cloud Rate Card">
        <div className="empty-state">Loading rate card from backend...</div>
      </SectionCard>
    );
  }

  const sp = draft.system_parameters;
  const rc = draft.rate_card;

  const setParam = (key, val) => {
    setDraft({
      ...draft,
      system_parameters: { ...sp, [key]: val },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Mandatory System Parameters */}
      <SectionCard
        title="Mandatory System Parameters (Single Config File)"
        description="Stored in backend/app/data/abes_cloud_pricing.json — easy to edit live during viva evaluation."
        icon={Settings}
        actions={
          <>
            <button className="btn btn-sm" onClick={onResetConfig} disabled={saving}>
              <RotateCcw size={14} /> Reset Official Defaults
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => onUpdateConfig(draft)} disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save Parameters'}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="field">
            <label>Target Utilisation (0.1 – 1.0)</label>
            <input
              type="number"
              step="0.05"
              min="0.1"
              max="1"
              className="input mono"
              value={sp.target_utilisation}
              onChange={(e) => setParam('target_utilisation', Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Minimum Instances (every hour)</label>
            <input
              type="number"
              min="1"
              className="input mono"
              value={sp.min_instances}
              onChange={(e) => setParam('min_instances', Math.max(1, Number(e.target.value)))}
            />
          </div>
          <div className="field">
            <label>Scale-Up Delay (hours)</label>
            <input
              type="number"
              min="0"
              className="input mono"
              value={sp.scale_up_delay_hours}
              onChange={(e) => setParam('scale_up_delay_hours', Math.max(0, Number(e.target.value)))}
            />
          </div>
          <div className="field">
            <label>Month Duration (hours)</label>
            <input
              type="number"
              min="24"
              className="input mono"
              value={sp.hours_per_month}
              onChange={(e) => setParam('hours_per_month', Number(e.target.value))}
            />
          </div>
        </div>
      </SectionCard>

      {/* Official Rate Card Table */}
      <SectionCard
        title="ABES Cloud Fictional Rate Card (₹ INR)"
        description={`${draft.provider_name} · ${draft.region} · Last updated ${draft.last_updated}. All costs are simulated and nothing is really charged.`}
        icon={IndianRupee}
        actions={<Badge variant="accent">v{draft.version}</Badge>}
      >
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Option</th>
                <th>Specs / Notes</th>
                <th className="text-right">Price</th>
                <th className="text-right">Capacity</th>
              </tr>
            </thead>
            <tbody>
              {rc.iaas_vms.map((vm) => (
                <tr key={vm.id}>
                  <td style={{ fontWeight: 600 }}>{vm.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{vm.specs}</td>
                  <td className="text-right mono" style={{ fontWeight: 700 }}>₹{vm.price_per_hour} / hour</td>
                  <td className="text-right mono">{vm.capacity_rps} req/s</td>
                </tr>
              ))}
              <tr>
                <td style={{ fontWeight: 600 }}>Reserved IaaS (any size)</td>
                <td style={{ color: 'var(--text-secondary)' }}>Charged for all 720 hours of the month</td>
                <td className="text-right mono" style={{ fontWeight: 700 }}>{Math.round(rc.reserved_iaas_discount * 100)}% off</td>
                <td className="text-right">Same as on-demand</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>{rc.paas.name}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{rc.paas.specs}</td>
                <td className="text-right mono" style={{ fontWeight: 700 }}>₹{rc.paas.price_per_hour} / hour</td>
                <td className="text-right mono">{rc.paas.capacity_rps} req/s</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>{rc.saas.name}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{rc.saas.specs}</td>
                <td className="text-right mono" style={{ fontWeight: 700 }}>₹{rc.saas.price_per_user_month} / user / mo</td>
                <td className="text-right">Unlimited</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>{rc.on_premise.name}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{rc.on_premise.specs}</td>
                <td className="text-right mono" style={{ fontWeight: 700 }}>
                  {formatINR(rc.on_premise.one_time_cost)} / {rc.on_premise.amortisation_months} mo + {formatINR(rc.on_premise.monthly_power_upkeep)}/mo
                </td>
                <td className="text-right mono">{rc.on_premise.capacity_rps} req/s</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Storage</td>
                <td style={{ color: 'var(--text-secondary)' }}>Persistent disk / block storage</td>
                <td className="text-right mono" style={{ fontWeight: 700 }}>₹{rc.storage_per_gb_month} / GB-month</td>
                <td className="text-right">—</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600 }}>Data transfer out</td>
                <td style={{ color: 'var(--text-secondary)' }}>Outbound internet egress</td>
                <td className="text-right mono" style={{ fontWeight: 700 }}>₹{rc.data_transfer_out_per_gb} / GB</td>
                <td className="text-right">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

export default PricingView;
