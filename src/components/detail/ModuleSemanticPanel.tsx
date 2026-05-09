import { ModuleType } from "@/domain/entities/common";

export function ModuleSemanticPanel({ module }: { module: ModuleType }) {
  if (module === "anime") {
    return (
      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold">Anime 语义</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>进度单位: episode，支持 -1/+1 与手动输入</li>
          <li>Moments anchor: 可选 episode，不支持 timestamp</li>
          <li>排序可切换: 最新 / 集数顺序</li>
        </ul>
      </section>
    );
  }

  if (module === "comic") {
    return (
      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold">Comic 语义</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>阅读进度: volume + chapter 双控制</li>
          <li>默认: volume=0, chapter=1</li>
          <li>anchor: volume(可选)+chapter</li>
        </ul>
      </section>
    );
  }

  if (module === "novel") {
    return (
      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold">Novel 语义</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>进度单位: volume + chapter</li>
          <li>默认: volume=1, chapter=1</li>
          <li>扩展 metadata 使用结构化 JSON 存储</li>
        </ul>
      </section>
    );
  }

  if (module === "game") {
    return (
      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold">Game 语义</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>主进度为 chapter/quest 文本</li>
          <li>支持 playtime 分钟记录</li>
          <li>平台支持预设多选 + 自定义输入</li>
        </ul>
      </section>
    );
  }

  return (
    <section className="rounded-card border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold">Goods 语义</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
        <li>必填字段: character, price</li>
        <li>价格: numeric + currency（默认 CNY）</li>
        <li>状态枚举: 想入 / 已入手 / 已出手 / 暂缓</li>
      </ul>
    </section>
  );
}
