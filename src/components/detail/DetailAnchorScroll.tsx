"use client";

import { useEffect } from "react";

export function DetailAnchorScroll() {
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
