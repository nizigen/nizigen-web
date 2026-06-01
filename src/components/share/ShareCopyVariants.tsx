"use client";

import { useState } from "react";

import type { PublicCircleShareCopyVariant } from "@/modules/share/services/share-service";

type Props = {
  variants: PublicCircleShareCopyVariant[];
};

async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) {
    return false;
  }
  await navigator.clipboard.writeText(text);
  return true;
}

export function ShareCopyVariants({ variants }: Props) {
  const [message, setMessage] = useState("");

  return (
    <section className="surface-base rounded-card p-4" aria-label="分享文案变体">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">分享文案变体</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">基于公开白名单生成，不包含内部 ID 或私有字段。</p>
        </div>
        {message ? <p className="text-xs text-cyan-100">{message}</p> : null}
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {variants.map((variant) => (
          <article key={variant.key} className="rounded-[12px] border border-white/[0.06] bg-white/[0.025] p-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-200">{variant.label}</h3>
              <button
                type="button"
                className="focus-ring rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-slate-200 transition hover:bg-white/[0.09]"
                onClick={async () => {
                  const copied = await copyText(variant.text);
                  setMessage(copied ? `已复制${variant.label}` : "当前浏览器不支持复制");
                }}
              >
                复制文案
              </button>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-400">{variant.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
