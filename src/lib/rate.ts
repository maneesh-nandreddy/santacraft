import "server-only";
import { headers } from "next/headers";
import { createHash } from "node:crypto";

/** Hash of the caller IP so we never store raw IPs. */
export async function clientKey(prefix: string) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  return `${prefix}:${createHash("sha256").update(ip).digest("hex").slice(0, 24)}`;
}
