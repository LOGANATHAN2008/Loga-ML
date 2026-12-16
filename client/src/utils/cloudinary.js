import { confirmSignedUpload, requestUploadSignature, uploadDirectFile } from '../services/api';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const FILE_MAX_BYTES = 50 * 1024 * 1024;

export function cldImg(publicId, { w = 800, h, crop = 'fill' } = {}) {
  if (!publicId || !CLOUD_NAME) return '';
  const dims = h ? `c_${crop},w_${w},h_${h}` : `c_${crop},w_${w}`;
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/f_auto,q_auto,dpr_auto,${dims}/${publicId}`;
}

export function cldSrcSet(publicId, widths = [400, 800, 1200], opts = {}) {
  if (!publicId || !CLOUD_NAME) return '';
  return widths.map((w) => `${cldImg(publicId, { ...opts, w })} ${w}w`).join(', ');
}

function validateClientFile(file, purpose) {
  const isImagePurpose = ['avatar', 'portfolio', 'package'].includes(purpose);
  const maxBytes = isImagePurpose ? IMAGE_MAX_BYTES : FILE_MAX_BYTES;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const allowedImage = new Set(['jpg', 'jpeg', 'png', 'webp']);
  const allowedFile = new Set([
    'pdf',
    'zip',
    'doc',
    'docx',
    'xls',
    'xlsx',
    'ppt',
    'pptx',
    'txt',
    'md',
    'csv',
    'fig',
    'psd',
    'mp4',
    'svg',
    'jpg',
    'jpeg',
    'png',
    'webp',
  ]);

  if (isImagePurpose && !allowedImage.has(ext)) {
    throw new Error('Only JPG, PNG, or WEBP images are allowed.');
  }
  if (!isImagePurpose && !allowedFile.has(ext)) {
    throw new Error(
      'Allowed formats: PDF, DOC, DOCX, XLS, XLSX, PPT, TXT, CSV, ZIP, FIG, PSD, MP4, SVG, JPG, PNG, WEBP.'
    );
  }
  if (file.size > maxBytes) {
    throw new Error(`File must be smaller than ${Math.round(maxBytes / (1024 * 1024))} MB.`);
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadFileSigned({ file, purpose, targetId = '', token, onProgress }) {
  validateClientFile(file, purpose);

  const sigRes = await requestUploadSignature(
    {
      purpose,
      targetId,
      fileName: file.name,
      mimeType: file.type,
      bytes: file.size,
    },
    token
  );

  const sig = sigRes.data;

  if (sig?.storageMode === 'direct') {
    const maxDirect = Number(sig.maxDirectBytes || 10 * 1024 * 1024);
    if (file.size > maxDirect) {
      throw new Error(`File exceeds ${Math.round(maxDirect / (1024 * 1024))} MB direct upload limit.`);
    }
    onProgress?.(25);
    const dataUrl = await readFileAsDataUrl(file);
    onProgress?.(65);
    const directRes = await uploadDirectFile(
      {
        purpose,
        targetId,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        contentBase64: dataUrl,
      },
      token
    );
    onProgress?.(100);
    return directRes.data;
  }

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${sig.resourceType}/upload`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sig.apiKey);
  formData.append('timestamp', String(sig.timestamp));
  formData.append('signature', sig.signature);
  formData.append('folder', sig.folder);
  formData.append('public_id', sig.publicIdPrefix);
  formData.append('type', sig.type);

  const cldResponse = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(new Error(parsed?.error?.message || 'Cloudinary upload failed.'));
        }
      } catch {
        reject(new Error('Unexpected response from Cloudinary.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading file.'));
    xhr.send(formData);
  });

  const confirmRes = await confirmSignedUpload(
    {
      purpose,
      targetId,
      publicId: cldResponse.public_id,
      url: cldResponse.secure_url,
      resourceType: cldResponse.resource_type || sig.resourceType,
      format: cldResponse.format || '',
      bytes: cldResponse.bytes || file.size,
      fileName: file.name,
    },
    token
  );

  return confirmRes.data;
}
