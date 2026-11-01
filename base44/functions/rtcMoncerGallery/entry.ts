import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";

const GALLERY_FOLDER_ID = "13KhdLd5nkmVvNQOo2UhYeRlndWe8bI6S";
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

async function driveFetch(accessToken: string, url: string) {
  return fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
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
    if (!["list-images", "get-image"].includes(action)) return errorJson("Aksi tidak dikenal.");

    const { accessToken } = await base44.asServiceRole.connectors.getConnection("googledrive");
    if (!accessToken) return errorJson("Koneksi Google Drive belum aktif.", 503);

    if (action === "list-images") {
      const folderResponse = await driveFetch(
        accessToken,
        `https://www.googleapis.com/drive/v3/files/${GALLERY_FOLDER_ID}?fields=id,name,mimeType,trashed`
      );
      if (!folderResponse.ok) {
        const detail = await folderResponse.text();
        return errorJson(`Folder galeri tidak dapat diakses (${folderResponse.status}). Pastikan akun Google Drive yang terhubung memiliki akses ke folder tersebut. ${detail.slice(0, 180)}`, 502);
      }
      const folder = await folderResponse.json();
      if (folder.trashed || folder.mimeType !== "application/vnd.google-apps.folder") {
        return errorJson("Tautan yang diberikan bukan folder Google Drive aktif.", 400);
      }

      const q = encodeURIComponent(`'${GALLERY_FOLDER_ID}' in parents and trashed = false and mimeType contains 'image/'`);
      const fields = encodeURIComponent("nextPageToken,files(id,name,mimeType,createdTime,modifiedTime,webViewLink,thumbnailLink,size,description,parents)");
      const listResponse = await driveFetch(
        accessToken,
        `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=100&orderBy=createdTime%20desc&fields=${fields}`
      );
      if (!listResponse.ok) {
        const detail = await listResponse.text();
        return errorJson(`Daftar foto Google Drive gagal dibaca: ${detail.slice(0, 220)}`, 502);
      }
      const data = await listResponse.json();
      const photos = (data.files || []).filter((file: any) => ALLOWED_TYPES.has(file.mimeType));
      return Response.json({
        ok: true,
        folder: { id: folder.id, name: folder.name },
        photos,
        nextPageToken: data.nextPageToken || null,
        totalReturned: photos.length,
      });
    }

    const fileId = typeof payload.fileId === "string" ? payload.fileId.replace(/^gdrive:/, "") : "";
    if (!/^[a-zA-Z0-9_-]{10,}$/.test(fileId)) return errorJson("ID foto Google Drive tidak valid.");

    const metadataResponse = await driveFetch(
      accessToken,
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,parents,trashed,size`
    );
    if (!metadataResponse.ok) return errorJson("Foto tidak ditemukan atau tidak dapat diakses.", 404);
    const metadata = await metadataResponse.json();
    if (metadata.trashed || !Array.isArray(metadata.parents) || !metadata.parents.includes(GALLERY_FOLDER_ID)) {
      return errorJson("Akses foto ditolak: file bukan bagian langsung dari folder galeri RTC MONCER.", 403);
    }
    if (!ALLOWED_TYPES.has(metadata.mimeType)) return errorJson("Jenis file tidak didukung. Gunakan JPG, PNG, atau WebP.", 415);
    if (Number(metadata.size || 0) > MAX_FILE_BYTES) return errorJson("Ukuran foto maksimal 8 MB untuk pratinjau MONCER.", 413);

    const response = await driveFetch(
      accessToken,
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`
    );
    if (!response.ok) return errorJson("Foto tidak dapat diunduh dari Google Drive.", 502);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > MAX_FILE_BYTES) return errorJson("Ukuran foto maksimal 8 MB.", 413);
    return Response.json({ ok: true, mimeType: metadata.mimeType, base64: b64(bytes) });
  } catch (error) {
    console.error("RTC MONCER gallery Drive error", error);
    return errorJson(error instanceof Error ? error.message : "Terjadi kesalahan saat mengakses Google Drive.", 500);
  }
}
