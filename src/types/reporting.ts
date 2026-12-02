export type MailboxType = "shared" | "personal";
export type WeeklyReportStatus = "GENERATED" | "DELIVERED" | "DELIVERY_FAILED";
export type ReportingLevel = "full" | "basic";
export type ReportPeriodPreset = "7d" | "30d" | "90d";

export interface SlaMetrics {
  conversationsReceived: number;
  conversationsResponded: number;
  /** null = no completed SLA cycles. */
  slaCompliancePercent: number | null;
  metCycles: number;
  breachedCycles: number;
  breachedConversations: number;
  pendingCycles: number;
  ongoingBreaches: number;
  /** Seconds. */
  averageFirstResponseSeconds: number | null;
  /** Seconds, completed breaches only. */
  averageBreachDurationSeconds: number | null;
  reconstructedCycles: number;
}

export type ComparedMetricKey =
  | "conversationsReceived"
  | "conversationsResponded"
  | "slaCompliancePercent"
  | "breachedConversations"
  | "averageFirstResponseSeconds"
  | "averageBreachDurationSeconds";

/** current - previous, per metric; null when either side has no value. */
export type MetricChange = Record<ComparedMetricKey, number | null>;

export interface ReportWindow {
  start: string;
  end: string;
}

export interface PeriodComparison {
  window: ReportWindow;
  metrics: SlaMetrics;
  change: MetricChange;
}

export interface ReportMailbox {
  id: string;
  emailAddress: string;
  ownerName: string;
  mailboxType: MailboxType;
  teamId: string;
  teamName: string;
}

export interface LiveMailboxStatus {
  openConversations: number;
  atRiskConversations: number;
  overdueConversations: number;
}

export interface Retention {
  requestedStart: string;
  earliestAvailable: string | null;
  clampedByRetention: boolean;
}

/** Either a preset or an explicit range; endDate is exclusive. */
export type ReportWindowQuery =
  | { period: ReportPeriodPreset }
  | { startDate: string; endDate: string };

export interface MailboxReportRow {
  mailbox: ReportMailbox;
  metrics: SlaMetrics;
  live: LiveMailboxStatus;
}

export interface MailboxReportList {
  period: ReportWindow;
  retention: Retention;
  totals: SlaMetrics;
  mailboxes: MailboxReportRow[];
}

export interface TrendPoint {
  bucketStart: string;
  metrics: SlaMetrics;
}

export interface ReportFolder {
  id: string;
  name: string;
  path: string;
}

export interface MailboxReportDetail extends MailboxReportRow {
  /** Set when the report is filtered to one folder (?folderId=). */
  folder: ReportFolder | null;
  /** Per monitored folder (Sent Items excluded); null without folder monitoring or when filtered. */
  folders: { folder: ReportFolder; metrics: SlaMetrics }[] | null;
  period: ReportWindow;
  retention: Retention;
  reportingLevel: ReportingLevel;
  trends: TrendPoint[] | null;
  /** null on basic plans, and on full plans when the previous period falls outside retention. */
  comparison: PeriodComparison | null;
}

export interface WeeklyReportSummary {
  id: string;
  reportType: "WORKSPACE_WEEKLY";
  periodStart: string;
  periodEnd: string;
  timezone: string;
  generatedAt: string;
  status: WeeklyReportStatus;
}

export type MailboxTrend = "improving" | "declining" | "steady" | "insufficient_data";

export interface MailboxPerformance {
  mailbox: ReportMailbox;
  metrics: SlaMetrics;
  /** null when the previous week falls outside retention. */
  previousMetrics: SlaMetrics | null;
  trend: MailboxTrend;
}

/** The stored workspace report (WeeklyReport.metrics); GET /reports/weekly builds the same shape live. */
export interface WorkspaceReport {
  reportType: "WORKSPACE_WEEKLY";
  workspace: { id: string; name: string };
  period: { start: string; end: string; firstDay: string; lastDay: string; timezone: string };
  metrics: SlaMetrics;
  previousPeriod: PeriodComparison | null;
  mailboxes: MailboxPerformance[];
}

export interface DeliverySummary {
  sent: number;
  pending: number;
  failed: number;
}

export interface WeeklyReport extends WeeklyReportSummary {
  metrics: WorkspaceReport;
  deliverySummary: DeliverySummary;
}

export interface WeeklyReportFilters {
  status?: WeeklyReportStatus;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export interface ReportRecipient {
  /** null if the user no longer exists. */
  userId: string | null;
  email: string;
}

export interface EligibleRecipient {
  userId: string;
  email: string;
  name: string | null;
  role: "OWNER" | "ADMIN";
}

/** The workspace weekly report: one email per workspace per week. */
export interface ReportSettings {
  weeklyReportsAvailable: boolean;
  enabled: boolean;
  /** 0 = Sunday … 6 = Saturday. */
  dayOfWeek: number;
  /** "HH:MM", 24h. */
  deliveryTime: string;
  /** The workspace's IANA time zone. */
  timezone: string;
  recipients: ReportRecipient[];
  /** The workspace owner and admins: the only people who can receive the report. */
  eligibleRecipients: EligibleRecipient[];
}

/** Omitted fields stay unchanged; recipientUserIds replaces the list. */
export interface ReportSettingsUpdate {
  enabled?: boolean;
  recipientUserIds?: string[];
  dayOfWeek?: number;
  deliveryTime?: string;
  timezone?: string;
}
