import React, { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import Header from './components/Layout/Header';
import Sidebar from './components/Layout/Sidebar';
import OverviewView from './components/Dashboard/OverviewView';
import AutoscalingView from './components/Autoscaling/AutoscalingView';
import BonusView from './components/Calculator/BonusView';
import ScenariosView from './components/Scenarios/ScenariosView';
import ModelsView from './components/DeploymentModels/ModelsView';
import PricingView from './components/Pricing/PricingView';

const DEFAULT_WORKLOAD = {
  name: 'College ERP (ABES)',
  template_id: 'college_erp',
  users: 800,
  traffic_curve: [
    15, 10, 8, 8, 12, 25,
    65, 140, 290, 420, 480, 450,
    280, 360, 440, 410, 260, 150,
    110, 130, 120, 85, 50, 25,
  ],
  storage_gb: 250,
  data_out_gb: 400,
  os_control_needed: false,
  data_on_campus: true,
  shared_consortium: false,
};

function readScenarioIdFromUrl() {
  const m = window.location.pathname.match(/^\/scenario\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : null;
}

export function App() {
  const [activeView, setActiveView] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('cw-theme') || 'light');

  const [health, setHealth] = useState(null);
  const [config, setConfig] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [rulesData, setRulesData] = useState(null);
  const [deploymentModels, setDeploymentModels] = useState([]);
  const [scenarios, setScenarios] = useState([]);

  const [workload, setWorkload] = useState(DEFAULT_WORKLOAD);
  const [estimate, setEstimate] = useState(null);
  const [activeScenarioId, setActiveScenarioId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pricingSaving, setPricingSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [error, setError] = useState('');

  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cw-theme', theme);
  }, [theme]);

  const runEstimate = useCallback(async (wl) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.estimate(wl);
      setEstimate(res);
    } catch (err) {
      setError(err.message || 'Could not calculate estimate.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshScenarios = useCallback(async () => {
    try {
      const list = await api.listScenarios();
      setScenarios(list);
    } catch {
      // ignore initial offline error
    }
  }, []);

  const loadScenarioById = useCallback(
    async (id) => {
      try {
        const rec = await api.getScenario(id);
        setWorkload(rec.workload);
        setEstimate(rec.estimate);
        setActiveScenarioId(rec.id);
        setActiveView('overview');
        window.history.pushState({}, '', `/scenario/${rec.id}`);
        showToast(`Loaded scenario /scenario/${rec.id}`);
      } catch (err) {
        setError(`Scenario '${id}' not found.`);
        showToast(`Scenario '${id}' not found.`);
      }
    },
    [showToast]
  );

  // Initial bootstrap
  useEffect(() => {
    async function init() {
      const [hRes, cRes, tRes, rRes, dRes, sRes] = await Promise.allSettled([
        api.health(),
        api.getPricing(),
        api.getTemplates(),
        api.getRules(),
        api.getDeploymentModels(),
        api.listScenarios(),
      ]);

      if (hRes.status === 'fulfilled') setHealth(hRes.value);
      if (cRes.status === 'fulfilled') setConfig(cRes.value);
      if (tRes.status === 'fulfilled') setTemplates(tRes.value.templates || []);
      if (rRes.status === 'fulfilled') setRulesData(rRes.value);
      if (dRes.status === 'fulfilled') setDeploymentModels(dRes.value);
      if (sRes.status === 'fulfilled') setScenarios(sRes.value);

      const urlId = readScenarioIdFromUrl();
      if (urlId) {
        await loadScenarioById(urlId);
      } else {
        await runEstimate(DEFAULT_WORKLOAD);
      }
    }
    init();

    const onPop = () => {
      const id = readScenarioIdFromUrl();
      if (id) loadScenarioById(id);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [loadScenarioById, runEstimate]);

  const handleApplyTemplate = (tpl) => {
    const next = {
      ...workload,
      name: tpl.name,
      template_id: tpl.id,
      users: tpl.default_users,
      storage_gb: tpl.default_storage_gb,
      data_out_gb: tpl.default_data_out_gb,
      traffic_curve: [...tpl.curve],
    };
    setWorkload(next);
    setActiveScenarioId(null);
    runEstimate(next);
  };

  const handleParsePrompt = async (description) => {
    setAiLoading(true);
    setAiNote('');
    setError('');
    try {
      const res = await api.parsePrompt(description);
      setWorkload(res.workload);
      setActiveScenarioId(null);
      setAiNote(res.confidence_note);
      await runEstimate(res.workload);
    } catch (err) {
      setError(err.message || 'AI quick-fill failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopyShareUrl = async (id) => {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied ${url}`);
    } catch {
      showToast(url);
    }
  };

  const handleSaveScenario = async (notes) => {
    setSaving(true);
    setError('');
    try {
      const saved = await api.saveScenario(workload, notes);
      setActiveScenarioId(saved.id);
      setEstimate(saved.estimate);
      window.history.pushState({}, '', `/scenario/${saved.id}`);
      await refreshScenarios();
      showToast(`Saved! Shareable URL: /scenario/${saved.id}`);
    } catch (err) {
      setError(err.message || 'Failed to save scenario.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteScenario = async (id) => {
    try {
      await api.deleteScenario(id);
      if (activeScenarioId === id) {
        setActiveScenarioId(null);
        window.history.pushState({}, '', '/');
      }
      if (comparison && (comparison.left.id === id || comparison.right.id === id)) {
        setComparison(null);
      }
      await refreshScenarios();
      showToast(`Deleted scenario ${id}`);
    } catch (err) {
      showToast(err.message || 'Delete failed.');
    }
  };

  const handleCompare = async (leftId, rightId) => {
    setComparing(true);
    try {
      const res = await api.compareScenarios(leftId, rightId);
      setComparison(res);
    } catch (err) {
      showToast(err.message || 'Comparison failed.');
    } finally {
      setComparing(false);
    }
  };

  const handleUpdateConfig = async (newCfg) => {
    setPricingSaving(true);
    try {
      const saved = await api.updatePricing(newCfg);
      setConfig(saved);
      const r = await api.getRules();
      setRulesData(r);
      await runEstimate(workload);
      showToast('Updated ABES Cloud configuration & recalculated.');
    } catch (err) {
      showToast(err.message || 'Failed to update configuration.');
    } finally {
      setPricingSaving(false);
    }
  };

  const handleResetConfig = async () => {
    setPricingSaving(true);
    try {
      const restored = await api.resetPricing();
      setConfig(restored);
      const r = await api.getRules();
      setRulesData(r);
      await runEstimate(workload);
      showToast('Restored official PDF default parameters & rate card.');
    } catch (err) {
      showToast(err.message || 'Reset failed.');
    } finally {
      setPricingSaving(false);
    }
  };

  const handleExportPdf = () => {
    window.print();
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        scenarioCount={scenarios.length}
      />

      <div className="main-area">
        <Header
          activeView={activeView}
          health={health}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenMenu={() => setSidebarOpen(true)}
          onExportPdf={handleExportPdf}
        />

        <main className="content-wrap">
          <div className="print-only">
            <strong>CloudWise Scenario Report</strong> · ABES Cloud Fictional Rate Card (₹ INR) · Cloud Hackathon 2026 Problem 2
          </div>

          {activeView === 'overview' && (
            <OverviewView
              workload={workload}
              onChangeWorkload={setWorkload}
              templates={templates}
              estimate={estimate}
              loading={loading}
              error={error}
              onRunEstimate={() => runEstimate(workload)}
              onApplyTemplate={handleApplyTemplate}
              onParsePrompt={handleParsePrompt}
              aiLoading={aiLoading}
              aiNote={aiNote}
              onSaveScenario={handleSaveScenario}
              saving={saving}
              activeScenarioId={activeScenarioId}
              onCopyShareUrl={handleCopyShareUrl}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'elasticity' && <AutoscalingView estimate={estimate} />}

          {activeView === 'bonus' && <BonusView estimate={estimate} />}

          {activeView === 'scenarios' && (
            <ScenariosView
              scenarios={scenarios}
              onOpenScenario={loadScenarioById}
              onDeleteScenario={handleDeleteScenario}
              onCopyShareUrl={handleCopyShareUrl}
              onCompare={handleCompare}
              comparison={comparison}
              comparing={comparing}
            />
          )}

          {activeView === 'rules' && (
            <ModelsView
              rulesData={rulesData}
              deploymentModels={deploymentModels}
              estimate={estimate}
            />
          )}

          {activeView === 'pricing' && (
            <PricingView
              config={config}
              onUpdateConfig={handleUpdateConfig}
              onResetConfig={handleResetConfig}
              saving={pricingSaving}
            />
          )}
        </main>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default App;
