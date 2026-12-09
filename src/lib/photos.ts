import { createBrowserSupabase } from "@/lib/supabase/browser";

export const BUCKET = "photos";
const MAX_BYTES = 8 * 1024 * 1024;

/** Public URL for a stored photo path. Falls back to a bundled placeholder when empty. */
export function photoUrl(path: string | null | undefined, fallback = "/placeholders/gift.svg"): string {
  if (!path) return fallback;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}

/** Shrinks big phone photos in the browser before upload (keeps free-tier storage small). */
async function compress(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", quality));
}

/** Uploads to the `photos` bucket under `folder/` with a random name. Returns the stored path. */
export async function uploadPhoto(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image");
  if (file.size > MAX_BYTES * 2) throw new Error("Image is too large");
  const blob = await compress(file);
  if (blob.size > MAX_BYTES) throw new Error("Image is too large (max 8 MB)");
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await createBrowserSupabase().storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return path;
}
