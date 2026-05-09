import { Injectable, NotFoundException } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { DetailRepository } from "@/modules/detail/repositories/detail.repository";

@Injectable()
export class DetailService {
  constructor(private readonly repo: DetailRepository) {}

  async getDetail(ownerUserId: string, module: ModuleType, id: string) {
    const [item, progress, rating, moments] = await Promise.all([
      this.repo.getItem(ownerUserId, module, id),
      this.repo.getProgress(ownerUserId, id),
      this.repo.getRating(ownerUserId, id),
      this.repo.getMoments(ownerUserId, id)
    ]);

    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    return {
      id: item.id,
      module: item.module,
      title: item.title,
      subtitle: item.subtitle,
      status: item.status,
      progressSummary: progress ? `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}` : "未开始",
      score: rating ? Number(rating.score) : null,
      favorite: item.favorite,
      tags: [],
      source: item.source,
      moments: moments.map((moment: { id: string; contentText: string | null; anchorJson: unknown }) => ({
        id: moment.id,
        text: moment.contentText,
        anchor: moment.anchorJson
      }))
    };
  }
}
