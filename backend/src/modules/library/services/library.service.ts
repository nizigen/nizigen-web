import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { LibraryRepository } from "@/modules/library/repositories/library.repository";

@Injectable()
export class LibraryService {
  constructor(private readonly repo: LibraryRepository) {}

  async getModuleCards(ownerUserId: string, module: ModuleType) {
    const [items, ratings, progress] = await Promise.all([
      this.repo.listByModule(ownerUserId, module),
      this.repo.listRatings(ownerUserId),
      this.repo.listProgress(ownerUserId)
    ]);

    const ratingMap = new Map(ratings.map((r: { itemId: string; score: unknown }) => [r.itemId, Number(r.score)]));
    const progressMap = new Map(progress.map((p: { itemId: string; current: number; total: number | null; unit: string }) => [p.itemId, `${p.current}${p.total ? `/${p.total}` : ""} ${p.unit}`]));

    return items.map((item: { id: string; module: string; title: string; status: string; coverUrl: string | null }) => ({
      id: item.id,
      module: item.module,
      title: item.title,
      status: item.status,
      score: ratingMap.get(item.id),
      progress: progressMap.get(item.id) ?? "未开始",
      coverUrl: item.coverUrl
    }));
  }
}
