import { useEffect, useMemo, useState } from 'react'
import { BarChart3, Building2, LockKeyhole, ShieldAlert, Trash2, UserCheck, UserPlus, UsersRound } from 'lucide-react'
import {
  addEnterpriseMember,
  createEnterpriseTenant,
  createEnterpriseWorkspace,
  deleteEnterpriseWorkspace,
  fetchEnterpriseAggregate,
  fetchEnterpriseConsents,
  fetchEnterpriseMembers,
  fetchEnterpriseStatus,
  fetchEnterpriseTenants,
  fetchEnterpriseWorkspaces,
  grantEnterpriseConsent,
  saveEnterpriseWorkspace,
  updateEnterpriseMember,
  type EnterpriseAggregate,
  type EnterpriseConsent,
  type EnterpriseMember,
  type EnterpriseStatus,
  type EnterpriseTenant,
  type EnterpriseWorkspace,
} from './api'

const ROLE_LABEL: Record<EnterpriseMember['role'], string> = { owner: '所有者', admin: '管理员', member: '成员' }
const MEMBER_STATUS_LABEL: Record<EnterpriseMember['status'], string> = { active: '使用中', suspended: '已暂停', revoked: '已撤销' }
const WORKSPACE_STATUS_LABEL: Record<EnterpriseWorkspace['status'], string> = { active: '进行中', completed: '已完成', archived: '已归档' }

