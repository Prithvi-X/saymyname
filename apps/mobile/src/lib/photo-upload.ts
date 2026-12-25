import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { apiRequest } from './api-client';

export interface UploadedProfilePhoto {
  id: string;
  photoUrl: string;
  displayOrder: number;
  isPrimary: boolean;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Pure JS base64 -> Uint8Array decoder so raw JPEG bytes upload reliably
 * on Android/iOS Hermes (React Native fetch corrupts/drops Blob bodies).
 */
function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  const byteLength = Math.floor((clean.length * 3) / 4) - padding;
  const bytes = new Uint8Array(byteLength);

  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const e1 = BASE64_CHARS.indexOf(clean[i]);
    const e2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const e3 = BASE64_CHARS.indexOf(clean[i + 2]);
    const e4 = BASE64_CHARS.indexOf(clean[i + 3]);

    const c1 = (e1 << 2) | (e2 >> 4);
    const c2 = ((e2 & 15) << 4) | (e3 >> 2);
    const c3 = ((e3 & 3) << 6) | e4;

    if (p < byteLength) bytes[p++] = c1;
    if (p < byteLength && e3 !== -1) bytes[p++] = c2;
    if (p < byteLength && e4 !== -1) bytes[p++] = c3;
  }

  return bytes;
}

/**
 * Uploads raw binary bytes via XMLHttpRequest to avoid React Native fetch Blob bugs.
 */
function putBinaryToPresignedUrl(
  uploadUrl: string,
  bytes: Uint8Array,
  mimeType: string,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', mimeType);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Photo upload failed (${xhr.status}). Please try again.`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading photo.'));
    xhr.ontimeout = () => reject(new Error('Photo upload timed out.'));
    xhr.timeout = 30000;
    xhr.send(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  });
}

/**
 * Picks a portrait from the user's photo library with a native 4:5 crop editor,
 * normalizes to 1080x1350 JPEG, uploads raw binary bytes to private Cloudflare R2,
 * and registers the photo on the member's profile.
 */
export async function pickCropAndUploadPhoto(options: {
  displayOrder: number;
  isPrimary: boolean;
}): Promise<UploadedProfilePhoto | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Allow photo library access in Settings to upload a portrait.');
  }

  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 5],
    quality: 0.9,
  });

  if (picked.canceled || !picked.assets?.[0]?.uri) {
    return null;
  }

  const asset = picked.assets[0];
  const processed = await ImageManipulator.manipulateAsync(
    asset.uri,
    [{ resize: { width: 1080, height: 1350 } }],
    {
      compress: 0.84,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    },
  );

  if (!processed.base64) {
    throw new Error('Could not process selected photo. Please try another image.');
  }

  const bytes = base64ToUint8Array(processed.base64);
  if (bytes.byteLength < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Selected file could not be encoded as a valid JPEG image.');
  }

  const mimeType = 'image/jpeg';
  const fileSizeBytes = bytes.byteLength;
  const filename = `portrait-${Date.now()}.jpg`;

  const presign = await apiRequest<{
    uploadUrl: string;
    s3Key: string;
    objectKey?: string;
  }>('/profiles/me/photos/presign', {
    method: 'POST',
    body: {
      filename,
      mimeType,
      fileSizeBytes,
    },
  });

  const key = presign.s3Key || presign.objectKey;
  if (!presign.uploadUrl || !key) {
    throw new Error('Upload service did not return a valid upload link.');
  }

  await putBinaryToPresignedUrl(presign.uploadUrl, bytes, mimeType);

  const saved = await apiRequest<{
    id: string;
    photoUrl?: string;
    signedUrl?: string;
    displayOrder?: number;
    isPrimary?: boolean;
  }>('/profiles/me/photos', {
    method: 'POST',
    body: {
      s3Key: key,
      mimeType,
      displayOrder: options.displayOrder,
      isPrimary: options.isPrimary,
      widthPx: processed.width || 1080,
      heightPx: processed.height || 1350,
      fileSizeBytes,
    },
  });

  return {
    id: saved.id,
    photoUrl: saved.photoUrl || saved.signedUrl || processed.uri,
    displayOrder: saved.displayOrder ?? options.displayOrder,
    isPrimary: saved.isPrimary ?? options.isPrimary,
  };
}

export function setPrimaryProfilePhoto(photoId: string): Promise<unknown> {
  return apiRequest(`/profiles/me/photos/${encodeURIComponent(photoId)}/primary`, {
    method: 'PUT',
    body: {},
  });
}

export function reorderProfilePhotos(photoIds: string[]): Promise<unknown> {
  return apiRequest('/profiles/me/photos/reorder', {
    method: 'PUT',
    body: { photoIds },
  });
}

export function deleteProfilePhoto(photoId: string): Promise<unknown> {
  return apiRequest(`/profiles/me/photos/${encodeURIComponent(photoId)}`, {
    method: 'DELETE',
  });
}
