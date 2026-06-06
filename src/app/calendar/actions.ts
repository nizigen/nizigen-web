"use server";

import { revalidatePath } from "next/cache";
import { runComicUpdateRefreshAction } from "@/modules/calendar/services/calendar-service";

export async function refreshComicUpdatesAction() {
  await runComicUpdateRefreshAction();
  revalidatePath("/calendar");
}