const EnterprisePage = () => {
  const [status, setStatus] = useState<EnterpriseStatus | null>(null)
  const [tenants, setTenants] = useState<EnterpriseTenant[]>([])
  const [activeTenantId, setActiveTenantId] = useState('')
  const [workspaces, setWorkspaces] = useState<EnterpriseWorkspace[]>([])
  const [members, setMembers] = useState<EnterpriseMember[]>([])
  const [consents, setConsents] = useState<EnterpriseConsent[]>([])
  const [aggregate, setAggregate] = useState<EnterpriseAggregate | null>(null)
  const [aggregateMessage, setAggregateMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [tenantName, setTenantName] = useState('')
  const [tenantRegion, setTenantRegion] = useState('cn-mainland')
  const [memberEmail, setMemberEmail] = useState('')
  const [memberRole, setMemberRole] = useState<'admin' | 'member'>('member')
  const [workspaceTitle, setWorkspaceTitle] = useState('')
  const [workspaceObjective, setWorkspaceObjective] = useState('')
  const [pendingDeleteId, setPendingDeleteId] = useState('')

  const activeTenant = useMemo(() => tenants.find((item) => item.id === activeTenantId) || null, [activeTenantId, tenants])
  const canManageMembers = activeTenant?.role === 'owner' || activeTenant?.role === 'admin'
  const isOwner = activeTenant?.role === 'owner'
  const consentStatus = (purpose: EnterpriseConsent['purpose']) => consents.find((item) => item.purpose === purpose)?.status || 'withdrawn'

  const loadTenant = async (tenant: EnterpriseTenant | null, nextStatus = status) => {
    if (!tenant || !nextStatus?.enabled) { setWorkspaces([]); setMembers([]); setConsents([]); setAggregate(null); return }
    try {
      const [nextWorkspaces, nextConsents, nextMembers] = await Promise.all([
        fetchEnterpriseWorkspaces(tenant.id),
        fetchEnterpriseConsents(tenant.id),
        tenant.role === 'owner' || tenant.role === 'admin' ? fetchEnterpriseMembers(tenant.id) : Promise.resolve([]),
      ])
      setWorkspaces(nextWorkspaces); setConsents(nextConsents); setMembers(nextMembers); setAggregate(null); setAggregateMessage('')
    } catch (error) { setNotice(error instanceof Error ? error.message : '组织数据加载失败') }
  }

  const load = async () => {
    try {
      const nextStatus = await fetchEnterpriseStatus(); setStatus(nextStatus)
      if (!nextStatus.enabled) { setTenants([]); return }
      const nextTenants = await fetchEnterpriseTenants(); setTenants(nextTenants)
      const tenantId = activeTenantId || nextTenants[0]?.id || ''; setActiveTenantId(tenantId)
      await loadTenant(nextTenants.find((item) => item.id === tenantId) || null, nextStatus)
      setNotice('')
    } catch (error) { setNotice(error instanceof Error ? error.message : '企业服务不可用') }
  }

  // Bootstrap once; tenant changes are handled by the scoped effect below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load() }, [])
  useEffect(() => {
    if (!status?.enabled || !activeTenantId) return
    if (activeTenant?.role !== 'owner') setMemberRole('member')
    void loadTenant(tenants.find((item) => item.id === activeTenantId) || null)
    // Tenant-scoped reload; loadTenant intentionally uses the current release status.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTenant?.role, activeTenantId, status?.enabled, tenants])

  const createTenant = async () => {
    if (!tenantName.trim() || !tenantRegion.trim() || busy) return
    setBusy(true)
    try { const tenant = await createEnterpriseTenant(tenantName.trim(), tenantRegion.trim()); setTenantName(''); setActiveTenantId(tenant.id); setNotice('组织已创建为草稿。'); await load() }
    catch (error) { setNotice(error instanceof Error ? error.message : '创建失败') } finally { setBusy(false) }
  }

  const setConsent = async (purpose: EnterpriseConsent['purpose'], next: EnterpriseConsent['status']) => {
    if (!activeTenantId || busy) return
    setBusy(true)
    try { await grantEnterpriseConsent(activeTenantId, purpose, next); setNotice(next === 'granted' ? '本人授权已记录。' : '本人授权已撤回，后续处理立即停止。'); await loadTenant(activeTenant) }
    catch (error) { setNotice(error instanceof Error ? error.message : '授权更新失败') } finally { setBusy(false) }
  }

  const addMember = async () => {
    if (!activeTenantId || !memberEmail.trim() || busy) return
    setBusy(true)
    try { await addEnterpriseMember(activeTenantId, memberEmail.trim(), memberRole); setMemberEmail(''); setNotice('席位已添加。系统不会自动向外发送邀请。'); await loadTenant(activeTenant) }
    catch (error) { setNotice(error instanceof Error ? error.message : '席位添加失败') } finally { setBusy(false) }
  }

  const changeMember = async (member: EnterpriseMember, nextStatus: EnterpriseMember['status']) => {
    if (!activeTenantId || !isOwner || busy) return
    setBusy(true)
    try { await updateEnterpriseMember(activeTenantId, member.user_id, member.role === 'owner' ? 'member' : member.role, nextStatus); setNotice(`席位已${nextStatus === 'active' ? '恢复' : nextStatus === 'suspended' ? '暂停' : '撤销'}。`); await loadTenant(activeTenant) }
    catch (error) { setNotice(error instanceof Error ? error.message : '席位更新失败') } finally { setBusy(false) }
  }

  const addWorkspace = async () => {
    if (!activeTenantId || !workspaceTitle.trim() || !workspaceObjective.trim() || busy) return
    setBusy(true)
    try { await createEnterpriseWorkspace(activeTenantId, workspaceTitle.trim(), workspaceObjective.trim()); setWorkspaceTitle(''); setWorkspaceObjective(''); setNotice('私人议题已创建，组织管理员不可读取内容。'); await loadTenant(activeTenant) }
    catch (error) { setNotice(error instanceof Error ? error.message : '创建失败') } finally { setBusy(false) }
  }

  const removeWorkspace = async (workspaceId: string) => {
    if (pendingDeleteId !== workspaceId) { setPendingDeleteId(workspaceId); return }
    try { await deleteEnterpriseWorkspace(activeTenantId, workspaceId); setPendingDeleteId(''); setNotice('私人议题已永久删除。'); await loadTenant(activeTenant) }
    catch (error) { setNotice(error instanceof Error ? error.message : '删除失败') }
  }

  const loadAggregate = async () => {
    if (!activeTenantId) return
    try { const result = await fetchEnterpriseAggregate(activeTenantId); setAggregate(result); setAggregateMessage('') }
    catch (error) { setAggregate(null); setAggregateMessage(error instanceof Error ? error.message : '团队洞察暂不可用') }
  }

  if (status && !status.enabled) return <main className="platform-page"><section className="platform-closed"><ShieldAlert aria-hidden="true" /><p className="platform-kicker">独立合规门仍保持关闭</p><h1>企业版尚未开放</h1><p>劳动关系、算法歧视、数据区域与员工授权评审全部通过前，企业能力不会开放。它不得用于招聘淘汰、绩效处罚、健康判断，也不能让管理员查看员工私人咨询。</p><dl><div><dt>个人内容</dt><dd>仅本人可见</dd></div><div><dt>团队洞察</dt><dd>独立开关，至少 5 人主动授权</dd></div><div><dt>组织权限</dt><dd>只管理席位，不读取私人正文</dd></div></dl></section></main>

  return <main className="platform-page"><div className="platform-shell">
    <header className="platform-hero"><div className="platform-hero__mark"><Building2 aria-hidden="true" /></div><div><p className="platform-kicker">成长属于员工本人，组织只管理边界</p><h1>员工自主成长顾问</h1><p>私人议题默认仅本人可见。席位、授权与匿名聚合分别受独立权限和发布门控制。</p></div><span className={`platform-gate ${status?.complianceApproved ? 'is-open' : ''}`}>{status?.complianceApproved ? '合规门已确认' : '等待合规确认'}</span></header>
    {notice ? <p className="platform-feedback" role="status">{notice}</p> : null}

    <section className="platform-panel"><div className="platform-section-head"><div><h2>组织与数据区域</h2><p>数据区域属于组织契约的一部分，创建后应通过正式变更流程调整。</p></div></div><div className="platform-grid platform-grid--organization"><label className="platform-field"><span>当前组织</span><select value={activeTenantId} onChange={(event) => setActiveTenantId(event.target.value)}><option value="">选择组织</option>{tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name} · {ROLE_LABEL[tenant.role]}</option>)}</select></label><label className="platform-field"><span>新组织名称</span><input value={tenantName} onChange={(event) => setTenantName(event.target.value)} placeholder="至少 2 个字" /></label><label className="platform-field"><span>数据区域</span><input value={tenantRegion} onChange={(event) => setTenantRegion(event.target.value)} /></label><button disabled={busy || tenantName.trim().length < 2 || !tenantRegion.trim()} onClick={() => void createTenant()} className="platform-button"><Building2 aria-hidden="true" />创建草稿组织</button></div></section>

    {activeTenant ? <>
      <section className="platform-grid platform-grid--consents"><article className="platform-panel"><div className="platform-section-head"><div><h2><UserCheck aria-hidden="true" />本人授权</h2><p>两项用途相互独立，撤回后停止后续处理。</p></div></div><div className="platform-consent-list"><ConsentRow label="私人岗位成长顾问" description="允许在组织范围内建立仅本人可见的成长议题。" granted={consentStatus('employee_growth_advisor') === 'granted'} disabled={busy} onChange={(next) => void setConsent('employee_growth_advisor', next ? 'granted' : 'withdrawn')} /><ConsentRow label="匿名团队洞察" description="只贡献状态计数；少于 5 人时拒绝生成，不返回个人内容。" granted={consentStatus('anonymous_team_aggregate') === 'granted'} disabled={busy || !status?.aggregateInsightsEnabled} onChange={(next) => void setConsent('anonymous_team_aggregate', next ? 'granted' : 'withdrawn')} /></div></article><article className="platform-panel"><div className="platform-section-head"><div><h2><BarChart3 aria-hidden="true" />匿名团队洞察</h2><p>仅所有者或管理员可查看聚合计数，不含姓名、排行或自由文本。</p></div></div><button disabled={!canManageMembers || !status?.aggregateInsightsEnabled} onClick={() => void loadAggregate()} className="platform-button">读取聚合结果</button>{aggregateMessage ? <p className="platform-inline-message">{aggregateMessage}</p> : null}{aggregate ? <div className="platform-aggregate"><strong>{aggregate.sampleSize}</strong><span>名主动授权者 · 最低 {aggregate.minimumSampleSize} 人</span><ul>{aggregate.workspaceStatusCounts.map((item) => <li key={item.status}>{WORKSPACE_STATUS_LABEL[item.status as EnterpriseWorkspace['status']] || item.status}<b>{item.count}</b></li>)}</ul></div> : null}</article></section>

      {canManageMembers ? <section className="platform-panel"><div className="platform-section-head"><div><h2><UsersRound aria-hidden="true" />成员席位</h2><p>只添加已注册账号；系统不会自动发送邮件或邀请。</p></div><span>{members.length} 个席位</span></div><div className="platform-grid platform-grid--member-form"><label className="platform-field"><span>账号邮箱</span><input type="email" value={memberEmail} onChange={(event) => setMemberEmail(event.target.value)} placeholder="member@example.com" /></label><label className="platform-field"><span>角色</span><select value={memberRole} onChange={(event) => setMemberRole(event.target.value as 'admin' | 'member')} disabled={!isOwner}><option value="member">成员</option><option value="admin">管理员</option></select></label><button disabled={busy || !memberEmail.includes('@')} onClick={() => void addMember()} className="platform-button"><UserPlus aria-hidden="true" />添加席位</button></div><div className="platform-compact-list">{members.map((member) => <article key={member.user_id}><div><strong>{member.user_id}</strong><small>{ROLE_LABEL[member.role]} · {MEMBER_STATUS_LABEL[member.status]}</small></div>{member.role !== 'owner' && isOwner ? <div className="platform-actions"><button disabled={busy || member.status === 'active'} onClick={() => void changeMember(member, 'active')}>恢复</button><button disabled={busy || member.status === 'suspended'} onClick={() => void changeMember(member, 'suspended')}>暂停</button><button className="is-danger" disabled={busy || member.status === 'revoked'} onClick={() => void changeMember(member, 'revoked')}>撤销</button></div> : <span className="platform-lock-note"><LockKeyhole aria-hidden="true" />受保护席位</span>}</article>)}</div></section> : null}

      <section className="platform-panel"><div className="platform-section-head"><div><h2>我的私人工作区</h2><p>标题、目标和复盘只返回给本人，组织管理员没有读取接口。</p></div><span>{workspaces.length} 个议题</span></div><div className="platform-grid platform-grid--workspace-form"><label className="platform-field"><span>成长议题</span><input value={workspaceTitle} onChange={(event) => setWorkspaceTitle(event.target.value)} placeholder="例如：提升反馈能力" /></label><label className="platform-field"><span>希望达成什么</span><input value={workspaceObjective} onChange={(event) => setWorkspaceObjective(event.target.value)} placeholder="写下可以观察和复盘的目标" /></label><button disabled={busy || workspaceTitle.trim().length < 2 || workspaceObjective.trim().length < 5 || consentStatus('employee_growth_advisor') !== 'granted'} onClick={() => void addWorkspace()} className="platform-button platform-button--primary">新建私人议题</button></div><div className="platform-card-list">{!workspaces.length ? <p className="platform-empty">本人授权后，可以建立第一个只属于自己的成长议题。</p> : workspaces.map((item) => <article key={item.id} className="platform-card"><div className="platform-card__head"><div><span><LockKeyhole aria-hidden="true" />仅本人可见 · {WORKSPACE_STATUS_LABEL[item.status]}</span><h3>{item.title}</h3></div></div><p>{item.objective}</p><div className="platform-actions"><button onClick={() => void saveEnterpriseWorkspace(activeTenantId, { ...item, status: item.status === 'active' ? 'completed' : 'active' }).then(() => loadTenant(activeTenant))}>{item.status === 'active' ? '标记完成' : '重新开启'}</button><button className="is-danger" onClick={() => void removeWorkspace(item.id)}><Trash2 aria-hidden="true" />{pendingDeleteId === item.id ? '再次点击，永久删除' : '永久删除'}</button>{pendingDeleteId === item.id ? <button onClick={() => setPendingDeleteId('')}>取消</button> : null}</div></article>)}</div></section>
    </> : <p className="platform-empty">选择一个组织后，可管理本人授权与私人工作区。</p>}
  </div></main>
}

const ConsentRow = ({ label, description, granted, disabled, onChange }: { label: string; description: string; granted: boolean; disabled: boolean; onChange: (next: boolean) => void }) => <div className="platform-consent"><div><strong>{label}</strong><p>{description}</p></div><button type="button" role="switch" aria-checked={granted} disabled={disabled} onClick={() => onChange(!granted)} className={`platform-switch ${granted ? 'is-on' : ''}`}><span />{granted ? '已授权' : '未授权'}</button></div>

export default EnterprisePage
