import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCategoryPreviewCounts } from "@/modules/library/services/library-service";

export default function LibraryPage() {
  const preview = getCategoryPreviewCounts("test_user_a");

  return (
    <div>
      <PageHeader title="内容库" subtitle="按类型查看已经收进来的作品，继续翻、继续看、继续整理。" />
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(preview) as Array<keyof typeof preview>).map((module) => (
          <Link
            key={module}
            href={`/library/${module}`}
            className="surface-base focus-ring rounded-card p-4 transition hover:-translate-y-0.5"
          >
            <h2 className="text-base font-semibold capitalize tracking-tight">{module}</h2>
            <p className="mt-2 text-sm text-slate-600">已收进来 {preview[module]} 项</p>
            <p className="mt-1 text-xs text-slate-500">进去看看最近在追的、看完的，或者把高分作品翻出来重看。</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
