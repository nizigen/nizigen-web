import { Body, Controller, Delete, Get, HttpException, HttpStatus, Param, ParseUUIDPipe, Post, Query, Res, StreamableFile } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";
import { ComicImageFavoriteQueryDto, CreateComicImageFavoriteDto } from "@/modules/comic/dto/comic-image-favorite.dto";
import { ComicChapterQueryDto, ComicImageQueryDto } from "@/modules/comic/dto/comic-image.dto";
import { ComicImageFavoriteService } from "@/modules/comic/services/comic-image-favorite.service";
import { ComicService } from "@/modules/comic/services/comic.service";

const DEFAULT_IMAGE_CONTENT_TYPE = "image/jpeg";

/** Minimal response surface we need — avoids a hard dependency on @types/express. */
type HttpResponseLike = { setHeader(name: string, value: string): void };

@Controller("comic")
export class ComicController {
  constructor(
    private readonly service: ComicService,
    private readonly imageFavorites: ComicImageFavoriteService
  ) {}

  @Get("chapter")
  async getChapter(@CurrentUserCtx() user: CurrentUser, @Query() query: ComicChapterQueryDto) {
    return {
      data: await this.service.getChapterManifest(user.userId, query)
    };
  }

  @Get("image")
  async getImage(
    @CurrentUserCtx() user: CurrentUser,
    @Query() query: ComicImageQueryDto,
    @Res({ passthrough: true }) res: HttpResponseLike
  ): Promise<StreamableFile> {
    // Local branch: a downloaded page is served from disk (content-addressed → immutable).
    if (query.itemId) {
      const local = await this.service.resolveLocalPage(user.userId, {
        itemId: query.itemId,
        chapterId: query.chapterId,
        page: query.page
      });
      if (local) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        return new StreamableFile(local.bytes, { type: local.mimeType });
      }
      // Not downloaded: fall through to online only when source params are present.
      if (!query.source || !query.sourceItemId) {
        throw new HttpException("COMIC_PAGE_NOT_DOWNLOADED", HttpStatus.NOT_FOUND);
      }
    }

    // Online branch: proxy the source page (never cached).
    if (!query.source || !query.sourceItemId) {
      throw new HttpException("COMIC_IMAGE_SOURCE_REQUIRED", HttpStatus.BAD_REQUEST);
    }
    res.setHeader("Cache-Control", "no-store");
    const page = await this.service.resolveSourcePage(user.userId, {
      source: query.source,
      sourceItemId: query.sourceItemId,
      chapterId: query.chapterId,
      page: query.page
    });

    let upstream: Response;
    try {
      upstream = await fetchWithProxyFallback(page.url, { headers: page.headers });
    } catch {
      throw new HttpException("COMIC_IMAGE_UPSTREAM_FAILED", HttpStatus.BAD_GATEWAY);
    }

    if (!upstream.ok) {
      throw new HttpException("COMIC_IMAGE_UPSTREAM_FAILED", HttpStatus.BAD_GATEWAY);
    }

    const contentType = upstream.headers.get("content-type") ?? DEFAULT_IMAGE_CONTENT_TYPE;
    const bytes = Buffer.from(await upstream.arrayBuffer());
    return new StreamableFile(bytes, { type: contentType });
  }

  @Get("image-favorites")
  async listImageFavorites(@CurrentUserCtx() user: CurrentUser, @Query() query: ComicImageFavoriteQueryDto) {
    return {
      data: await this.imageFavorites.list(user.userId, query)
    };
  }

  @Post("image-favorites")
  async addImageFavorite(@CurrentUserCtx() user: CurrentUser, @Body() dto: CreateComicImageFavoriteDto) {
    return {
      data: await this.imageFavorites.add(user.userId, dto)
    };
  }

  @Delete("image-favorites/:id")
  async deleteImageFavorite(@CurrentUserCtx() user: CurrentUser, @Param("id", new ParseUUIDPipe()) id: string) {
    await this.imageFavorites.remove(user.userId, id);
    return { data: { ok: true } };
  }
}
