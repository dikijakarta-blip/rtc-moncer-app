import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

/**
 * Server-side gateway for RTC MONCER gallery storage.
 * Requires Base44 app secrets:
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Do not expose these values to the browser. This function is intentionally
 * not wired to the active gallery until secrets and storage behavior are tested.
 */

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function jsonError(message: string, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}

function safeObjectPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim().replace(/^\/+/, "");
  if (!path || path.length > 240 || path.split("/").some((part) => !part || part === "." || part === "..")) return null;
  if (!/^[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(path)) return null;
  return path;
}

export default async function (req: Request) {
  if (req.method !== "POST") {
    return jsonError("Method not allowed", 405);
  }

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) return jsonError("Unauthorized", 401);
    if (user.role !== "admin") return jsonError("Forbidden: admin only", 403);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")?.replace(/\/+$/, "");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      return jsonError("Konfigurasi penyimpanan belum lengkap di secret backend Base44.", 503);
    }

    const body = await req.json();
    const action = body?.action;
    const bucket = "rtc-moncer-gallery";

    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    };

    if (action === "upload") {
      const path = safeObjectPath(body?.path);
      const mimeType = typeof body?.contentType === "string" ? body.contentType.toLowerCase() : "";
      const encoded = typeof body?.fileBase64 === "string" ? body.fileBase64.replace(/^data:[^,]+,/, "") : "";

      if (!path) return jsonError("Nama/path file tidak valid.");
      if (!ALLOWED_TYPES.has(mimeType)) return jsonError("Format file harus JPG, PNG, atau WebP.");
      if (!encoded || encoded.length > Math.ceil(MAX_FILE_BYTES * 4 / 3) + 16) {
        return jsonError("File kosong atau melebihi batas 8 MB.");
      }

      let bytes: Uint8Array;
      try {
        const binary = atob(encoded);
        if (binary.length > MAX_FILE_BYTES) return jsonError("Ukuran file maksimal 8 MB.");
        bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      } catch {
        return jsonError("Data file tidak valid.");
      }

      const uploadResponse = await fetch(
        `${supabaseUrl}/storage/v1/object/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`,
        {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": mimeType,
            "x-upsert": "false",
          },
          body: bytes,
        },
      );

      if (!uploadResponse.ok) {
        const details = await uploadResponse.text();
        return jsonError(`Unggah Supabase gagal (${uploadResponse.status}): ${details.slice(0, 300)}`, 502);
      }

      const signedResponse = await fetch(
        `${supabaseUrl}/storage/v1/object/sign/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`,
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ expiresIn: 3600 }),
        },
      );

      if (!signedResponse.ok) {
        return jsonError("Foto berhasil diunggah, tetapi tautan akses sementara gagal dibuat.", 502);
      }
      const signedData = await signedResponse.json();
      const signedPath = signedData?.signedURL || signedData?.signedUrl;
      const signedUrl = typeof signedPath === "string"
        ? (signedPath.startsWith("http") ? signedPath : `${supabaseUrl}/storage/v1${signedPath.startsWith("/") ? "" : "/"}${signedPath}`)
        : null;

      return Response.json({ ok: true, path, signedUrl, expiresIn: 3600 });
    }

    if (action === "signed-url") {
      const path = safeObjectPath(body?.path);
      if (!path) return jsonError("Path file tidak valid.");

      const signedResponse = await fetch(
        `${supabaseUrl}/storage/v1/object/sign/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`,
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ expiresIn: 3600 }),
        },
      );
      if (!signedResponse.ok) return jsonError("Gagal membuat tautan foto.", 502);
      const data = await signedResponse.json();
      const signedPath = data?.signedURL || data?.signedUrl;
      const signedUrl = typeof signedPath === "string"
        ? (signedPath.startsWith("http") ? signedPath : `${supabaseUrl}/storage/v1${signedPath.startsWith("/") ? "" : "/"}${signedPath}`)
        : null;
      if (!signedUrl) return jsonError("Respons tautan foto tidak valid.", 502);
      return Response.json({ ok: true, signedUrl, expiresIn: 3600 });
    }

    if (action === "delete") {
      const path = safeObjectPath(body?.path);
      if (!path) return jsonError("Path file tidak valid.");
      const response = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}`, {
        method: "DELETE",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [path] }),
      });
      if (!response.ok) {
        const details = await response.text();
        return jsonError(`Penghapusan gagal (${response.status}): ${details.slice(0, 300)}`, 502);
      }
      return Response.json({ ok: true });
    }

    return jsonError("Action tidak dikenal.");
  } catch (error) {
    // Avoid returning stack traces or secret-bearing request details.
    return jsonError(error instanceof Error ? error.message : "Terjadi kesalahan server.", 500);
  }
}
