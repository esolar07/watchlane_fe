"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { clearReturnPath, peekReturnPath } from "@/lib/return-path";

/**
 * The Microsoft sign-in callback lands here. Send the user back to the page that sent them to
 * sign in (e.g. a weekly report link from an email), or to the dashboard.
 */
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const returnTo = peekReturnPath();
    clearReturnPath();
    router.replace(returnTo ?? "/dashboard");
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}
