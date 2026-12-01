"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Formspark form that collects Gmail waitlist sign-ups. */
const WAITLIST_ENDPOINT = "https://submit-form.com/KuurWXP3e";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "collapsed" | "open" | "sending" | "done";

function GmailLogo() {
  return (
    <svg width="20" height="16" viewBox="0 0 24 18" aria-hidden="true">
      <path d="M1.64 18h3.82V8.73L0 4.64v11.72C0 17.27.74 18 1.64 18z" fill="#4285F4" />
      <path d="M18.55 18h3.81c.91 0 1.64-.73 1.64-1.64V4.64l-5.45 4.09" fill="#34A853" />
      <path d="M18.55 1.64v7.09L24 4.64V2.45C24 .43 21.69-.72 20.07.5" fill="#FBBC04" />
      <path d="M5.45 8.73V1.64L12 6.55l6.55-4.91v7.09L12 13.64" fill="#EA4335" />
      <path d="M0 2.45v2.19l5.45 4.09V1.64L3.93.5C2.31-.72 0 .43 0 2.45z" fill="#C5221F" />
    </svg>
  );
}

/**
 * "Using Gmail?" card on login and signup. Only Microsoft mailboxes are supported today, so Gmail
 * users can leave their name, email and company to hear when Gmail support ships.
 */
export function GmailWaitlist({ source }: { source: "login" | "signup" }) {
  const [status, setStatus] = useState<Status>("collapsed");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [error, setError] = useState<string | null>(null);

  const valid = name.trim() !== "" && company.trim() !== "" && EMAIL_PATTERN.test(email.trim());

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!valid) return;
    setStatus("sending");
    setError(null);
    try {
      const response = await fetch(WAITLIST_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), company: company.trim(), source }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setStatus("done");
    } catch {
      setError("Couldn't join the waitlist. Please try again.");
      setStatus("open");
    }
  }

  return (
    <section aria-labelledby="gmail-waitlist-title" className="rounded-lg border bg-surface-nested p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-card">
          <GmailLogo />
        </span>
        <div className="min-w-0 flex-1">
          <p id="gmail-waitlist-title" className="font-medium">Using Gmail?</p>
          <p className="text-muted-foreground">
            {status === "done" ? "You're on the list. We'll email you when Gmail support is ready." : "Gmail support is coming soon."}
          </p>
        </div>
        {status === "collapsed" && (
          <Button variant="outline" size="sm" onClick={() => setStatus("open")}>Join waitlist</Button>
        )}
        {status === "done" && <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />}
      </div>

      {(status === "open" || status === "sending") && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-2.5" noValidate>
          <Input
            aria-label="Full name"
            placeholder="Full name"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={status === "sending"}
            autoFocus
            className="h-10"
          />
          <Input
            aria-label="Gmail address"
            type="email"
            placeholder="you@gmail.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={status === "sending"}
            className="h-10"
          />
          <Input
            aria-label="Company name"
            placeholder="Company name"
            autoComplete="organization"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            disabled={status === "sending"}
            className="h-10"
          />
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <Button type="submit" className="h-10 w-full text-[13px]" disabled={!valid || status === "sending"}>
            {status === "sending" ? "Joining…" : "Join waitlist"}
          </Button>
        </form>
      )}
    </section>
  );
}
