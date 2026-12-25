import { File, Paths } from 'expo-file-system';
import { apiRequest } from './api-client';
import { normalizeMessageRecord, type ChatMessage } from './dating-api';
import { getApiBaseUrl } from './env';
import { getAccessToken } from './secure-storage';

export const VOICE_NOTE_MAX_DURATION_SEC = 120;

function putBinaryBytes(url: string, bytes: Uint8Array, contentType: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Voice upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading voice note.'));
    xhr.send(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  });
}

/**
 * Uploads a recorded M4A/AAC voice note to private Cloudflare R2 via presigned PUT,
 * then verifies and persists the voice-note message on the backend.
 */
export async function uploadAndSendVoiceNote(params: {
  conversationId: string;
  localUri: string;
  durationSeconds: number;
  clientAssignedUuid?: string;
}): Promise<ChatMessage> {
  const { conversationId, localUri, clientAssignedUuid } = params;
  const clampedDuration = Math.max(
    1,
    Math.min(VOICE_NOTE_MAX_DURATION_SEC, Math.round(params.durationSeconds || 1)),
  );
  const mimeType = 'audio/mp4';

  const audioFile = new File(localUri);
  let bytes: Uint8Array | null = null;
  // Android MediaRecorder can take 100-250ms to flush/close the .m4a cache file after stop()
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const candidate = await audioFile.bytes();
      if (candidate && candidate.byteLength > 0) {
        bytes = candidate;
        break;
      }
    } catch {
      // File may still be flushing on Android
    }
    await new Promise((resolve) => setTimeout(resolve, 180));
  }
  if (!bytes || bytes.byteLength === 0) {
    throw new Error('Recorded audio was empty. Please try again.');
  }

  const presign = await apiRequest<{
    uploadUrl: string | null;
    mediaRefId: string;
    uploadToken: string;
    maxBytes?: number;
  }>(`/messaging/conversations/${encodeURIComponent(conversationId)}/voice-notes/presign`, {
    method: 'POST',
    body: {
      filename: 'voice_note.m4a',
      mimeType,
      durationSeconds: clampedDuration,
      fileSizeBytes: bytes.byteLength,
    },
  });

  if (presign.maxBytes && bytes.byteLength > presign.maxBytes) {
    throw new Error('Voice note is too large. Try recording a shorter clip.');
  }

  if (presign.uploadUrl) {
    await putBinaryBytes(presign.uploadUrl, bytes, mimeType);
  }

  const created = await apiRequest<Record<string, unknown>>(
    `/messaging/conversations/${encodeURIComponent(conversationId)}/voice-notes`,
    {
      method: 'POST',
      headers: clientAssignedUuid ? { 'Idempotency-Key': clientAssignedUuid } : undefined,
      body: {
        mediaRefId: presign.mediaRefId,
        uploadToken: presign.uploadToken,
        durationSeconds: clampedDuration,
        ...(clientAssignedUuid ? { clientAssignedUuid } : {}),
      },
    },
  );

  return normalizeMessageRecord(created, conversationId, true, '');
}

/**
 * Downloads an authorized voice-note stream into app cache (once) with Bearer auth
 * so native ExoPlayer / AVPlayer can play and replay it reliably without cookie issues.
 */
export async function getCachedVoiceNoteUri(mediaId: string): Promise<string> {
  const safeId = mediaId.replace(/[^a-zA-Z0-9_-]/g, '');
  const target = new File(Paths.cache, `smn_voice_${safeId}.m4a`);

  try {
    if (target.exists && target.size > 0) {
      return target.uri;
    }
  } catch {
    // Proceed to fresh download
  }

  const token = await getAccessToken();
  if (!token) {
    throw new Error('Please sign in again to listen to voice notes.');
  }

  const url = `${getApiBaseUrl()}/messaging/media/${encodeURIComponent(mediaId)}/stream`;
  const downloaded = await File.downloadFileAsync(url, target, {
    idempotent: true,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return downloaded.uri;
}
