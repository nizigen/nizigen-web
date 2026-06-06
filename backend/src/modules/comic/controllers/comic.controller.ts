import { Controller, Get, Header, HttpException, HttpStatus, Query, StreamableFile } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";
import { ComicChapterQueryDto, ComicImageQueryDto } from "@/modules/comic/dto/comic-image.dto";
import { ComicService } from "@/modules/comic/services/comic.service";

const DEFAULT_IMAGE_CONTENT_TYPE = "image/jpeg";

@Controller("comic")
export class ComicController {
  constructor(private readonly service: ComicService) {}

  @Get("chapter")
  async getChapter(@CurrentUserCtx() user: CurrentUser, @Query() query: ComicChapterQueryDto) {
    return {
      data: await this.service.getChapterManifest(user.userId, query)
    };
  }

  @Get("image")
  @Header("Cache-Control", "no-store")
  async getImage(@CurrentUserCtx() user: CurrentUser, @Query() query: ComicImageQueryDto): Promise<StreamableFile> {
    const page = await this.service.resolveSourcePage(user.userId, query);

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
}
