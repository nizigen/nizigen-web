import { ApiClientError } from "@/lib/api/client";

function readErrorText(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return typeof error === "string" ? error : "UNKNOWN_ERROR";
}

export function formatSourceFavoriteErrorMessage(error: unknown): string {
  const message = readErrorText(error);
  if (message.includes("LOGIN_REQUIRED") || message.includes("HTTP_401") || message.includes("HTTP_403")) {
    return "需要重新登录这个来源账号。";
  }
  if (message.includes("FAVORITES_NOT_IMPLEMENTED") || message.includes("SOURCE_FAVORITES_NOT_SUPPORTED")) {
    return "这个来源还没有接入账号收藏读取。";
  }
  if (message.includes("SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED")) {
    return "这个来源还不能远端修改收藏。";
  }
  if (message.includes("SOURCE_FAVORITE_FOLDER_MUTATION_NOT_SUPPORTED")) {
    return "这个来源还不能远端管理收藏夹。";
  }
  if (message.includes("SOURCE_FAVORITE_ITEM_REQUIRED")) {
    return "来源条目信息不完整。";
  }
  if (message.includes("SOURCE_FAVORITE_FOLDER_NAME_REQUIRED")) {
    return "远端目录名不能为空。";
  }
  if (message.includes("SOURCE_FAVORITE_FOLDER_REQUIRED")) {
    return "远端目录信息不完整。";
  }
  if (message.includes("TIMEOUT") || message.includes("NETWORK_FAILED") || message.includes("ETIMEDOUT") || message.includes("ECONNRESET")) {
    return "来源网络暂时不稳定，稍后再试。";
  }
  if (message.includes("SEARCH_FAILED") || message.includes("FAVORITES_FETCH_FAILED") || message.includes("SOURCE_REQUEST_FAILED") || message.includes("HTTP_5")) {
    return "来源暂时返回异常，稍后再试。";
  }
  return "来源收藏暂时不可用，稍后再试。";
}
