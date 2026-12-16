import { useEffect, useState, type FormEvent } from 'react';
import { creatorApi } from '../lib/creatorApi';

type Provider = 'groq' | 'gemini' | 'openrouter';
type ProviderModel = { id: string; name: string; open_weight: boolean };
type ProviderKey = {
  id: string;
  provider: Provider;
  label: string;
  key_hint: string;
  enabled: boolean;
  key_status: 'active' | 'invalid';
  last_used_at: string | null;
  last_error_code: number | null;
};
type AgentConfig = {
  key: string;
  preferred_provider: Provider | null;
  model_overrides: Partial<Record<Provider, string[]>>;
  system_prompt: string;
  tools: Array<Record<string, unknown>>;
  streaming: boolean;
};
type GatewayConfig = {
  providers: Provider[];
  primary_provider: Provider;
  fallback_priority: Provider[];
  model_ids: Partial<Record<Provider, string[]>>;
  agent: AgentConfig;
  keys: ProviderKey[];
};

const providerLabels: Record<Provider, string> = {
  groq: 'Groq',
  gemini: 'Google Gemini',
  openrouter: 'OpenRouter',
};
const emptyModels: Record<Provider, ProviderModel[]> = {
  groq: [],
  gemini: [],
  openrouter: [],
};
const blankKey = { provider: 'groq' as Provider, label: '', api_key: '' };
const initialConfig: GatewayConfig = {
  providers: ['groq', 'gemini', 'openrouter'],
  primary_provider: 'groq',
  fallback_priority: ['groq', 'gemini', 'openrouter'],
  model_ids: {},
  agent: {
    key: 'portfolio-assistant',
    preferred_provider: null,
    model_overrides: {},
    system_prompt: '',
    tools: [],
    streaming: true,
  },
  keys: [],
};

