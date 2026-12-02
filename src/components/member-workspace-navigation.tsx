'use client';

import { ApplicantDashboardOverview } from '@/components/applicant-dashboard-overview';
import { CompanyProfileDashboard } from '@/components/company-profile-dashboard';
import { FundingApplicationsDashboard } from '@/components/funding-applications-dashboard';
import { NotificationsDashboardCard } from '@/components/notifications';
import { ProjectsDashboard } from '@/components/projects-dashboard';

export function MemberWorkspaceNavigation({ userId, showApplicantOverview }: { userId: string; showApplicantOverview: boolean }) {
  return <section className="workspace-navigation-group applicant-workspace-group" aria-labelledby="applicant-workspace-title">
    <div className="workspace-navigation-heading"><span className="dash-label">APPLICANT WORKSPACE</span><h3 id="applicant-workspace-title">Your projects and applications</h3></div>
    <div className="workspace-navigation-cards"><CompanyProfileDashboard/><ProjectsDashboard/><FundingApplicationsDashboard/><NotificationsDashboardCard/></div>
    {showApplicantOverview && <ApplicantDashboardOverview userId={userId}/>}
  </section>;
}
