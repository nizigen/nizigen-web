import { notFound } from "next/navigation";
import { DetailSharedFrame } from "@/components/detail/DetailSharedFrame";
import { ModuleType } from "@/domain/entities/common";
import { getDetailVm } from "@/modules/detail/shared/services/detail-service";

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

export default async function DetailPage({
  params
}: {
  params: Promise<{ module: string; id: string }>;
}) {
  const { module, id } = await params;
  if (!modules.includes(module as ModuleType)) {
    notFound();
  }

  const vm = getDetailVm("test_user_a", module as ModuleType, id);
  if (!vm) {
    return (
      <div className="surface-base space-y-4 rounded-card p-5">
        <h1 className="text-xl font-semibold">详情不存在或无权限访问</h1>
        <p className="text-sm text-slate-600">请返回内容库重新选择条目。</p>
      </div>
    );
  }

  return <DetailSharedFrame vm={vm} />;
}
