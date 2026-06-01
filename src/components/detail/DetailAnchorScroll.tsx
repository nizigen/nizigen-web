"use client";

import { useEffect } from "react";
import type { ModuleType } from "@/domain/entities/common";
import { recordRecentDetailVisit } from "@/modules/detail/local/recent-detail-visits";

export function DetailAnchorScroll({ id, module, title }: { id: string; module: Exclude<ModuleType, "circle">; title: string }) {
  useEffect(() => {
    recordRecentDetailVisit({ id, module, title });
  }, [id, module, title]);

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