export default function AIGatewaySettings() {
  const [config, setConfig] = useState<GatewayConfig>(initialConfig);
  const [models, setModels] = useState(emptyModels);
  const [keyDraft, setKeyDraft] = useState(blankKey);
  const [replaceKeyId, setReplaceKeyId] = useState<string | null>(null);
  const [replaceSecret, setReplaceSecret] = useState('');
  const [labelEditId, setLabelEditId] = useState<string | null>(null);
  const [labelDraft, setLabelDraft] = useState('');
  const [toolsText, setToolsText] = useState('[]');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingModels, setLoadingModels] = useState<Provider | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const primaryOverrides = config.agent.model_overrides[config.primary_provider];
  const primaryModelIds = primaryOverrides?.length
    ? primaryOverrides
    : config.model_ids[config.primary_provider] || [];
  const primaryModelMissing = !primaryModelIds.some(model => model.trim());
  const primaryModelError = `Load ${providerLabels[config.primary_provider]} models and select at least one model before saving.`;

  const loadConfig = async () => {
    const data = await creatorApi<GatewayConfig>('/ai/admin/config');
    setConfig(data);
    setToolsText(JSON.stringify(data.agent.tools, null, 2));
  };

  useEffect(() => {
    let active = true;
    creatorApi<GatewayConfig>('/ai/admin/config')
      .then(data => {
        if (active) {
          setConfig(data);
          setToolsText(JSON.stringify(data.agent.tools, null, 2));
        }
      })
      .catch(err => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load AI gateway settings.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const updateModel = (provider: Provider, value: string[]) => {
    setConfig(current => ({
      ...current,
      model_ids: { ...current.model_ids, [provider]: value },
    }));
  };

  const updateAgentModel = (provider: Provider, value: string[]) => {
    setConfig(current => ({
      ...current,
      agent: { ...current.agent, model_overrides: { ...current.agent.model_overrides, [provider]: value } },
    }));
  };

  const loadModels = async (provider: Provider) => {
    setLoadingModels(provider);
    setError('');
    try {
      const available = await creatorApi<ProviderModel[]>(`/ai/admin/models?provider=${provider}`);
      setModels(current => ({ ...current, [provider]: available }));
      setNotice(`${providerLabels[provider]} models refreshed and verified.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not load ${providerLabels[provider]} models.`);
    } finally {
      setLoadingModels(null);
    }
  };

  const submitNewKey = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await creatorApi('/ai/admin/keys', { method: 'POST', body: JSON.stringify(keyDraft) });
      setKeyDraft(blankKey);
      await loadConfig();
      await loadModels(keyDraft.provider);
      setNotice(`${providerLabels[keyDraft.provider]} key added and verified.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add provider key.');
    } finally {
      setSaving(false);
    }
  };

  const replaceKey = async (event: FormEvent, key: ProviderKey) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await creatorApi(`/ai/admin/keys/${key.id}`, {
        method: 'PUT',
        body: JSON.stringify({ api_key: replaceSecret, label: key.label }),
      });
      setReplaceKeyId(null);
      setReplaceSecret('');
      await loadConfig();
      await loadModels(key.provider);
      setNotice(`${providerLabels[key.provider]} key replaced and verified.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not replace provider key.');
    } finally {
      setSaving(false);
    }
  };

  const updateKey = async (key: ProviderKey, changes: { enabled?: boolean; label?: string }) => {
    setSaving(true);
    setError('');
    try {
      await creatorApi(`/ai/admin/keys/${key.id}`, { method: 'PATCH', body: JSON.stringify(changes) });
      setLabelEditId(null);
      await loadConfig();
      setNotice(changes.enabled === undefined ? 'Key label updated.' : `Key ${changes.enabled ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update provider key.');
    } finally {
      setSaving(false);
    }
  };

  const saveConfig = async (event: FormEvent) => {
    event.preventDefault();
    if (primaryModelMissing) {
      setError(primaryModelError);
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    let tools: Array<Record<string, unknown>>;
    try {
      const parsed: unknown = JSON.parse(toolsText);
      if (!Array.isArray(parsed)) throw new Error('Tools must be a JSON array.');
      tools = parsed as Array<Record<string, unknown>>;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tools must be valid JSON.');
      setSaving(false);
      return;
    }
    try {
      const saved = await creatorApi<GatewayConfig>('/ai/admin/config', {
        method: 'PUT',
        body: JSON.stringify({
          primary_provider: config.primary_provider,
          fallback_priority: config.fallback_priority,
          model_ids: config.model_ids,
          agent_preferred_provider: config.agent.preferred_provider,
          agent_model_overrides: config.agent.model_overrides,
          agent_system_prompt: config.agent.system_prompt,
          agent_tools: tools,
          agent_streaming: config.agent.streaming,
        }),
      });
      setConfig(saved);
      setToolsText(JSON.stringify(saved.agent.tools, null, 2));
      setNotice('AI gateway settings saved. New requests use this configuration immediately.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save AI gateway settings.');
    } finally {
      setSaving(false);
    }
  };

  const movePriority = (index: number, provider: Provider) => {
    setConfig(current => {
      const next = [...current.fallback_priority];
      const previousIndex = next.indexOf(provider);
      [next[index], next[previousIndex]] = [next[previousIndex], next[index]];
      return { ...current, fallback_priority: next };
    });
  };

  return (
    <section className="hub-ai-settings">
      <header className="hub-ai-heading">
        <div>
          <p className="hub-eyebrow">CENTRALIZED AI ROUTING</p>
          <h2>AI gateway <i>settings.</i></h2>
          <p className="hub-muted">Provider credentials stay encrypted on the API server. Models are loaded from provider catalogs before they can be saved.</p>
        </div>
        <span className="hub-ai-live"><i/> RENDER GATEWAY</span>
      </header>

      {error && <p className="hub-ai-alert" role="alert">{error}</p>}
      {notice && <p className="hub-ai-notice" role="status">{notice}</p>}
      {loading ? <p className="hub-muted hub-empty">Loading gateway configuration…</p> : (
        <>
          <section className="hub-ai-card">
            <div className="hub-ai-card-head"><div><h3>Provider keys</h3><p className="hub-muted">Add multiple keys per provider. Secrets are only shown once while entering them.</p></div></div>
            <form className="hub-ai-key-add" onSubmit={submitNewKey}>
              <label>Provider<select value={keyDraft.provider} onChange={event => setKeyDraft(current => ({ ...current, provider: event.target.value as Provider }))}>{config.providers.map(provider => <option value={provider} key={provider}>{providerLabels[provider]}</option>)}</select></label>
              <label>Key label<input required maxLength={80} value={keyDraft.label} onChange={event => setKeyDraft(current => ({ ...current, label: event.target.value }))} placeholder="Production key"/></label>
              <label className="hub-ai-key-secret">API key<input required type="password" autoComplete="new-password" value={keyDraft.api_key} onChange={event => setKeyDraft(current => ({ ...current, api_key: event.target.value }))} placeholder="Paste provider key"/></label>
              <button type="submit" className="hub-ai-button" disabled={saving}>{saving ? 'Validating…' : 'Add verified key'}</button>
            </form>
            <div className="hub-ai-key-list">
              {!config.keys.length && <p className="hub-muted">No provider keys configured yet.</p>}
              {config.keys.map(key => <article className="hub-ai-key" key={key.id}>
                <div className="hub-ai-key-meta">
                  {labelEditId === key.id
                    ? <form className="hub-ai-inline-edit" onSubmit={event => { event.preventDefault(); void updateKey(key, { label: labelDraft }); }}><input aria-label="Key label" required maxLength={80} value={labelDraft} onChange={event => setLabelDraft(event.target.value)}/><button type="submit" disabled={saving}>Save</button><button type="button" onClick={() => setLabelEditId(null)}>Cancel</button></form>
                    : <><b>{key.label}</b><span>{providerLabels[key.provider]} · •••• {key.key_hint}</span></>}
                  <span className={`hub-ai-key-status ${key.enabled && key.key_status === 'active' ? 'is-active' : ''}`}>{!key.enabled ? 'Disabled' : key.key_status === 'invalid' ? `Invalid · ${key.last_error_code ?? ''}` : 'Active'}</span>
                </div>
                {replaceKeyId === key.id && <form className="hub-ai-replace" onSubmit={event => void replaceKey(event, key)}><input required type="password" autoComplete="new-password" aria-label="Replacement API key" value={replaceSecret} onChange={event => setReplaceSecret(event.target.value)} placeholder="New key (validated before replacing)"/><button type="submit" className="hub-ai-button" disabled={saving}>{saving ? 'Validating…' : 'Replace key'}</button><button type="button" className="hub-ai-subtle" onClick={() => { setReplaceKeyId(null); setReplaceSecret(''); }}>Cancel</button></form>}
                <div className="hub-ai-key-actions">
                  <button type="button" onClick={() => { setLabelEditId(key.id); setLabelDraft(key.label); }}>Rename</button>
                  <button type="button" onClick={() => { setReplaceKeyId(key.id); setReplaceSecret(''); }}>Replace</button>
                  <button type="button" disabled={saving} onClick={() => void updateKey(key, { enabled: !key.enabled })}>{key.enabled ? 'Disable' : 'Enable'}</button>
                </div>
              </article>)}
            </div>
          </section>

          <form className="hub-ai-card hub-ai-config-form" onSubmit={saveConfig}>
            <div className="hub-ai-card-head"><div><h3>Routing and models</h3><p className="hub-muted">Only configured providers with a verified model and an eligible key are attempted.</p></div></div>
            <div className="hub-ai-routing">
              <label>Primary provider<select value={config.primary_provider} onChange={event => setConfig(current => ({ ...current, primary_provider: event.target.value as Provider }))}>{config.providers.map(provider => <option value={provider} key={provider}>{providerLabels[provider]}</option>)}</select></label>
              <div className="hub-ai-priority"><span>Fallback order (use arrows to reorder)</span>{config.fallback_priority.map((provider, index) => <div className="hub-ai-priority-row" key={`priority-${provider}`}><small>{index + 1}</small><b>{providerLabels[provider]}</b><button type="button" disabled={index === 0} aria-label={`Move ${providerLabels[provider]} higher`} onClick={() => movePriority(index, config.fallback_priority[index - 1])}>↑</button><button type="button" disabled={index === config.fallback_priority.length - 1} aria-label={`Move ${providerLabels[provider]} lower`} onClick={() => movePriority(index, config.fallback_priority[index + 1])}>↓</button></div>)}</div>
            </div>
            <div className="hub-ai-model-grid">
              {config.providers.map(provider => <div className="hub-ai-model" key={provider}>
                <label>{providerLabels[provider]} model IDs (select up to 10)<select multiple size={5} value={config.model_ids[provider] || []} onChange={event => updateModel(provider, Array.from(event.currentTarget.selectedOptions, option => option.value))}>
                  {(config.model_ids[provider] || []).filter(id => !models[provider].some(model => model.id === id)).map(id => <option value={id} key={id}>{id} · refresh to revalidate</option>)}
                  {models[provider].map(model => <option value={model.id} key={model.id}>{model.name} · {model.id}</option>)}
                </select></label>
                <button type="button" className="hub-ai-subtle" disabled={loadingModels !== null} onClick={() => void loadModels(provider)}>{loadingModels === provider ? 'Loading catalog…' : `Load ${providerLabels[provider]} models`}</button>
                {provider !== 'gemini' && <small>Only models identified as open-weight are listed.</small>}
              </div>)}
            </div>
            {primaryModelMissing && <p className="hub-ai-alert" role="alert">{primaryModelError}</p>}

            <div className="hub-ai-agent">
              <div className="hub-ai-card-head"><div><h3>Portfolio assistant agent</h3><p className="hub-muted">Overrides are optional; leave blank to inherit the gateway provider model.</p></div></div>
              <label>Preferred provider<select value={config.agent.preferred_provider || ''} onChange={event => setConfig(current => ({ ...current, agent: { ...current.agent, preferred_provider: (event.target.value || null) as Provider | null } }))}><option value="">Use primary provider</option>{config.providers.map(provider => <option value={provider} key={provider}>{providerLabels[provider]}</option>)}</select></label>
              <div className="hub-ai-model-grid">{config.providers.map(provider => <label key={`override-${provider}`}>{providerLabels[provider]} agent model overrides<select multiple size={4} value={config.agent.model_overrides[provider] || []} onChange={event => updateAgentModel(provider, Array.from(event.currentTarget.selectedOptions, option => option.value))}>{(config.agent.model_overrides[provider] || []).filter(id => !models[provider].some(model => model.id === id)).map(id => <option value={id} key={id}>{id} · refresh to revalidate</option>)}{models[provider].map(model => <option value={model.id} key={model.id}>{model.id}</option>)}</select></label>)}</div>
              <label>Agent system prompt<textarea rows={8} maxLength={20000} value={config.agent.system_prompt} onChange={event => setConfig(current => ({ ...current, agent: { ...current.agent, system_prompt: event.target.value } }))}/></label>
              <label>Function tools (JSON array)<textarea className="hub-ai-code" rows={6} value={toolsText} onChange={event => setToolsText(event.target.value)} spellCheck={false}/></label>
              <label className="hub-ai-checkbox"><input type="checkbox" checked={config.agent.streaming} onChange={event => setConfig(current => ({ ...current, agent: { ...current.agent, streaming: event.target.checked } }))}/> Stream model responses when supported</label>
            </div>
            <div className="hub-ai-save"><button type="submit" className="hub-ai-button" disabled={saving || primaryModelMissing}>{saving ? 'Saving and validating…' : 'Save gateway configuration'}</button></div>
          </form>
        </>
      )}
    </section>
  );
}
