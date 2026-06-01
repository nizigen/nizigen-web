"use client";

import { useEffect } from "react";
import type { ModuleType } from "@/domain/entities/common";
import { recordDetailOfflineSnapshot, type DetailOfflineSnapshotInput } from "@/modules/detail/local/detail-offline-snapshots";
import { recordRecentDetailVisit } from "@/modules/detail/local/recent-detail-visits";

export function DetailAnchorScroll({
  id,
  module,
  title,
  snapshot
}: {
  id: string;
  module: Exclude<ModuleType, "circle">;
  title: string;
  snapshot: DetailOfflineSnapshotInput;
}) {
  useEffect(() => {
    recordRecentDetailVisit({ id, module, title });
    recordDetailOfflineSnapshot(snapshot);
  }, [id, module, snapshot, title]);

  useEffect(() => {
    if (window.location.hash !== "#record-progress") {
      return;
    }
    window.requestAnimationFrame(() => {
      document.getElementById("record-progress")?.scrollIntoView({ block: "start" });
    });
  }, []);

  return null;
}
