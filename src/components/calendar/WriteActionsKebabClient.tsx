"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adjustCalendarEvent, resetCalendarEvent } from "@/modules/calendar/services/calendar-service";
import { WriteActionsKebab } from "./WriteActionsKebab";

type Props = {
  eventId: string;
  initialIsUserAdjusted: boolean;
};

export function WriteActionsKebabClient({ eventId, initialIsUserAdjusted }: Props) {
  const router = useRouter();
  const [optimisticAdjusted, setOptimisticAdjusted] = useState(initialIsUserAdjusted);
  const [, startTransition] = useTransition();

  async function doAdjust(id: string) {
    const prev = optimisticAdjusted;
    setOptimisticAdjusted(true);
    try {
      const occurAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await adjustCalendarEvent(id, occurAt);
      startTransition(() => router.refresh());
    } catch {
      setOptimisticAdjusted(prev);
    }
  }

  async function doReset(id: string) {
    const prev = optimisticAdjusted;
    setOptimisticAdjusted(false);
    try {
      await resetCalendarEvent(id);
      startTransition(() => router.refresh());
    } catch {
      setOptimisticAdjusted(prev);
    }
  }

  return (
    <WriteActionsKebab
      eventId={eventId}
      isUserAdjusted={optimisticAdjusted}
      onAdjustAction={doAdjust}
      onResetAction={doReset}
    />
  );
}
