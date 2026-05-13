"use server";

import { revalidatePath } from "next/cache";
import { purgeAlbumAsset, restoreAlbumAsset } from "@/modules/album/api/album-api";

export async function restoreAction(formData: FormData) {
  const id = formData.get("id");
  if (typeof id !== "string" || !id) {
    return;
  }
  await restoreAlbumAsset(id);
  revalidatePath("/album/trash");
  revalidatePath("/album");
}

export async function purgeAction(id: string) {
  await purgeAlbumAsset(id);
  revalidatePath("/album/trash");
  revalidatePath("/album");
}
