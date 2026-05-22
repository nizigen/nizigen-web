"use client";

import { useMemo, useState } from "react";
import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineScope } from "@/modules/mine/api/mine-api";
import { useMinePreviewUpdater, useMineSectionStateReporter } from "@/components/mine/MinePageShell";

type RadarScores = Record<"anime" | "comic" | "novel" | "game" | "goods", number>;

type Props = {
  radarScores: RadarScores;
  scopeTags: string[];
};

function radarScoresEqual(left: RadarScores, right: RadarScores) {
  return (
    left.anime === right.anime &&
    left.comic === right.comic &&
    left.novel === right.novel &&
    left.game === right.game &&
    left.goods === right.goods
  );
}

function scopeEqual(left: { radarScores: RadarScores; scopeTags: string[] }, right: { radarScores: RadarScores; scopeTags: string[] }) {
  return (
    radarScoresEqual(left.radarScores, right.radarScores) &&
    left.scopeTags.length === right.scopeTags.length &&
    left.scopeTags.every((item, index) => item === right.scopeTags[index])
  );
}

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

const LABELS: Array<{ key: keyof RadarScores; label: string }> = [
  { key: "anime", label: "动画" },
  { key: "comic", label: "漫画" },
  { key: "novel", label: "小说" },
  { key: "game", label: "游戏" },
  { key: "goods", label: "周边" }
];

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function polarToCartesian(angle: number, radius: number, cx: number, cy: number) {
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
}

function pointsToPath(points: Array<{ x: number; y: number }>) {
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" ") + " Z";
}

export function MineScopeRadarSection({ radarScores, scopeTags }: Props) {
  const setPreview = useMinePreviewUpdater();
  const field = useAutoSaveField<{ radarScores: RadarScores; scopeTags: string[] }>({
    serverValue: {
      radarScores,
      scopeTags
    },
    onSave: async (value) => {
      try {
        await patchMineScope({
          scope: {
            radarScores: value.radarScores,
            scopeTags: value.scopeTags
          }
        });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    },
    isEqual: scopeEqual
  });
  useMineSectionStateReporter("scope", field.state);

  const radar = useMemo(() => {
    const cx = 240;
    const cy = 240;
    const radius = 160;
    const levels = 5;
    const scores = LABELS.map(({ key }) => clamp(field.value.radarScores[key]));

    const levelPaths = Array.from({ length: levels }, (_, index) => {
      const ratio = (index + 1) / levels;
      const points = scores.map((_, pointIndex) => {
        const angle = -Math.PI / 2 + ((Math.PI * 2) / scores.length) * pointIndex;
        return polarToCartesian(angle, radius * ratio, cx, cy);
      });
      return pointsToPath(points);
    });

    const axisLines = scores.map((_, index) => {
      const angle = -Math.PI / 2 + ((Math.PI * 2) / scores.length) * index;
      const end = polarToCartesian(angle, radius, cx, cy);
      const label = polarToCartesian(angle, radius + 34, cx, cy);
      return { end, label };
    });

    const polygonPoints = scores.map((score, index) => {
      const angle = -Math.PI / 2 + ((Math.PI * 2) / scores.length) * index;
      return polarToCartesian(angle, radius * (score / 100), cx, cy);
    });

    return {
      levelPaths,
      axisLines,
      polygonPath: pointsToPath(polygonPoints),
      polygonPoints
    };
  }, [field.value.radarScores]);

  return (
    <section className="rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-7 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.34)] backdrop-blur-[18px]">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#f7f8ff] drop-shadow-[0_8px_24px_rgba(0,0,0,0.28)]">内容关注浓度</h3>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(320px,1.05fr)_minmax(280px,0.95fr)]">
        <div className="flex min-h-[400px] items-center justify-center rounded-[22px] border border-white/10 bg-[radial-gradient(circle_at_50%_30%,rgba(113,112,255,0.09),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-[18px]">
          <svg viewBox="0 0 480 480" className="block aspect-square w-full max-w-[460px]" aria-label="内容关注雷达图">
            {radar.levelPaths.map((path, index) => (
              <path
                key={`level-${index}`}
                d={path}
                fill={index === radar.levelPaths.length - 1 ? "rgba(255,255,255,.01)" : "none"}
                stroke="rgba(255,255,255,.08)"
                strokeWidth={index === radar.levelPaths.length - 1 ? "1.4" : "1"}
              />
            ))}
            {radar.axisLines.map((line, index) => (
              <line key={`axis-${index}`} x1="240" y1="240" x2={line.end.x} y2={line.end.y} stroke="rgba(255,255,255,.09)" strokeWidth="1" />
            ))}
            {radar.axisLines.map((line, index) => (
              <text
                key={`label-${index}`}
                x={line.label.x}
                y={line.label.y}
                fill="#d0d6e0"
                fontSize="14"
                fontWeight="510"
                textAnchor={line.label.x < 232 ? "end" : line.label.x > 248 ? "start" : "middle"}
                dominantBaseline={line.label.y < 180 ? "auto" : line.label.y > 300 ? "hanging" : "middle"}
              >
                {LABELS[index].label}
              </text>
            ))}
            <path d={radar.polygonPath} fill="rgba(113,112,255,.20)" stroke="rgba(130,143,255,.92)" strokeWidth="3" />
            <path d={radar.polygonPath} fill="none" stroke="rgba(113,112,255,.35)" strokeWidth="10" strokeLinejoin="round" opacity=".65" />
            {radar.polygonPoints.map((point, index) => (
              <g key={`point-${index}`}>
                <circle cx={point.x} cy={point.y} r="9" fill="rgba(113,112,255,.18)" />
                <circle cx={point.x} cy={point.y} r="4.5" fill="#fff" stroke="rgba(113,112,255,.9)" strokeWidth="2" />
              </g>
            ))}
          </svg>
        </div>

        <div className="flex flex-col gap-[14px] rounded-[22px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.028),rgba(255,255,255,0.014))] p-[18px]">
          {LABELS.map(({ key, label }) => {
            const score = field.value.radarScores[key];
            return (
              <div key={key} className="rounded-[18px] border border-white/10 bg-white/[0.02] p-[14px]">
                <div className="mb-[10px] flex items-center justify-between gap-3 text-[15px] text-[#d0d6e0]">
                  <span>{label}</span>
                  <span className="text-[13px] text-[#8a8f98]">{score}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={score}
                  onChange={(event) => {
                    const next = clamp(Number(event.target.value));
                    const nextScores = {
                      ...field.value.radarScores,
                      [key]: next
                    };
                    field.setValue({
                      ...field.value,
                      radarScores: nextScores
                    });
                    setPreview?.((prev) => ({
                      ...prev,
                      scope: {
                        ...prev.scope,
                        radarScores: nextScores
                      }
                    }));
                  }}
                  onMouseUp={field.flush}
                  onTouchEnd={field.flush}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full border border-white/5 bg-white/[0.06]"
                  style={{
                    background: `linear-gradient(90deg, rgba(113,112,255,.78) 0%, rgba(130,143,255,.96) ${score}%, rgba(255,255,255,.06) ${score}%, rgba(255,255,255,.06) 100%)`
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
