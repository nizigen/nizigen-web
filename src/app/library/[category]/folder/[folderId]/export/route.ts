import { notFound } from "next/navigation";
import { ModuleType } from "@/domain/entities/common";
import { exportLibraryFolderBackup } from "@/modules/library/api/library-api";

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

function safeFilename(input: string): string {
  return input.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "-").slice(0, 80) || "folder";
}

export async function GET(_request: Request, { params }: { params: Promise<{ category: string; folderId: string }> }) {
  const { category, folderId } = await params;
  if (!modules.includes(category as ModuleType)) {
    notFound();
  }
  const module = category as ModuleType;
  const payload = await exportLibraryFolderBackup(module, folderId).catch(() => null);
  if (!payload) {
    notFound();
  }

  const folderName = safeFilename(payload.folder.name);
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "content-disposition": `attachment; filename="nizigen-${module}-${folderName}.json"`,
      "content-type": "application/json; charset=utf-8"
    }
  });
}
