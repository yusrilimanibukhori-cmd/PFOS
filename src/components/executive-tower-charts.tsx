'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BarChart3, CalendarDays, ChevronRight, Handshake, Layers3, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Funnel, FunnelChart, Pie, PieChart, Tooltip, XAxis, YAxis, Line, LineChart } from 'recharts';
import { ChartContainer } from '@/components/ui/chart';
import type { ExecutiveAnalytics } from '@/lib/executive-control-tower';

const palette = ['var(--tower-teal)', 'var(--tower-blue)', 'var(--tower-gold)', 'var(--tower-violet)', 'var(--tower-slate)', 'var(--tower-red)'];
const tooltipStyle = { borderRadius: 14, border: '1px solid var(--line)', backgroundColor: '#fff', color: 'var(--ink)', fontSize: 12, boxShadow: '0 8px 30px #14243a14' };

export function TowerPanel({ title, eyebrow, children, className = '', action }: { title: string; eyebrow: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return <section className={`min-w-0 rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-[0_4px_24px_-16px_rgba(20,36,58,0.15)] md:p-6 ${className}`}><div className="mb-5 flex items-start justify-between gap-3"><div><span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">{eyebrow}</span><h2 className="mt-1.5 text-lg font-semibold tracking-tight text-[var(--navy)]">{title}</h2></div>{action}</div>{children}</section>;
}

function EmptyChart({ message }: { message: string }) {
  return <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl bg-[var(--paper)] p-6 text-center"><BarChart3 className="text-[var(--tower-teal)]" size={30}/><p className="max-w-xs text-xs leading-relaxed text-[var(--muted)]">{message}</p></div>;
}

export function ExecutiveTowerCharts({ data }: { data: ExecutiveAnalytics }) {
  const statuses = data.distribution.filter(item => item.value > 0);
  const topIndustries = data.industries.slice(0, 5);
  if (data.industries.length > 5) topIndustries.push({ name: 'Other industries', value: data.industries.slice(5).reduce((sum, item) => sum + item.value, 0) });
  const decisions = [{ name: 'Approved', value: data.approval.approved }, { name: 'Rejected', value: data.approval.rejected }];
  const submittedThisMonth = data.months[data.months.length - 1]?.submissions ?? 0;
  return <>
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr_0.85fr]">
      <TowerPanel title="Application pipeline" eyebrow="Portfolio progression" action={<Layers3 size={19} className="text-[var(--tower-teal)]"/>}>
        {data.pipeline.some(stage => stage.value > 0) ? <ChartContainer config={{ value: { label: 'Applications', color: palette[0] } }} className="h-56 w-full aspect-auto"><FunnelChart><Tooltip contentStyle={tooltipStyle} formatter={value => [value, 'Applications']}/><Funnel dataKey="value" nameKey="name" data={data.pipeline} isAnimationActive={false}>{data.pipeline.map((stage, index) => <Cell key={stage.name} fill={palette[index]}/>)}</Funnel></FunnelChart></ChartContainer> : <EmptyChart message="The pipeline will appear when applications enter active stages."/>}
        <div className="mt-3 grid grid-cols-4 gap-2">{data.pipeline.map((stage, index) => <div key={stage.name} className="rounded-xl bg-[var(--paper)] px-2 py-3 text-center"><span className="text-[10px] text-[var(--muted)]">{stage.name}</span><div className="mt-1 flex items-center justify-center gap-1 text-lg font-semibold text-[var(--navy)]">{stage.value}{index < 3 && <ChevronRight size={12} className="text-[var(--muted)]"/>}</div></div>)}</div>
        <p className="mt-3 text-[10px] leading-relaxed text-[var(--muted)]">Current-stage occupancy, not historical conversion. On-hold and rejected applications appear in status distribution.</p>
      </TowerPanel>
      <TowerPanel title="Status distribution" eyebrow="Workflow composition" action={<BarChart3 size={19} className="text-[var(--tower-blue)]"/>}>
        {statuses.length ? <><ChartContainer config={{ value: { label: 'Applications' } }} className="h-48 w-full aspect-auto"><PieChart><Tooltip contentStyle={tooltipStyle}/><Pie data={statuses} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={3} strokeWidth={0}>{statuses.map((item, index) => <Cell key={item.status} fill={item.status === 'approved' ? palette[0] : item.status === 'rejected' ? palette[5] : palette[index % palette.length]}/>)}</Pie></PieChart></ChartContainer><ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">{statuses.map(item => <li key={item.status} className="flex justify-between gap-2 text-[10px]"><span className="text-[var(--muted)]">{item.name}</span><b className="text-[var(--navy)]">{item.value}</b></li>)}</ul></> : <EmptyChart message="No application statuses recorded yet."/>}
      </TowerPanel>
      <TowerPanel title="Approval rate" eyebrow="Decision performance" action={<TrendingUp size={19} className="text-[var(--tower-teal)]"/>}>
        <div className="relative">{data.approval.rate !== null ? <ChartContainer config={{ value: { label: 'Decisions' } }} className="h-56 w-full aspect-auto"><PieChart><Tooltip contentStyle={tooltipStyle}/><Pie data={decisions} dataKey="value" nameKey="name" innerRadius={70} outerRadius={88} strokeWidth={0}><Cell fill={palette[0]}/><Cell fill={palette[5]}/></Pie></PieChart></ChartContainer> : <div className="h-56"/>}<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-4xl font-semibold tracking-tight text-[var(--navy)]">{data.approval.rate === null ? '—' : `${data.approval.rate.toFixed(1)}%`}</span><span className="mt-2 text-xs text-[var(--muted)]">{data.approval.rate === null ? 'No final decisions yet' : 'of final decisions'}</span></div></div>
        <div className="mt-3 flex justify-between rounded-xl bg-[var(--paper)] p-3 text-xs"><span className="text-[var(--tower-teal)]">Approved <b>{data.approval.approved}</b></span><span className="text-[var(--tower-red)]">Rejected <b>{data.approval.rejected}</b></span></div><p className="mt-3 text-[10px] leading-relaxed text-[var(--muted)]">Approved ÷ (approved + rejected). Pending and on-hold applications are excluded.</p>
      </TowerPanel>
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <TowerPanel title="Monthly submission trend" eyebrow="Last 12 months · UTC" action={<span className="rounded-full bg-teal-50 px-3 py-1.5 text-[10px] font-semibold text-[var(--tower-teal)]">{submittedThisMonth} this month</span>}>
        {data.months.some(month => month.submissions) ? <ChartContainer config={{ submissions: { label: 'Submissions', color: palette[0] } }} className="h-64 w-full aspect-auto"><LineChart data={data.months} margin={{ left: -20, right: 12, top: 10 }}><CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5"/><XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={10} minTickGap={15}/><YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={10}/><Tooltip contentStyle={tooltipStyle}/><Line type="monotone" dataKey="submissions" name="Submissions" stroke={palette[0]} strokeWidth={3} dot={{ r: 3, fill: palette[0] }} activeDot={{ r: 6 }}/></LineChart></ChartContainer> : <EmptyChart message="No recorded application submissions in the last 12 months."/>}
        <p className="mt-3 text-[10px] leading-relaxed text-[var(--muted)]">Counted once per application, using its first recorded submitted status. Unsubmitted drafts are excluded.</p>
      </TowerPanel>
      <TowerPanel title="Industry distribution" eyebrow="Project portfolio" action={<BarChart3 size={19} className="text-[var(--tower-gold)]"/>}>
        {topIndustries.length ? <ChartContainer config={{ value: { label: 'Projects', color: palette[1] } }} className="h-64 w-full aspect-auto"><BarChart data={topIndustries} layout="vertical" margin={{ left: 5, right: 25 }}><CartesianGrid horizontal={false} stroke="var(--line)" strokeDasharray="3 5"/><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={10}/><YAxis type="category" dataKey="name" width={125} tickLine={false} axisLine={false} fontSize={10}/><Tooltip contentStyle={tooltipStyle}/><Bar dataKey="value" name="Projects" fill={palette[1]} radius={[0, 6, 6, 0]} barSize={22}/></BarChart></ChartContainer> : <EmptyChart message="Project industry classifications will appear here."/>}
      </TowerPanel>
      <TowerPanel title="Capital introducer leaderboard" eyebrow="Network contribution · top five" action={<Handshake size={19} className="text-[var(--tower-gold)]"/>}>
        {data.leaderboard.length ? <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-[var(--line)] text-[10px] text-[var(--muted)]"><th className="pb-3 font-medium">Introducer</th><th className="pb-3 text-right font-medium">Referrals</th><th className="pb-3 text-right font-medium">Applications</th><th className="pb-3 text-right font-medium">Approved</th></tr></thead><tbody>{data.leaderboard.map((person, index) => <tr key={`${person.name}-${index}`} className="border-b border-[var(--line)] last:border-0"><td className="py-4 pr-3"><div className="flex items-center gap-3"><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-semibold ${index === 0 ? 'bg-amber-100 text-amber-900' : 'bg-[var(--paper)] text-[var(--muted)]'}`}>{String(index + 1).padStart(2, '0')}</span><b className="text-[var(--navy)]">{person.name}</b></div></td><td className="text-right tabular-nums text-[var(--muted)]">{person.referrals}</td><td className="text-right font-semibold tabular-nums text-[var(--tower-teal)]">{person.applications}</td><td className="text-right tabular-nums text-[var(--navy)]">{person.approved}</td></tr>)}</tbody></table></div> : <EmptyChart message="Registered capital introducers and their attributed applications will appear here."/>}<p className="mt-4 text-[10px] leading-relaxed text-[var(--muted)]">Ranked by attributed applications, then referrals. Attribution follows the applicant company’s linked referral.</p>
      </TowerPanel>
      <TowerPanel title="Meeting activity" eyebrow="Scheduled dates · last 12 months UTC" action={<Link href="/review/meetings" className="flex items-center gap-1 text-[10px] font-medium text-[var(--tower-teal)]">View meetings <ArrowUpRight size={13}/></Link>}>
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-[var(--paper)] p-3"><CalendarDays size={18} className="text-[var(--tower-teal)]"/><span className="text-xs text-[var(--muted)]"><b className="mr-1 text-lg text-[var(--navy)]">{data.upcomingMeetings}</b> upcoming scheduled meetings</span></div>
        {data.months.some(month => month.scheduled || month.cancelled) ? <ChartContainer config={{ scheduled: { label: 'Scheduled', color: palette[0] }, cancelled: { label: 'Cancelled', color: palette[5] } }} className="h-48 w-full aspect-auto"><BarChart data={data.months} margin={{ left: -20, right: 10 }}><CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5"/><XAxis dataKey="month" tickLine={false} axisLine={false} minTickGap={15} fontSize={10}/><YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={10}/><Tooltip contentStyle={tooltipStyle}/><Bar dataKey="scheduled" name="Scheduled" fill={palette[0]} radius={[4, 4, 0, 0]}/><Bar dataKey="cancelled" name="Cancelled" fill={palette[5]} radius={[4, 4, 0, 0]}/></BarChart></ChartContainer> : <EmptyChart message="Meeting dates and cancellation activity will appear once meetings are scheduled."/>}
      </TowerPanel>
    </div>
  </>;
}
