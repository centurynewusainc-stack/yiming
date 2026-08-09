import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, ArchiveRestore, BookMarked, DatabaseZap, RefreshCcw, Save, ShieldCheck } from 'lucide-react'
import {
  createGovernanceArtifact,
  fetchAuditEvents,
  fetchGovernanceArtifacts,
  fetchIncidents,
  fetchOperationsOverview,
  fetchRetentionPolicies,
  saveRetentionPolicy,
  updateArtifactStatus,
  updateIncident,
  type AuditEvent,
  type GovernanceArtifact,
  type Incident,
  type OperationsOverview,
  type RetentionPolicy,
} from './api'

const DATA_CLASS_LABEL: Record<string, string> = {
  consultation_content: '咨询内容',
  share_snapshots: '分享快照',
  community_content: '社区内容',
  operational_logs: '运行日志',
  billing_records: '财务记录',
}
const DELETION_LABEL: Record<RetentionPolicy['deletion_mode'], string> = { delete: '到期删除', anonymize: '到期匿名化', retain_legal: '依法留存' }

const OperationsPage = () => {
  const [overview, setOverview] = useState<OperationsOverview | null>(null)
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [artifacts, setArtifacts] = useState<GovernanceArtifact[]>([])
  const [audits, setAudits] = useState<AuditEvent[]>([])
  const [retention, setRetention] = useState<RetentionPolicy[]>([])
  const [editingClass, setEditingClass] = useState('')
  const [artifactName, setArtifactName] = useState('')
  const [artifactVersion, setArtifactVersion] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    try {
      const [nextOverview, nextIncidents, nextArtifacts, nextAudits, nextRetention] = await Promise.all([
        fetchOperationsOverview(), fetchIncidents(), fetchGovernanceArtifacts(), fetchAuditEvents(), fetchRetentionPolicies(),
      ])
      setOverview(nextOverview); setIncidents(nextIncidents); setArtifacts(nextArtifacts); setAudits(nextAudits); setRetention(nextRetention); setError('')
    } catch (cause) { setError(cause instanceof Error ? cause.message : '运营数据加载失败') }
  }
  useEffect(() => { void load() }, [])

  const addArtifact = async () => {
    if (!artifactName.trim() || !artifactVersion.trim() || busy) return
    setBusy(true)
    try {
      await createGovernanceArtifact({ artifactType: 'release', name: artifactName.trim(), version: artifactVersion.trim() })
      setArtifactName(''); setArtifactVersion(''); setNotice('版本已登记为草稿。'); await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : '登记失败') } finally { setBusy(false) }
  }

  const updateRetentionDraft = (dataClass: string, patch: Partial<RetentionPolicy>) => {
    setRetention((current) => current.map((item) => item.data_class === dataClass ? { ...item, ...patch } : item))
  }

  const persistRetention = async (policy: RetentionPolicy) => {
    if (busy) return
    setBusy(true)
    try {
      const saved = await saveRetentionPolicy(policy)
      setRetention((current) => current.map((item) => item.data_class === saved.data_class ? saved : item))
      setEditingClass('')
      setNotice(`${DATA_CLASS_LABEL[saved.data_class] || saved.data_class}的保留策略已保存并写入审计。`)
    } catch (cause) { setError(cause instanceof Error ? cause.message : '保留策略保存失败') } finally { setBusy(false) }
  }

  const costMicros = overview?.orchestrator24h.reduce((sum, item) => sum + Number(item.cost_micros), 0)

  return (
    <main className="platform-page">
      <div className="platform-shell">
        <header className="platform-hero">
          <div className="platform-hero__mark"><ShieldCheck aria-hidden="true" /></div>
          <div><p className="platform-kicker">只看运行证据，不接触私人正文</p><h1>运营治理台</h1><p>集中查看脱敏指标、运行事件、发布制品、保留策略与安全审计。任何修改都会经过服务端权限校验并留下记录。</p></div>
          <button onClick={() => void load()} className="platform-button"><RefreshCcw aria-hidden="true" />刷新数据</button>
        </header>
        {error ? <p className="platform-feedback is-error" role="alert">{error}</p> : null}
        {notice ? <p className="platform-feedback" role="status">{notice}</p> : null}

        <section className="platform-metrics">
          <Metric icon={Activity} label="运行时长" value={overview ? `${Math.floor(overview.runtime.uptimeSeconds / 60)} 分钟` : '—'} />
          <Metric icon={AlertTriangle} label="未关闭事件" value={String(overview?.incidents.filter((item) => item.status !== 'resolved').reduce((sum, item) => sum + Number(item.count), 0) ?? '—')} />
          <Metric icon={DatabaseZap} label="24 小时模型成本" value={costMicros == null ? '—' : `${costMicros.toLocaleString('zh-CN')} 微单位`} />
          <Metric icon={ShieldCheck} label="公开社区" value={overview?.community.some((item) => item.status === 'published') ? '存在公开内容' : '无公开内容'} />
        </section>

        <section className="platform-panel">
          <div className="platform-section-head"><div><h2>运行事件</h2><p>先接手、再调查、最后关闭，状态变化不可替代真实处置记录。</p></div><span>最近 {incidents.length} 条</span></div>
          <div className="platform-table-wrap"><table className="platform-table"><thead><tr><th>等级 / 状态</th><th>错误码</th><th>路由</th><th>次数</th><th>最近出现</th><th>处置</th></tr></thead><tbody>{!incidents.length ? <tr><td colSpan={6}>目前没有运行事件。</td></tr> : incidents.map((item) => <tr key={item.id}><td><strong>{item.severity.toUpperCase()}</strong> · {item.status}</td><td>{item.error_code}</td><td>{item.route || '—'}</td><td>{item.occurrence_count}</td><td>{new Date(Number(item.last_seen_at)).toLocaleString('zh-CN')}</td><td><button onClick={() => void updateIncident(item.id, item.status === 'open' ? 'investigating' : 'resolved', item.status === 'open' ? '已接手排查' : '已完成处置').then(load)}>{item.status === 'open' ? '接手调查' : '标记关闭'}</button></td></tr>)}</tbody></table></div>
        </section>

        <section className="platform-panel">
          <div className="platform-section-head"><div><h2>数据保留策略</h2><p>此处只维护政策元数据，不执行批量清理。真实清理仍需备份、预演和双人复核。</p></div><span>{retention.length} 类数据</span></div>
          <div className="platform-card-list">{retention.map((policy) => {
            const editing = editingClass === policy.data_class
            return <article key={policy.data_class} className="platform-card platform-card--policy">
              <div className="platform-card__head"><div><span>{policy.policy_version}</span><h3>{DATA_CLASS_LABEL[policy.data_class] || policy.data_class}</h3></div><small>{DELETION_LABEL[policy.deletion_mode]}</small></div>
              {editing ? <div className="platform-grid platform-grid--policy">
                <label className="platform-field"><span>保留天数</span><input type="number" min="1" value={policy.retention_days ?? ''} disabled={policy.deletion_mode === 'retain_legal'} onChange={(event) => updateRetentionDraft(policy.data_class, { retention_days: event.target.value ? Number(event.target.value) : null })} placeholder="依法留存可留空" /></label>
                <label className="platform-field"><span>到期方式</span><select value={policy.deletion_mode} onChange={(event) => updateRetentionDraft(policy.data_class, { deletion_mode: event.target.value as RetentionPolicy['deletion_mode'], retention_days: event.target.value === 'retain_legal' ? null : policy.retention_days })}><option value="delete">到期删除</option><option value="anonymize">到期匿名化</option><option value="retain_legal">依法留存</option></select></label>
                <label className="platform-field"><span>政策版本</span><input value={policy.policy_version} onChange={(event) => updateRetentionDraft(policy.data_class, { policy_version: event.target.value })} /></label>
                <label className="platform-field"><span>留存依据</span><input value={policy.legal_basis} onChange={(event) => updateRetentionDraft(policy.data_class, { legal_basis: event.target.value })} /></label>
              </div> : <dl className="platform-policy-summary"><div><dt>保留期限</dt><dd>{policy.retention_days ? `${policy.retention_days} 天` : '依法定要求留存'}</dd></div><div><dt>留存依据</dt><dd>{policy.legal_basis}</dd></div><div><dt>最近更新</dt><dd>{policy.updated_at ? new Date(Number(policy.updated_at)).toLocaleString('zh-CN') : '初始政策'}</dd></div></dl>}
              <div className="platform-actions">{editing ? <><button disabled={busy || !policy.policy_version.trim() || !policy.legal_basis.trim() || (policy.deletion_mode !== 'retain_legal' && !policy.retention_days)} onClick={() => void persistRetention(policy)}><Save aria-hidden="true" />保存策略</button><button onClick={() => { setEditingClass(''); void load() }}>取消修改</button></> : <button onClick={() => setEditingClass(policy.data_class)}>修改策略</button>}</div>
            </article>
          })}</div>
        </section>

        <section className="platform-panel">
          <div className="platform-section-head"><div><h2><BookMarked aria-hidden="true" />版本与回滚台账</h2><p>登记只创建候选记录；激活与回滚仍按正式发布流程执行。</p></div></div>
          <div className="platform-grid platform-grid--artifact"><label className="platform-field"><span>制品名称</span><input value={artifactName} onChange={(event) => setArtifactName(event.target.value)} placeholder="例如 consultation-report-prompt" /></label><label className="platform-field"><span>版本</span><input value={artifactVersion} onChange={(event) => setArtifactVersion(event.target.value)} placeholder="例如 2026.08.07" /></label><button disabled={busy || !artifactName.trim() || !artifactVersion.trim()} onClick={() => void addArtifact()} className="platform-button platform-button--primary">登记版本</button></div>
          <div className="platform-card-list platform-card-list--two">{artifacts.map((item) => <article key={item.id} className="platform-card"><div className="platform-card__head"><div><span>{item.artifact_type} · {item.status}</span><h3>{item.name}</h3></div><small>{item.version}</small></div><div className="platform-actions"><button onClick={() => void updateArtifactStatus(item.id, 'candidate').then(load)}>设为候选</button><button onClick={() => void updateArtifactStatus(item.id, 'active').then(load)}>激活</button><button className="is-danger" onClick={() => void updateArtifactStatus(item.id, 'rolled_back').then(load)}><ArchiveRestore aria-hidden="true" />标记回滚</button></div></article>)}</div>
        </section>

        <section className="platform-panel"><div className="platform-section-head"><div><h2>审计动态</h2><p>只展示动作与时间，不展示问题、命盘、提示词或报告正文。</p></div><span>最近 {Math.min(audits.length, 40)} 条</span></div><div className="platform-audit-list">{!audits.length ? <p className="platform-empty">目前没有审计记录。</p> : audits.slice(0, 40).map((item) => <div key={item.id}><strong>{item.action}</strong><time>{new Date(Number(item.created_at)).toLocaleString('zh-CN')}</time></div>)}</div></section>
      </div>
    </main>
  )
}

const Metric = ({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) => <article className="platform-metric"><Icon aria-hidden="true" /><span>{label}</span><strong>{value}</strong></article>

export default OperationsPage
