import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query
} from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { CreateDownloadDto, ReorderDownloadDto } from "@/modules/comic/dto/comic-download.dto";
import { ComicDownloadRepository } from "@/modules/comic/repositories/comic-download.repository";
import {
  ComicDownloadService,
  DownloadTaskNotFoundError,
  DownloadTaskRow,
  DownloadTransitionError
} from "@/modules/comic/services/comic-download.service";

@Controller("comic")
export class ComicDownloadController {
  constructor(
    private readonly service: ComicDownloadService,
    private readonly repo: ComicDownloadRepository
  ) {}

  @Post("downloads")
  async enqueue(@CurrentUserCtx() user: CurrentUser, @Body() dto: CreateDownloadDto) {
    const chapterMeta = await this.repo.getItemChapters(user.userId, dto.itemId);
    let chapters: Array<{ chapterId: string; title: string | null }>;
    if (dto.whole) {
      chapters = chapterMeta;
    } else {
      const titles = new Map(chapterMeta.map((c) => [c.chapterId, c.title]));
      chapters = (dto.chapterIds ?? []).map((id) => ({ chapterId: id, title: titles.get(id) ?? null }));
    }
    if (chapters.length === 0) {
      throw new BadRequestException("NO_CHAPTERS_TO_DOWNLOAD");
    }
    return { data: await this.service.enqueue(user.userId, dto.itemId, chapters) };
  }

  @Get("downloads")
  async list(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.repo.listByOwner(user.userId) };
  }

  @Post("downloads/:id/pause")
  pause(@CurrentUserCtx() user: CurrentUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.runTransition(() => this.service.pause(user.userId, id));
  }

  @Post("downloads/:id/resume")
  resume(@CurrentUserCtx() user: CurrentUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.runTransition(() => this.service.resume(user.userId, id));
  }

  @Post("downloads/:id/cancel")
  cancel(@CurrentUserCtx() user: CurrentUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.runTransition(() => this.service.cancel(user.userId, id));
  }

  @Post("downloads/:id/retry")
  retry(@CurrentUserCtx() user: CurrentUser, @Param("id", new ParseUUIDPipe()) id: string) {
    return this.runTransition(() => this.service.retry(user.userId, id));
  }

  @Post("downloads/:id/reorder")
  reorder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ReorderDownloadDto
  ) {
    return this.runTransition(() => this.service.reorder(user.userId, id, dto));
  }

  @Get("local")
  async localComics(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.listLocalComics(user.userId) };
  }

  @Get("local/:itemId")
  async localChapters(@CurrentUserCtx() user: CurrentUser, @Param("itemId", new ParseUUIDPipe()) itemId: string) {
    return { data: await this.service.listDownloadedChapters(user.userId, itemId) };
  }

  @Delete("local/:itemId")
  async deleteLocal(
    @CurrentUserCtx() user: CurrentUser,
    @Param("itemId", new ParseUUIDPipe()) itemId: string,
    @Query("cascade") cascade?: string
  ) {
    await this.service.deleteLocalComic(user.userId, itemId, { cascade: cascade === "true" });
    return { data: { ok: true } };
  }

  private async runTransition(fn: () => Promise<DownloadTaskRow>) {
    try {
      return { data: await fn() };
    } catch (err) {
      if (err instanceof DownloadTaskNotFoundError) {
        throw new NotFoundException("DOWNLOAD_TASK_NOT_FOUND");
      }
      if (err instanceof DownloadTransitionError) {
        throw new ConflictException("DOWNLOAD_TRANSITION_INVALID");
      }
      throw err;
    }
  }
}
