"use client";

import { useState } from "react";

import type { PublicCircleShareAppEditMaterial } from "@/modules/share/services/share-service";

type Props = {
  materials: PublicCircleShareAppEditMaterial[];
};

async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) {
    return false;
  }
  await navigator.clipboard.writeText(text);
  return true;
}

export function ShareAppEditMaterials({ materials }: Props) {
  const [message, setMessage] = useState("");

  return (
    <section className="surface-base rounded-card p-4" aria-label="跨 App 编辑素材">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">跨 App 编辑素材</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">浏览器可复制素材或打开系统分享面板；微信、QQ、抖音和小红书内的编辑由目标 App 完成。</p>
        </div>
        {message ? <p className="text-xs text-cyan-100">{message}</p> : null}
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {materials.map((material) => (
          <article key={material.key} className="rounded-[12px] border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-200">{material.label}</h3>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">{material.note}</p>
              </div>
              <button
                type="button"
                className="focus-ring shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-slate-200 transition hover:bg-white/[0.09]"
                onClick={async () => {
                  const copied = await copyText(material.text);
                  setMessage(copied ? `已复制${material.label}素材` : "当前浏览器不支持复制");
                }}
              >
                复制素材
              </button>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-400">{material.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
