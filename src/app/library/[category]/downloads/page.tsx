import { ComicDownloadManager } from "@/components/comic/ComicDownloadManager";
import { fetchComicDownloads, type ComicDownloadTaskApi } from "@/modules/comic/api/comic-api";

export const dynamic = "force-dynamic";

export default async function ComicDownloadsPage() {
  let tasks: ComicDownloadTaskApi[] = [];
  try {
    tasks = await fetchComicDownloads();
  } catch {
    tasks = [];
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="space-y-1">
        <h1 className="text-lg font-semibold text-slate-100">下载管理</h1>
        <p className="text-sm text-slate-400">章节下载队列与进度</p>
      </header>
      <ComicDownloadManager tasks={tasks} />
    </div>
  );
}
