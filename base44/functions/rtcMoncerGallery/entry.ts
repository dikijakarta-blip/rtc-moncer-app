import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

const FOLDER_NAME = "RTC MONCER — Galeri Foto Kegiatan";
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function errorJson(message: string, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}

function b64(bytes: Uint8Array) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunk, bytes.length)));
  }
  return btoa(binary);
}

async function driveFetch(accessToken: string, url: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...(init.headers || {}) },
  });
  return response;
}

async function getOrCreateFolder(accessToken: string) {
  const q = encodeURIComponent("name = 'RTC MONCER — Galeri Foto Kegiatan' and mimeType = 'application/vnd.google-apps.folder' and trashed = false");
  const search = await driveFetch(accessToken, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType)&pageSize=100`);
  if (!search.ok) throw new Error("Tidak dapat memeriksa folder galeri Google Drive.");
  const data = await search.json();
  const existing = (data.files || []).find((f: any) => f.name === FOLDER_NAME);
  if (existing?.id) return existing.id as string;

  const created = await driveFetch(accessToken, "https://www.googleapis.com/drive/v3/files?fields=id,name", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  if (!created.ok) throw new Error("Gagal membuat folder privat galeri di Google Drive.");
  const folder = await created.json();
  if (!folder.id) throw new Error("Google Drive tidak mengembalikan ID folder.");
  return folder.id as string;
}

export default async function (req: Request) {
  if (req.method !== "POST") return errorJson("Method not allowed", 405);

  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return errorJson("Silakan masuk ke RTC MONCER terlebih dahulu.", 401);

    let payload: any = {};
    try { payload = await req.json(); } catch { return errorJson("Permintaan tidak valid."); }
    const action = payload?.action;
    const isAdmin = user.role === "admin";

    if (action === "upload" && !isAdmin) return errorJson("Hanya admin yang dapat mengunggah foto.", 403);
    if (!["upload", "get-image", "list-images"].includes(action)) return errorJson("Aksi tidak dikenal.");

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googledrive");
    if (!accessToken) return errorJson("Koneksi Google Drive belum aktif.", 503);

    if (action === "upload") {
      const mimeType = typeof payload.mimeType === "string" ? payload.mimeType.toLowerCase() : "";
      const raw = typeof payload.base64 === "string" ? payload.base64.replace(/^data:[^,]+,/, "") : "";
      const name = typeof payload.name === "string" ? payload.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) : "foto-kegiatan.jpg";
      if (!ALLOWED_TYPES.has(mimeType)) return errorJson("Format foto harus JPG, PNG, atau WebP.");
      if (!raw || raw.length > Math.ceil(MAX_FILE_BYTES * 4 / 3) + 16) return errorJson("Foto kosong atau melebihi batas 8 MB.");

      let bytes: Uint8Array;
      try {
        const binary = atob(raw);
        if (binary.length > MAX_FILE_BYTES) return errorJson("Ukuran foto maksimal 8 MB.");
        bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      } catch { return errorJson("Data foto tidak valid."); }

      const folderId = await getOrCreateFolder(accessToken);
      const boundary = "rtcmoncer_gallery_" + crypto.randomUUID();
      const metadata = JSON.stringify({ name, mimeType, parents: [folderId] });
      const prefix = new TextEncoder().encode(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
      );
      const suffix = new TextEncoder().encode(`\r\n--${boundary}--`);
      const body = new Uint8Array(prefix.length + bytes.length + suffix.length);
      body.set(prefix, 0); body.set(bytes, prefix.length); body.set(suffix, prefix.length + bytes.length);

      const response = await driveFetch(accessToken, "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType", {
        method: "POST",
        headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
        body,
      });
      if (!response.ok) {
        const details = await response.text();
        return errorJson(`Unggah ke Google Drive gagal: ${details.slice(0, 250)}`, 502);
      }
      const file = await response.json();
      if (!file.id) return errorJson("Google Drive tidak mengembalikan ID foto.", 502);
      return Response.json({ ok: true, fileId: file.id, file_uri: `gdrive:${file.id}`, folderName: FOLDER_NAME });
    }

    const fileId = typeof payload.fileId === "string" ? payload.fileId.replace(/^gdrive:/, "") : "";
    if (action === "list-images") {
      const listQuery = encodeURIComponent("'" + folderId + "' in parents and trashed = false and mimeType contains 'image/'");
      const listResponse = await driveFetch(accessToken, "https://www.googleapis.com/drive/v3/files?q=" + listQuery + "&pageSize=100&orderBy=createdTime%20desc&fields=files(id,name,mimeType,createdTime,parents,trashed)");
      if (!listResponse.ok) return errorJson("Tidak dapat membaca daftar foto Google Drive.", 502);
      const listData = await listResponse.json();
      const files = (listData.files || []).slice(0, 3);
      const photos = await Promise.all(files.map(async (file: any) => {
        const imageResponse = await driveFetch(accessToken, "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file.id) + "?alt=media");
        if (!imageResponse.ok) return null;
        const mimeType = imageResponse.headers.get("content-type")?.split(";")[0] || file.mimeType || "image/jpeg";
        if (!ALLOWED_TYPES.has(mimeType)) return null;
        const bytes = new Uint8Array(await imageResponse.arrayBuffer());
        if (bytes.length > MAX_FILE_BYTES) return null;
        return { id: file.id, name: file.name, mimeType, base64: b64(bytes), createdTime: file.createdTime };
      }));
      return Response.json({ ok: true, photos: photos.filter(Boolean) });
    }
    if (!/^[a-zA-Z0-9_-]{10,}$/.test(fileId)) return errorJson("ID foto Google Drive tidak valid.");

    // Allow image reads only for files stored in this app's dedicated gallery folder.
    const folderId = await getOrCreateFolder(accessToken);
    const metadataResponse = await driveFetch(
      accessToken,
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,mimeType,parents,trashed`
    );
    if (!metadataResponse.ok) return errorJson("Foto tidak ditemukan di Google Drive.", 404);
    const metadata = await metadataResponse.json();
    if (metadata.trashed || !Array.isArray(metadata.parents) || !metadata.parents.includes(folderId)) {
      return errorJson("Akses foto ditolak: file bukan bagian dari galeri RTC MONCER.", 403);
    }

    const response = await driveFetch(accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
    if (!response.ok) return errorJson("Foto privat tidak dapat diambil dari Google Drive.", response.status === 404 ? 404 : 502);
    const mimeType = response.headers.get("content-type")?.split(";")[0] || "image/jpeg";
    if (!ALLOWED_TYPES.has(mimeType)) return errorJson("Jenis file tidak didukung.", 415);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > MAX_FILE_BYTES) return errorJson("Foto melebihi batas ukuran tampilan.", 413);
    return Response.json({ ok: true, mimeType, base64: b64(bytes) });
  } catch (error) {
    console.error("RTC MONCER gallery Drive error", error);
    return errorJson(error instanceof Error ? error.message : "Terjadi kesalahan saat mengakses Google Drive.", 500);
  }
}
