'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FolderKanban } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function ProjectsDashboard() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { count: projectCount } = await supabase.from('projects').select('id', { count: 'exact', head: true }).eq('user_id', data.user.id);
      setCount(projectCount ?? 0);
    });
  }, []);
  return <div className="company-dashboard-card">
    <div className="company-card-icon"><FolderKanban size={18}/></div>
    <div className="company-card-copy"><span className="dash-label">TOTAL PROJECTS</span><b>{count ? `${count} ${count === 1 ? 'project' : 'projects'} submitted` : 'Manage your projects'}</b><small>Create and track multiple projects under your company profile.</small></div>
    <Link className="company-card-link" href="/projects">View projects <ArrowRight size={14}/></Link>
  </div>;
}
