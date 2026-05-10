import { ModuleType } from "@/domain/entities/common";
import { apiRequest } from "@/lib/api/client";

export type LibraryCardApi = {
  id: string;
  module: ModuleType;
  title: string;
  coverUrl?: string | null;
  status: string;
  progress?: string;
  score?: number | null;
};

export async function fetchLibraryCards(module: ModuleType): Promise<LibraryCardApi[]> {
  return apiRequest<LibraryCardApi[]>(`/api/v1/library/${module}`);
}

