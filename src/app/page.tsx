'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/integrations/supabase/client';
import type { Session } from '@supabase/supabase-js';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, CircleHelp, FileCheck2, Files, Handshake, Landmark, Menu, ShieldCheck, X } from 'lucide-react';
import { WhyKccspi } from '@/components/why-kccspi';
import { ReviewerDashboardLink } from '@/components/reviewer-dashboard-link';
import { MemberWorkspaceNavigation } from '@/components/member-workspace-navigation';
import { ContactLeadForm } from '@/components/contact-lead-form';
import { BusinessRecordTable } from '@/components/business-record-table';
import { AccountAccessNotice, useAccountActivation } from '@/components/account-activation-gate';
import { LanguageSelector } from '@/components/language-selector';
import { useLanguage } from '@/components/language-provider';

type Project = { id: string; project_name: string; sector: string; location: string; funding_amount: string; status: string; created_at: string };
const links = [['About', '#about'], ['Why KCCSPI', '#why-kccspi'], ['Services', '#services'], ['Funding process', '#process'], ['Introducer program', '#introducers'], ['Contact', '#contact']];

export default function Home() {
  const { status: accountStatus } = useAccountActivation();
  const { t } = useLanguage();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<{ full_name: string | null; role: string } | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [signup, setSignup] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user || accountStatus !== 'active') { setProfile(null); setProjects([]); return; }
    const load = async () => {
      const { data: userProfile } = await supabase.from('profiles').select('full_name, role').eq('id', session.user.id).maybeSingle();
      if (userProfile) setProfile(userProfile);
      const { data } = await supabase.from('project_submissions').select('id, project_name, sector, location, funding_amount, status, created_at').eq('user_id', session.user.id).order('created_at', { ascending: false });
      setProjects(data ?? []);
    };
    load();
  }, [session, accountStatus]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice('');
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email'));
    const password = String(form.get('password'));
    if (signup) {
      const fullName = String(form.get('fullName'));
      const role = String(form.get('role'));
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: new URL('/#member', window.location.origin).href, data: { full_name: fullName, role } } });
      setNotice(error ? error.message : 'Account created. Check your email to confirm your address, then sign in.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setNotice(error.message); else setAuthOpen(false);
    }
    setBusy(false);
  }

  async function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!session?.user || accountStatus !== 'active') return;
    setBusy(true); setNotice('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const { error } = await supabase.from('project_submissions').insert({ user_id: session.user.id, project_name: form.get('projectName'), sector: form.get('sector'), location: form.get('location'), funding_amount: form.get('fundingAmount'), project_summary: form.get('summary') });
    if (error) setNotice(error.message); else {
      setNotice('Your project summary has been received. Our team will review the information provided.');
      formElement.reset();
      const { data } = await supabase.from('project_submissions').select('id, project_name, sector, location, funding_amount, status, created_at').eq('user_id', session.user.id).order('created_at', { ascending: false });
      setProjects(data ?? []);
    }
    setBusy(false);
  }

  return <main>
    <div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><a href="#contact">Speak with our team <ArrowUpRight size={13}/></a></div></div>
    <header className="site-header"><div className="wrap nav-wrap"><a className="brand" href="#home" aria-label="PFOS home"><span className="brand-symbol"><span/><span/><span/></span><span className="brand-type"><b>PFOS</b><small>BY KCCSPI</small></span></a>
      <nav className={mobileOpen ? 'nav-links open' : 'nav-links'}>{links.map(([label, href], index) => <a onClick={() => setMobileOpen(false)} key={href} href={href}>{[t('navAbout'), t('navWhy'), t('navServices'), t('navProcess'), t('navIntroducer'), t('navContact')][index] ?? label}</a>)}</nav>
      <div className="nav-actions"><LanguageSelector/><button className="login-link" onClick={() => session ? document.getElementById('member')?.scrollIntoView({ behavior: 'smooth' }) : setAuthOpen(true)}>{session ? t('memberPortal') : t('login')} <ArrowUpRight size={15}/></button><a href="#contact" className="nav-cta">{t('startConversation')} <ArrowRight size={15}/></a></div>
      <button className="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation">{mobileOpen ? <X/> : <Menu/>}</button></div></header>

    <section id="home" className="hero"><div className="hero-lines"/><div className="wrap hero-grid"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> PROJECT FINANCE OPERATING SYSTEM</div><h1>Good projects deserve<br/>a <em>clearer path</em> to capital.</h1><p className="hero-desc">A considered approach to project readiness and capital introductions—built for the people shaping Indonesia’s next chapter.</p><div className="hero-actions"><a className="button button-gold" href="#process">Explore the process <ArrowRight size={16}/></a><a className="text-link" href="#about">How we work <ArrowDown size={15}/></a></div><div className="hero-note"><ShieldCheck size={17}/><span>Independent facilitation. No funding guarantees.</span></div></div>
      <div className="hero-art"><div className="art-index">01 <span/> INDONESIA · PROJECT READINESS</div><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-sun"/><svg className="bridge" viewBox="0 0 590 420" fill="none" aria-label="Abstract bridge and infrastructure drawing"><path d="M24 322H567M52 338H541M97 321V272M493 321V272M97 276C161 180 209 148 295 148S429 180 493 276M129 257C183 191 224 169 295 169S408 191 461 257M97 276L129 257M493 276L461 257M295 150V318M179 204V319M411 204V319M235 175V320M355 175V320" stroke="#D0AD70" strokeWidth="2"/><path d="M38 345H556M65 358H525M88 372H500M113 386H472" stroke="#637287" strokeWidth="1"/><path d="M129 257L178 204M461 257L412 204M179 204L235 175M411 204L355 175M235 175L295 150L355 175" stroke="#EFE9DD" strokeWidth="1.4"/><circle cx="295" cy="149" r="5" fill="#D2AD70"/><circle cx="97" cy="276" r="4" fill="#D2AD70"/><circle cx="493" cy="276" r="4" fill="#D2AD70"/><path d="M65 312V280H78V312M512 312V280H525V312" stroke="#D0AD70" strokeWidth="1.5"/><path d="M38 316L52 311M556 316L541 311" stroke="#D0AD70"/></svg><div className="art-caption"><span>01 / 03</span><span>STRUCTURE BEFORE SCALE</span><span>—</span></div><div className="art-coordinate">06°12' S &nbsp; 106°49' E</div></div></div><a className="scroll-cue" href="#about"><span/> SCROLL TO EXPLORE</a></section>

    <div className="trust-strip"><div className="wrap trust-inner"><span className="trust-label">A focused role in the capital ecosystem</span><span><i/> Project readiness</span><span><i/> Capital introduction</span><span><i/> Stakeholder coordination</span></div></div>

    <section id="about" className="section about-section"><div className="wrap two-col"><div><div className="eyebrow dark"><span className="eyebrow-line"/> ABOUT PFOS</div><h2>Structure for<br/>better <em>conversations.</em></h2></div><div className="about-copy"><p className="lead">PFOS is the project finance operating system of KCC Strategic Partners Indonesia—bringing a clearer process to project readiness and capital introductions.</p><p>It gives project owners and professional introducers a practical starting point to organise information, understand next steps and engage with relevant stakeholders. KCCSPI facilitates introductions; it does not provide or arrange lending.</p><a href="#services" className="text-link dark-link">Explore how we work <ArrowRight size={15}/></a></div></div><div className="wrap boundary"><div className="boundary-icon"><Landmark size={19}/></div><div><b>An important distinction</b><p>KCCSPI is not a bank, lender, investment company or official funding institution. We do not provide financing or guarantee that capital will be secured. Each introduction is subject to independent assessment and due diligence.</p></div><ArrowUpRight className="boundary-arrow" size={17}/></div></section>

    <section id="services" className="section services-section"><div className="wrap"><div className="section-heading"><div><div className="eyebrow dark"><span className="eyebrow-line"/> WHAT WE DO</div><h2>Clarity at every<br/><em>stage of the journey.</em></h2></div><p>Structured support for project stakeholders navigating the path from early opportunity to a well-prepared introduction.</p></div><div className="service-grid"><article className="service-card"><span className="service-number">01</span><div className="service-icon"><FileCheck2/></div><h3>Project readiness</h3><p>Organise key project information, identify gaps and prepare for more productive financing conversations.</p><a href="#process">Learn about readiness <ArrowUpRight size={15}/></a></article><article className="service-card"><span className="service-number">02</span><div className="service-icon"><Handshake/></div><h3>Capital introductions</h3><p>Where appropriate, facilitate introductions between project stakeholders and independent capital sources.</p><a href="#introducers">How introductions work <ArrowUpRight size={15}/></a></article><article className="service-card"><span className="service-number">03</span><div className="service-icon"><Files/></div><h3>Process coordination</h3><p>Support clear communication, information flow and stakeholder alignment as discussions progress.</p><a href="#contact">Discuss your project <ArrowUpRight size={15}/></a></article></div></div></section>

    <WhyKccspi />

    <section id="process" className="section process-section"><div className="wrap process-wrap"><div className="process-intro"><div className="eyebrow"><span className="eyebrow-line"/> FUNDING PROCESS OVERVIEW</div><h2>Progress, built<br/>on <em>preparation.</em></h2><p>Every project is different. Our approach creates a clear framework for understanding whether and how we can help.</p><a className="button button-outline" href="#contact">Talk through your project <ArrowRight size={15}/></a></div><div className="steps"><article><span className="step-id">01</span><div><h3>Initial conversation</h3><p>Understand the project, its objectives and where it stands today.</p></div><span className="step-tag">LISTEN</span></article><article><span className="step-id">02</span><div><h3>Readiness review</h3><p>Review available information and identify the next useful steps.</p></div><span className="step-tag">ASSESS</span></article><article><span className="step-id">03</span><div><h3>Structured preparation</h3><p>Organise relevant project materials and clarify key considerations.</p></div><span className="step-tag">PREPARE</span></article><article><span className="step-id">04</span><div><h3>Potential introduction</h3><p>Where suitable, facilitate an introduction for independent consideration.</p></div><span className="step-tag">CONNECT</span></article><div className="process-foot"><CircleHelp size={17}/> No outcome is assured. Capital providers make their own independent decisions.</div></div></div></section>

    <section id="introducers" className="section introducer-section"><div className="wrap intro-grid"><div className="intro-visual"><div className="intro-visual-top"><span>PFOS / NETWORK</span><span>02 — 04</span></div><div className="network-core"><div className="network-ring ring-a"/><div className="network-ring ring-b"/><div className="network-node center-node"><span>KCC</span></div><div className="network-node node-a">P</div><div className="network-node node-b">A</div><div className="network-node node-c">C</div><div className="network-line line-a"/><div className="network-line line-b"/><div className="network-line line-c"/></div><div className="intro-visual-bottom"><span>PROJECT OWNERS</span><span>ADVISORS</span><span>CAPITAL SOURCES</span></div></div><div className="intro-copy"><div className="eyebrow dark"><span className="eyebrow-line"/> CAPITAL INTRODUCER PROGRAM</div><h2>Good introductions<br/>begin with <em>trust.</em></h2><p className="lead">A considered network for professionals who encounter promising projects and want to support the next step responsibly.</p><p>We welcome conversations with experienced advisors and introducers who value transparency, careful qualification and clear expectations. Participation is subject to discussion and appropriate due diligence.</p><a className="button button-navy" href="#contact">Enquire about the program <ArrowRight size={15}/></a><div className="intro-values"><span><Check size={14}/> Clear role boundaries</span><span><Check size={14}/> Responsible information sharing</span></div></div></div></section>

    <section id="home-cta" className="closing"><div className="wrap closing-inner"><div><div className="eyebrow"><span className="eyebrow-line"/> NEXT STEP</div><h2>Start with a<br/><em>conversation.</em></h2></div><div><p>Tell us a little about your project or your role in the ecosystem. We’ll help you understand whether there may be a useful next step.</p><a className="button button-gold" href="#contact">Get in touch <ArrowRight size={16}/></a></div><span className="closing-index">PFOS · 2025</span></div></section>

    <section id="contact" className="section contact-section"><div className="wrap contact-grid"><div><div className="eyebrow dark"><span className="eyebrow-line"/> CONTACT KCCSPI</div><h2>Let’s find the<br/><em>right next step.</em></h2><p>Share a brief introduction and our team will be in touch to continue the conversation.</p><div className="contact-meta"><span>INDONESIA</span><span>PROJECT FINANCE FACILITATION</span></div></div><ContactLeadForm/></div></section>

    <section id="member" className="section member-section"><div className="wrap">{session ? accountStatus !== 'active' ? <AccountAccessNotice/> : <div className="member-dashboard"><div className="eyebrow dark"><span className="eyebrow-line"/> SECURE MEMBER AREA</div><div className="dashboard-head"><div><h2>Welcome{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ' back'}.</h2><p>Your PFOS workspace · {profile?.role === 'capital_introducer' ? 'Capital introducer' : 'Project owner'}</p></div><button className="text-link dark-link" onClick={() => supabase.auth.signOut()}>Sign out <ArrowUpRight size={14}/></button></div><MemberWorkspaceNavigation userId={session.user.id} showApplicantOverview={profile?.role === 'project_owner'}/><ReviewerDashboardLink/><div className="dashboard-grid"><form className="submission-form" onSubmit={submitProject}><div className="dash-label">PROJECT INTAKE</div><h3>Introduce a project</h3><p>Share an initial overview. Do not include confidential, personal or commercially sensitive information at this stage.</p><label>Project name<input required name="projectName" placeholder="Project or opportunity name"/></label><div className="form-row"><label>Sector<input required name="sector" placeholder="e.g. Energy, infrastructure"/></label><label>Location<input required name="location" placeholder="City / province"/></label></div><label>Indicative funding requirement<input required name="fundingAmount" placeholder="Amount and currency (indicative)"/></label><label>Project overview<textarea required name="summary" rows={4} placeholder="Current stage, project scope and intended use of funds"/></label><button className="button button-navy" disabled={busy}>{busy ? 'Submitting…' : 'Submit project overview'} <ArrowRight size={15}/></button>{notice && <small className="notice-text">{notice}</small>}</form><div className="project-list"><div className="dash-label">YOUR SUBMISSIONS</div><h3>Project activity</h3><BusinessRecordTable name="project overviews" columns={[{ key: 'project', label: 'Project Name' }, { key: 'industry', label: 'Industry', filter: true }, { key: 'location', label: 'Location', filter: true }, { key: 'funding', label: 'Funding Requirement', kind: 'money' }, { key: 'status', label: 'Status', kind: 'status', filter: true }, { key: 'created', label: 'Submitted', kind: 'date' }]} initialSort="created" rows={projects.map(project => ({ key: project.id, values: { project: project.project_name, industry: project.sector, location: project.location, funding: project.funding_amount, status: project.status, created: project.created_at } }))} emptyMessage="Submitted project overviews will appear here."/><div className="dashboard-disclaimer"><ShieldCheck size={16}/> Submissions are for facilitation review only and do not constitute an application for or offer of financing.</div></div></div></div> : <div className="member-invite"><div><div className="eyebrow dark"><span className="eyebrow-line"/> PFOS MEMBER WORKSPACE</div><h2>A more organised<br/><em>way to move forward.</em></h2></div><div><p>Sign in or create an account to submit a project overview and follow your activity in one place.</p><button className="button button-navy" onClick={() => setAuthOpen(true)}>Open member portal <ArrowRight size={15}/></button></div></div>}</div></section>

    <footer className="footer"><div className="wrap footer-main"><a className="brand footer-brand" href="#home"><span className="brand-symbol"><span/><span/><span/></span><span className="brand-type"><b>PFOS</b><small>BY KCCSPI</small></span></a><p>Structured project readiness<br/>and thoughtful capital introductions.</p><div className="footer-links">{links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</div><a href="#home" className="back-top">BACK TO TOP ↑</a></div><div className="wrap footer-bottom"><span>© 2025 KCC Strategic Partners Indonesia</span><span>PFOS is a facilitation platform, not a bank, lender or funding institution.</span><span>Jakarta · Indonesia</span></div></footer>

    {authOpen && <div className="modal-backdrop" onClick={() => { setAuthOpen(false); setNotice(''); }}><div className="auth-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => { setAuthOpen(false); setNotice(''); }} aria-label="Close"><X size={19}/></button><div className="eyebrow dark"><span className="eyebrow-line"/> PFOS MEMBER ACCESS</div><h2>{signup ? 'Create your account.' : 'Welcome back.'}</h2><p>{signup ? 'Choose your registration pathway and create a basic PFOS profile.' : 'Sign in to access your PFOS workspace.'}</p><form onSubmit={handleAuth}>{signup && <><label>Full name<input name="fullName" required placeholder="Your name"/></label><label>Registration type<select name="role"><option value="project_owner">Funding Applicant Registration</option><option value="capital_introducer">Capital Introducer Registration</option></select></label></>}<label>Email address<input name="email" type="email" required placeholder="you@organisation.com"/></label><label>Password<input name="password" type="password" required minLength={8} placeholder="At least 8 characters"/></label><button className="button button-navy" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Continue registration' : 'Sign in'} <ArrowRight size={15}/></button>{!signup && <Link className="self-start text-xs font-semibold text-[var(--navy)] underline underline-offset-4" href="/forgot-password">Forgot Password?</Link>}{notice && <small className="notice-text">{notice}</small>}</form><button className="switch-auth" onClick={() => { setSignup(!signup); setNotice(''); }}>{signup ? 'Already a member? Sign in' : 'New to PFOS? Create an account'}</button><small className="auth-disclaimer">Your account is for project facilitation only. KCCSPI does not offer or guarantee financing.</small></div></div>}
  </main>;
}
