"use client";

import { STORAGE_BUCKET } from "@/lib/env";
import { buildStoragePath, validateMediaFile } from "@/lib/media-utils";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { MediaType } from "@/types/cms";

export interface ExtractedMediaMetadata {
  mediaType: MediaType;
  mimeType: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  thumbnailBlob: Blob | null;
}

export async function extractMediaMetadata(file: File): Promise<ExtractedMediaMetadata> {
  const validation = validateMediaFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { mediaType, mimeType } = validation;

  if (mediaType === "image") {
    const dims = await readImageDimensions(file).catch(() => ({ width: null, height: null }));
    return {
      mediaType,
      mimeType,
      width: dims.width,
      height: dims.height,
      durationSeconds: null,
      thumbnailBlob: null,
    };
  }

  if (mediaType === "video") {
    const videoMeta = await readVideoMetadataAndPoster(file).catch(() => ({
      width: null,
      height: null,
      durationSeconds: null,
      thumbnailBlob: null,
    }));
    return {
      mediaType,
      mimeType,
      ...videoMeta,
    };
  }

  return {
    mediaType,
    mimeType,
    width: null,
    height: null,
    durationSeconds: null,
    thumbnailBlob: null,
  };
}

function readImageDimensions(
  file: File
): Promise<{ width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || null;
      const height = img.naturalHeight || null;
      URL.revokeObjectURL(url);
      resolve({ width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: null, height: null });
    };
    img.src = url;
  });
}

function readVideoMetadataAndPoster(file: File): Promise<{
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  thumbnailBlob: Blob | null;
}> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (result: {
      width: number | null;
      height: number | null;
      durationSeconds: number | null;
      thumbnailBlob: Blob | null;
    }) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve(result);
    };

    const timeout = window.setTimeout(() => {
      finish({
        width: video.videoWidth || null,
        height: video.videoHeight || null,
        durationSeconds: Number.isFinite(video.duration) ? video.duration : null,
        thumbnailBlob: null,
      });
    }, 5000);

    video.onloadeddata = () => {
      const targetTime = Number.isFinite(video.duration) && video.duration > 0.5 ? 0.4 : 0;
      try {
        video.currentTime = targetTime;
      } catch {
        window.clearTimeout(timeout);
        finish({
          width: video.videoWidth || null,
          height: video.videoHeight || null,
          durationSeconds: Number.isFinite(video.duration) ? video.duration : null,
          thumbnailBlob: null,
        });
      }
    };

    video.onseeked = () => {
      window.clearTimeout(timeout);
      const width = video.videoWidth || null;
      const height = video.videoHeight || null;
      const durationSeconds = Number.isFinite(video.duration) ? video.duration : null;

      if (!width || !height) {
        finish({ width, height, durationSeconds, thumbnailBlob: null });
        return;
      }

      try {
        const canvas = document.createElement("canvas");
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          finish({ width, height, durationSeconds, thumbnailBlob: null });
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            finish({ width, height, durationSeconds, thumbnailBlob: blob });
          },
          "image/jpeg",
          0.82
        );
      } catch {
        finish({ width, height, durationSeconds, thumbnailBlob: null });
      }
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      finish({ width: null, height: null, durationSeconds: null, thumbnailBlob: null });
    };

    video.src = url;
  });
}

function encodeStoragePath(path: string): string {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export async function uploadFileWithProgress(params: {
  file: Blob;
  storagePath: string;
  contentType: string;
  onProgress?: (percent: number) => void;
}): Promise<{ storagePath: string; publicUrl: string }> {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Admin session expired. Please sign in again.");
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    throw new Error("Supabase URL or Anon Key is missing.");
  }

  const endpoint = `${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${encodeStoragePath(
    params.storagePath
  )}`;

  const formData = new FormData();
  formData.append("cacheControl", "3600");
  const typedBlob =
    params.file.type === params.contentType
      ? params.file
      : new Blob([params.file], { type: params.contentType || "application/octet-stream" });
  formData.append("", typedBlob);

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint, true);
    xhr.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
    xhr.setRequestHeader("apikey", anonKey);
    xhr.setRequestHeader("x-upsert", "true");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && params.onProgress) {
        const pct = Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100)));
        params.onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        params.onProgress?.(100);
        resolve();
      } else {
        let message = `Upload failed (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText);
          if (parsed?.message || parsed?.error) {
            message = parsed.message || parsed.error;
          }
        } catch {
          // ignore non-JSON body
        }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading to Supabase Storage."));
    };

    xhr.send(formData);
  });

  const { data: publicData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(params.storagePath);

  return {
    storagePath: params.storagePath,
    publicUrl: publicData.publicUrl,
  };
}

export async function uploadMediaAssetToStorage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{
  mediaType: MediaType;
  mimeType: string;
  storagePath: string;
  publicUrl: string;
  thumbnailPath: string | null;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
}> {
  const meta = await extractMediaMetadata(file);
  const uid = crypto.randomUUID().slice(0, 8);
  const storagePath = buildStoragePath(file.name, uid, "uploads");

  const uploaded = await uploadFileWithProgress({
    file,
    storagePath,
    contentType: meta.mimeType,
    onProgress,
  });

  let thumbnailPath: string | null = null;
  let thumbnailUrl: string | null = null;

  if (meta.thumbnailBlob) {
    const thumbPath = buildStoragePath(`${file.name}-poster.jpg`, uid, "thumbnails");
    const thumbUpload = await uploadFileWithProgress({
      file: meta.thumbnailBlob,
      storagePath: thumbPath,
      contentType: "image/jpeg",
    }).catch(() => null);

    if (thumbUpload) {
      thumbnailPath = thumbUpload.storagePath;
      thumbnailUrl = thumbUpload.publicUrl;
    }
  }

  return {
    mediaType: meta.mediaType,
    mimeType: meta.mimeType,
    storagePath: uploaded.storagePath,
    publicUrl: uploaded.publicUrl,
    thumbnailPath,
    thumbnailUrl,
    width: meta.width,
    height: meta.height,
    durationSeconds: meta.durationSeconds,
  };
}
