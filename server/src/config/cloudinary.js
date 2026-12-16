import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const FILE_MAX_BYTES = 50 * 1024 * 1024;

export const ALLOWED_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp']);
export const ALLOWED_FILE_EXTS = new Set([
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

export function getUploadTargetConfig(purpose, targetId, uid) {
  switch (purpose) {
    case 'avatar':
      return {
        folder: `logaml/avatars/${uid}`,
        resourceType: 'image',
        type: 'upload',
        maxBytes: IMAGE_MAX_BYTES,
        allowedExts: ALLOWED_IMAGE_EXTS,
      };
    case 'portfolio':
      return {
        folder: 'logaml/portfolio',
        resourceType: 'image',
        type: 'upload',
        maxBytes: IMAGE_MAX_BYTES,
        allowedExts: ALLOWED_IMAGE_EXTS,
      };
    case 'package':
      return {
        folder: 'logaml/packages',
        resourceType: 'image',
        type: 'upload',
        maxBytes: IMAGE_MAX_BYTES,
        allowedExts: ALLOWED_IMAGE_EXTS,
      };
    case 'order_requirement':
      return {
        folder: `logaml/orders/${targetId}/requirements`,
        resourceType: 'auto',
        type: 'authenticated',
        maxBytes: FILE_MAX_BYTES,
        allowedExts: ALLOWED_FILE_EXTS,
      };
    case 'project_deliverable':
      return {
        folder: `logaml/projects/${targetId}/deliverables`,
        resourceType: 'auto',
        type: 'authenticated',
        maxBytes: FILE_MAX_BYTES,
        allowedExts: ALLOWED_FILE_EXTS,
      };
    case 'project_asset':
      return {
        folder: `logaml/projects/${targetId}/assets`,
        resourceType: 'auto',
        type: 'authenticated',
        maxBytes: FILE_MAX_BYTES,
        allowedExts: ALLOWED_FILE_EXTS,
      };
    default:
      return null;
  }
}

export { cloudinary };
