'use client';

import { InternalWorkspaceGate } from '@/components/internal-workspace-gate';
import { NotificationsPage } from '@/components/notifications';

export default function Page() {
  return <InternalWorkspaceGate render={role => <NotificationsPage role={role}/>}/>;
}
