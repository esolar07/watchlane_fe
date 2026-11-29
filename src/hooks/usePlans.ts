"use client";

import { useEffect, useState } from "react";
import { getPlans } from "@/services/api";
import type { Plan } from "@/types/plan";

interface PlansState {
  plans: Plan[];
  isLoading: boolean;
  error: string | null;
}

// One request per page load; every plan display reads from this same list.
let plansRequest: Promise<Plan[]> | null = null;

function loadPlansOnce(): Promise<Plan[]> {
  plansRequest ??= getPlans().catch((caught) => {
    plansRequest = null;
    throw caught;
  });
  return plansRequest;
}

export function usePlans(): PlansState {
  const [state, setState] = useState<PlansState>({ plans: [], isLoading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    loadPlansOnce()
      .then((plans) => { if (!cancelled) setState({ plans, isLoading: false, error: null }); })
      .catch((caught) => {
        if (!cancelled) setState({ plans: [], isLoading: false, error: caught instanceof Error ? caught.message : "Failed to load plans" });
      });
    return () => { cancelled = true; };
  }, []);
  return state;
}
