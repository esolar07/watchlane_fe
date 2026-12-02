"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Lock, Save, Users } from "lucide-react";
import { toast } from "sonner";
import { BillingErrorMessage, describeBillingError } from "@/components/BillingNotice";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Pill, Section } from "@/components/settings/SettingsParts";
import { ReportEmpty, ReportError, ReportLoading } from "@/components/reports/ReportStates";
import { ReportsPageHeader, ReportsTabs, useCanManageReports } from "@/components/reports/ReportsTabs";
import { TimeZonePicker } from "@/components/reports/SettingsFields";
import { useReportSettings } from "@/hooks/useReporting";
import { ApiError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { updateReportSettings } from "@/services/api";
import type { ReportSettings, ReportSettingsUpdate } from "@/types/reporting";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface Draft {
  enabled: boolean;
  recipientIds: string[];
  dayOfWeek: number;
  deliveryTime: string;
  timezone: string;
}

function toDraft(settings: ReportSettings): Draft {
  return {
    enabled: settings.enabled,
    // A recipient whose user no longer exists has no id to send back; it drops off on the next save.
    recipientIds: settings.recipients.flatMap((recipient) => (recipient.userId ? [recipient.userId] : [])),
    dayOfWeek: settings.dayOfWeek,
    deliveryTime: settings.deliveryTime,
    timezone: settings.timezone,
  };
}

const sameIds = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

/**
 * Only what changed. Sending an unchanged `enabled: true` would trip the plan check on Starter,
 * where turning the report off must still work.
 */
function buildUpdate(saved: Draft, draft: Draft): ReportSettingsUpdate | null {
  const update: ReportSettingsUpdate = {};
  if (draft.enabled !== saved.enabled) update.enabled = draft.enabled;
  if (!sameIds(draft.recipientIds, saved.recipientIds)) update.recipientUserIds = draft.recipientIds;
  if (draft.dayOfWeek !== saved.dayOfWeek) update.dayOfWeek = draft.dayOfWeek;
  if (draft.deliveryTime !== saved.deliveryTime) update.deliveryTime = draft.deliveryTime;
  if (draft.timezone !== saved.timezone) update.timezone = draft.timezone;
  return Object.keys(update).length > 0 ? update : null;
}

export default function ReportSettingsPage() {
  const canManage = useCanManageReports();
  const settings = useReportSettings(canManage);

  return (
    <div className="space-y-6">
      <ReportsPageHeader description="Who gets the weekly report, and when" />
      <ReportsTabs />
      {!canManage ? (
        <ReportEmpty icon={Lock} title="Only owners and admins manage reports" description="Ask a workspace owner or admin to change who receives the weekly report." />
      ) : settings.error ? (
        <ReportError error={settings.error} notFound="Report settings aren't available" onRetry={settings.refetch} />
      ) : !settings.data ? (
        <ReportLoading />
      ) : (
        <SettingsForm settings={settings.data} onSaved={settings.setData} />
      )}
    </div>
  );
}

interface RecipientRow {
  key: string;
  userId: string | null;
  name: string | null;
  email: string;
  note: string;
  /** Saved earlier but no longer an owner/admin, or the user is gone. */
  stale: boolean;
}

/** Owner and admins first, then anyone saved earlier who is no longer eligible. */
function recipientRows(settings: ReportSettings): RecipientRow[] {
  const eligible = settings.eligibleRecipients.map((person): RecipientRow => ({
    key: person.userId, userId: person.userId, name: person.name, email: person.email,
    note: person.role === "OWNER" ? "Owner" : "Admin", stale: false,
  }));
  const eligibleIds = new Set(eligible.map((row) => row.userId));
  const stale = settings.recipients
    .filter((recipient) => !recipient.userId || !eligibleIds.has(recipient.userId))
    .map((recipient, index): RecipientRow => ({
      key: recipient.userId ?? `removed-${index}`, userId: recipient.userId, name: null, email: recipient.email,
      note: recipient.userId ? "No longer an owner or admin" : "User removed", stale: true,
    }));
  return [...eligible, ...stale];
}

function SettingsForm({ settings, onSaved }: { settings: ReportSettings; onSaved: (next: ReportSettings) => void }) {
  const saved = useMemo(() => toDraft(settings), [settings]);
  const [draft, setDraft] = useState<Draft>(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [invalidIds, setInvalidIds] = useState<Set<string>>(new Set());
  const rows = useMemo(() => recipientRows(settings), [settings]);
  const update = buildUpdate(saved, draft);
  const available = settings.weeklyReportsAvailable;
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  function toggleRecipient(userId: string, checked: boolean) {
    set({ recipientIds: checked ? [...draft.recipientIds, userId] : draft.recipientIds.filter((id) => id !== userId) });
  }

  async function save() {
    if (!update) return;
    setSaving(true);
    setError(null);
    setInvalidIds(new Set());
    try {
      const next = await updateReportSettings(update);
      onSaved(next);
      setDraft(toDraft(next));
      toast.success("Report settings saved");
    } catch (caught) {
      const refused = caught instanceof ApiError ? caught.body.unauthorizedUserIds : undefined;
      if (refused?.length) setInvalidIds(new Set(refused));
      setError(caught);
      toast.error("Couldn't save report settings", {
        description: describeBillingError(caught, "current") ?? (caught instanceof Error ? caught.message : undefined),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {!available && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-warning/25 bg-warning/8 px-4 py-3 text-sm">
          <Lock className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <p className="flex-1">The weekly report isn&apos;t included in your plan. If it&apos;s already on, you can still turn it off.</p>
          <Button asChild size="sm" variant="outline"><Link href="/pricing">Upgrade plan</Link></Button>
        </div>
      )}

      <Section
        title="Weekly report email"
        description="One email per week covering every mailbox in the workspace. It covers the previous Monday–Sunday."
        action={
          <div className="flex items-center gap-2">
            <Label htmlFor="weekly-report-enabled" className="text-sm text-muted-foreground">Enabled</Label>
            <Switch
              id="weekly-report-enabled"
              checked={draft.enabled}
              // On Starter, only turning an enabled report off is allowed.
              disabled={!available && !saved.enabled && !draft.enabled}
              onCheckedChange={(enabled) => set({ enabled })}
            />
          </div>
        }
      >
        <div className="space-y-4 px-4 py-4">
          <div>
            <p className="text-sm font-medium">Schedule</p>
            <p className="text-xs text-muted-foreground">The time zone is the workspace&apos;s, and also sets where each report week starts and ends.</p>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Day" htmlFor="report-day">
              <Select value={String(draft.dayOfWeek)} onValueChange={(value) => set({ dayOfWeek: Number(value) })} disabled={!available}>
                <SelectTrigger id="report-day" className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DAYS.map((day, index) => <SelectItem key={day} value={String(index)}>{day}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Time (24h)" htmlFor="report-time">
              <Input
                id="report-time"
                type="time"
                step={60}
                value={draft.deliveryTime}
                onChange={(event) => { if (event.target.value) set({ deliveryTime: event.target.value.slice(0, 5) }); }}
                disabled={!available}
                className="w-32"
              />
            </Field>
            <Field label="Time zone" htmlFor="report-timezone">
              <TimeZonePicker id="report-timezone" value={draft.timezone} onChange={(timezone) => set({ timezone })} disabled={!available} />
            </Field>
          </div>
        </div>
      </Section>

      <Section icon={Users} title="Recipients" description="The workspace owner and admins can receive the weekly report.">
        <ul className="divide-y">
          {rows.map((row) => {
            const checkboxId = `recipient-${row.key}`;
            const invalid = row.userId !== null && invalidIds.has(row.userId);
            const checked = row.userId !== null && draft.recipientIds.includes(row.userId);
            return (
              <li key={row.key} className={cn("flex items-center gap-3 px-4 py-3", invalid && "bg-destructive/8")}>
                <Checkbox
                  id={checkboxId}
                  checked={checked}
                  // Stale rows can only be unchecked; nobody new can be added outside owner/admins.
                  disabled={!available || row.userId === null || (row.stale && !checked)}
                  onCheckedChange={(next) => row.userId && toggleRecipient(row.userId, next === true)}
                  aria-invalid={invalid || undefined}
                />
                <label htmlFor={checkboxId} className="min-w-0 flex-1 cursor-pointer">
                  <span className={cn("block truncate text-sm font-medium", row.stale && "text-muted-foreground")}>{row.name || row.email}</span>
                  {row.name && <span className="block truncate font-mono text-xs text-muted-foreground">{row.email}</span>}
                </label>
                {invalid ? (
                  <span className="text-xs font-medium text-destructive">Can&apos;t receive this report</span>
                ) : (
                  <Pill tone={row.note === "Owner" ? "primary" : "muted"}>{row.note}</Pill>
                )}
              </li>
            );
          })}
        </ul>
        {draft.enabled && draft.recipientIds.length === 0 && (
          <p className="border-t px-4 py-3 text-xs text-warning">No one is selected, so the report won&apos;t be emailed to anyone.</p>
        )}
      </Section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t bg-background/90 px-4 py-3 backdrop-blur-sm md:-mx-6 md:px-6">
        {invalidIds.size > 0 && (
          <p role="alert" className="mr-auto text-sm text-destructive">
            Highlighted people can&apos;t receive the report. Uncheck them and save again.
          </p>
        )}
        {Boolean(error) && invalidIds.size === 0 && <div className="mr-auto"><BillingErrorMessage error={error} /></div>}
        <Button variant="ghost" disabled={!update || saving} onClick={() => { setDraft(saved); setInvalidIds(new Set()); setError(null); }}>
          Discard changes
        </Button>
        <Button onClick={save} disabled={!update || saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium">{label}</Label>
      {children}
    </div>
  );
}
