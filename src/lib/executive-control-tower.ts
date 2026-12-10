export type ExecutiveActivityItem = { id: string; title: string; detail: string; date: string; status?: string; href: string };
export type ExecutiveAnalytics = {
  updatedAt: string;
  counts: { companies: number; projects: number; applications: number; documents: number; introducers: number; meetings: number; leads: number };
  readiness: { ready: number; incomplete: number; averageScore: number | null; topMissing: { name: string; count: number }[] };
  distribution: { status: string; name: string; value: number }[];
  pipeline: { name: string; value: number }[];
  industries: { name: string; value: number }[];
  leaderboard: { name: string; referrals: number; applications: number; approved: number }[];
  months: { key: string; month: string; submissions: number; scheduled: number; cancelled: number }[];
  approval: { approved: number; rejected: number; rate: number | null };
  upcomingMeetings: number;
  activity: { applications: ExecutiveActivityItem[]; statuses: ExecutiveActivityItem[]; documents: ExecutiveActivityItem[]; leads: ExecutiveActivityItem[]; audit: ExecutiveActivityItem[] };
};
