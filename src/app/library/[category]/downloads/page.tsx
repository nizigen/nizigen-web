import { ComicDownloadManager } from "@/components/comic/ComicDownloadManager";
import { ComicLocalBookshelf } from "@/components/comic/ComicLocalBookshelf";
import {
  fetchComicDownloads,
  fetchLocalComics,
  type ComicDownloadTaskApi,
  type ComicLocalComicApi
} from "@/modules/comic/api/comic-api";

export const dynamic = "force-dynamic";

export default async function ComicDownloadsPage() {
  const [tasks, locals] = await Promise.all([
    fetchComicDownloads().catch(() => [] as ComicDownloadTaskApi[]),
    fetchLocalComics().catch(() => [] as ComicLocalComicApi[])
  ]);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 p-4">
      <section className="space-y-3">
        <header className="space-y-1">
          <h1 className="text-lg font-semibold text-slate-100">下载管理</h1>
          <p className="text-sm text-slate-400">章节下载队列与进度</p>
        </header>
        <ComicDownloadManager tasks={tasks} />
      </section>

      <section className="space-y-3">
        <header className="space-y-1">
          <h2 className="text-base font-semibold text-slate-100">本地漫画</h2>
          <p className="text-sm text-slate-400">已下载完成的作品，离线也能看</p>
        </header>
        <ComicLocalBookshelf items={locals} />
      </section>
    </div>
  );
}
