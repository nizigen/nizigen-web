export type ErrorKind = "network" | "forbidden" | "not_found" | "unknown";

export function classifyError(input: unknown): ErrorKind {
  if (input instanceof Error) {
    if (input.message.includes("FORBIDDEN_OWNER_SCOPE")) {
      return "forbidden";
    }
    if (input.message.toLowerCase().includes("network")) {
      return "network";
    }
    if (input.message.toLowerCase().includes("not found")) {
      return "not_found";
    }
  }

  if (typeof input === "string" && input.toLowerCase().includes("network")) {
    return "network";
  }

  return "unknown";
}
