import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCategoryPreviewCounts } from "@/modules/library/services/library-service";

export default function LibraryPage() {
  const preview = getCategoryPreviewCounts("test_user_a");

  return (
    <div>
      <PageHeader title="内容库" subtitle="聚合总览（每类可进入分类页）" />
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(preview) as Array<keyof typeof preview>).map((module) => (
          <Link
            key={module}
            href={`/library/${module}`}
            className="surface-base focus-ring rounded-card p-4 transition hover:-translate-y-0.5"
          >
            <h2 className="text-base font-semibold capitalize tracking-tight">{module}</h2>
            <p className="mt-2 text-sm text-slate-600">条目数: {preview[module]}</p>
            <p className="mt-1 text-xs text-slate-500">进入分类页查看筛选、排序和评分榜单</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
