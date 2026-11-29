"use client";

import { useState } from "react";
import { getAuthMailboxUrl } from "@/services/api";

interface ConnectState {
  connectingTeamId: string | null;
  /** Raw caught error; render with <BillingErrorMessage> so 402/403 get the billing message. */
  connectError: unknown;
}

async function startMailboxOAuth(teamId: string): Promise<void> {
  const { url } = await getAuthMailboxUrl("microsoft", teamId);
  window.location.href = url;
}

/** Starts Microsoft OAuth for one specific team, so the backend never has to guess the team. */
export function useConnectMailbox() {
  const [state, setState] = useState<ConnectState>({ connectingTeamId: null, connectError: null });
  function connectMailbox(teamId: string) {
    setState({ connectingTeamId: teamId, connectError: null });
    startMailboxOAuth(teamId).catch((caught: unknown) =>
      setState({ connectingTeamId: null, connectError: caught }));
  }
  return { ...state, connectMailbox };
}
