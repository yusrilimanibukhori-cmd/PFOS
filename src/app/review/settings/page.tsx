'use client';

import { ShieldCheck } from 'lucide-react';
import { InternalWorkspaceGate, WorkspaceFrame } from '@/components/internal-workspace-gate';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import { internalRoleLabels } from '@/lib/internal-roles';

export default function Page() {
  return <InternalWorkspaceGate superAdminOnly render={role => <WorkspaceFrame>
    <InternalWorkspaceNav role={role}/>
    <div className="company-heading"><div className="company-title-icon"><ShieldCheck size={20}/></div><div><span className="dash-label">ADMINISTRATION</span><h1>System Settings</h1><p>Current internal workspace configuration. System settings are not editable in PFOS.</p></div></div>
    <section className="review-card"><h2>Access configuration</h2><dl><div><dt>Internal roles</dt><dd>{Object.values(internalRoleLabels).join(', ')}</dd></div><div><dt>Operational workspace</dt><dd>Shared by Managers and Super Admins</dd></div><div><dt>Administrative access</dt><dd>Super Admin only</dd></div><div><dt>Manager review notifications</dt><dd>Assigned applications only</dd></div></dl></section>
  </WorkspaceFrame>}/>;
}
