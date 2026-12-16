import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  cloudinary,
  getUploadTargetConfig,
  isCloudinaryConfigured,
} from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { db, FieldValue } from '../config/firebase.js';
import { AppError } from '../utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
const FIRESTORE_BLOB_MAX_BYTES = 650 * 1024;
const DIRECT_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

function getDownloadHmacSecret() {
  return (
    env.razorpay.keySecret ||
    env.firebaseServiceAccount ||
    `loga-ml-${env.firebaseProjectId}-files`
  );
}

function signFileToken(projectId, fileId, exp) {
  return crypto
    .createHmac('sha256', getDownloadHmacSecret())
    .update(`${projectId}:${fileId}:${exp}`)
    .digest('hex');
}

function sanitizeSafeSegment(value = '') {
  return String(value).replace(/[^a-zA-Z0-9._-]/g, '-');
}

function getFileExtension(fileName = '') {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

function sanitizeBaseName(fileName = 'file') {
  const base = fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-');
  return (base.slice(0, 40) || 'asset').replace(/-+/g, '-');
}

async function authorizeUploadPurpose({ purpose, targetId, user }) {
  if (purpose === 'avatar') {
    if (targetId && targetId !== user.uid && user.role !== 'admin') {
      throw new AppError('You can only upload your own avatar.', 403, 'FORBIDDEN');
    }
    return { targetUid: targetId || user.uid };
  }

  if (purpose === 'portfolio' || purpose === 'package') {
    if (user.role !== 'admin') {
      throw new AppError('Admin permission required.', 403, 'FORBIDDEN');
    }
    return {};
  }

  if (purpose === 'order_requirement') {
    if (!targetId) {
      throw new AppError('targetId (package or order key) is required.', 400, 'MISSING_TARGET');
    }
    return {};
  }

  if (purpose === 'project_deliverable' || purpose === 'project_asset') {
    if (!targetId) {
      throw new AppError('projectId targetId is required.', 400, 'MISSING_TARGET');
    }
    const projectSnap = await db.doc(`projects/${targetId}`).get();
    if (!projectSnap.exists) {
      throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
    }
    const project = projectSnap.data();
    const isAllowed =
      user.role === 'admin' ||
      (user.role === 'developer' && project.developerId === user.uid) ||
      (purpose === 'project_asset' && project.customerId === user.uid);

    if (!isAllowed) {
      throw new AppError('You cannot upload files to this project.', 403, 'FORBIDDEN');
    }
    return { projectSnap };
  }

  throw new AppError('Unsupported upload purpose.', 400, 'INVALID_PURPOSE');
}

export async function createSignedUpload({ user, payload }) {
  const { purpose, targetId = '', fileName, bytes } = payload;
  const authContext = await authorizeUploadPurpose({ purpose, targetId, user });
  const targetUid = authContext.targetUid || user.uid;
  const cfg = getUploadTargetConfig(purpose, targetId, targetUid);

  if (!cfg) {
    throw new AppError('Unsupported upload purpose.', 400, 'INVALID_PURPOSE');
  }

  const ext = getFileExtension(fileName);
  if (!cfg.allowedExts.has(ext)) {
    throw new AppError(
      `Unsupported file extension ".${ext}". Allowed: ${[...cfg.allowedExts].join(', ')}`,
      400,
      'INVALID_FILE_TYPE'
    );
  }

  if (bytes > cfg.maxBytes) {
    throw new AppError(
      `File exceeds max size of ${Math.round(cfg.maxBytes / (1024 * 1024))} MB.`,
      400,
      'FILE_TOO_LARGE'
    );
  }

  if (!isCloudinaryConfigured()) {
    return {
      storageMode: 'direct',
      maxDirectBytes: DIRECT_UPLOAD_MAX_BYTES,
      purpose,
      targetId,
    };
  }

  const timestamp = Math.round(Date.now() / 1000);
  const publicIdPrefix = `${sanitizeBaseName(fileName)}-${timestamp}`;
  const paramsToSign = {
    folder: cfg.folder,
    public_id: publicIdPrefix,
    timestamp,
    type: cfg.type,
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    env.cloudinary.apiSecret
  );

  return {
    timestamp,
    signature,
    apiKey: env.cloudinary.apiKey,
    cloudName: env.cloudinary.cloudName,
    folder: cfg.folder,
    publicIdPrefix,
    resourceType: cfg.resourceType,
    type: cfg.type,
  };
}

export async function confirmSignedUpload({ user, payload }) {
  const { purpose, targetId = '', publicId, url, resourceType, format = '', bytes, fileName } =
    payload;

  const authContext = await authorizeUploadPurpose({ purpose, targetId, user });
  const targetUid = authContext.targetUid || user.uid;
  const cfg = getUploadTargetConfig(purpose, targetId, targetUid);

  if (!cfg || !publicId.startsWith(`${cfg.folder}/`)) {
    throw new AppError('Uploaded publicId does not match permitted folder.', 400, 'INVALID_PUBLIC_ID');
  }

  if (purpose === 'avatar') {
    const userRef = db.doc(`users/${targetUid}`);
    const userSnap = await userRef.get();
    const oldPublicId = userSnap.data()?.avatarPublicId;

    await userRef.update({
      avatarUrl: url,
      avatarPublicId: publicId,
      updatedAt: FieldValue.serverTimestamp(),
    });

    if (oldPublicId && oldPublicId !== publicId && isCloudinaryConfigured()) {
      await cloudinary.uploader
        .destroy(oldPublicId, { resource_type: 'image', type: 'upload' })
        .catch((err) => console.warn('[cloudinary] Failed to delete old avatar:', err.message));
    }

    return { avatarUrl: url, avatarPublicId: publicId };
  }

  if (purpose === 'project_deliverable' || purpose === 'project_asset') {
    const kind = purpose === 'project_deliverable' ? 'deliverable' : 'asset';
    const fileRef = db.collection(`projects/${targetId}/files`).doc();
    const fileRecord = {
      uploadedBy: user.uid,
      name: fileName,
      url,
      publicId,
      resourceType: resourceType || 'raw',
      deliveryType: cfg.type,
      format: format || getFileExtension(fileName),
      bytes,
      kind,
      createdAt: FieldValue.serverTimestamp(),
    };
    await fileRef.set(fileRecord);
    await db.collection(`projects/${targetId}/updates`).add({
      authorId: user.uid,
      authorName: user.profile?.name || user.name || user.email || 'Team',
      message: `Uploaded ${kind}: ${fileName}`,
      createdAt: FieldValue.serverTimestamp(),
    });
    return { id: fileRef.id, ...fileRecord };
  }

  return {
    publicId,
    url,
    resourceType,
    format: format || getFileExtension(fileName),
    bytes,
    name: fileName,
  };
}

export async function saveDirectProjectFile({ user, payload }) {
  const { purpose, targetId = '', fileName, mimeType = 'application/octet-stream', contentBase64 } =
    payload;
  await authorizeUploadPurpose({ purpose, targetId, user });

  if (purpose !== 'project_deliverable' && purpose !== 'project_asset') {
    throw new AppError(
      'Direct fallback upload is enabled for project files and documents.',
      400,
      'UNSUPPORTED_DIRECT_UPLOAD'
    );
  }

  const cfg = getUploadTargetConfig(purpose, targetId, user.uid);
  const ext = getFileExtension(fileName);
  if (!cfg.allowedExts.has(ext)) {
    throw new AppError(
      `Unsupported file extension ".${ext}". Allowed: ${[...cfg.allowedExts].join(', ')}`,
      400,
      'INVALID_FILE_TYPE'
    );
  }

  const cleanB64 = String(contentBase64 || '').replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(cleanB64, 'base64');
  if (!buffer.length) {
    throw new AppError('Uploaded file appears to be empty.', 400, 'EMPTY_FILE');
  }
  if (buffer.length > DIRECT_UPLOAD_MAX_BYTES) {
    throw new AppError(
      `File exceeds ${Math.round(DIRECT_UPLOAD_MAX_BYTES / (1024 * 1024))} MB fallback limit.`,
      400,
      'FILE_TOO_LARGE'
    );
  }

  const kind = purpose === 'project_deliverable' ? 'deliverable' : 'asset';
  const fileRef = db.collection(`projects/${targetId}/files`).doc();
  let storageMode = 'firestore';
  let localRelPath = '';

  if (buffer.length <= FIRESTORE_BLOB_MAX_BYTES) {
    await db.doc(`projects/${targetId}/fileBlobs/${fileRef.id}`).set({
      contentBase64: cleanB64,
      mimeType,
      bytes: buffer.length,
      createdAt: FieldValue.serverTimestamp(),
    });
  } else {
    storageMode = 'local';
    const projectDir = path.join(LOCAL_UPLOADS_ROOT, sanitizeSafeSegment(targetId));
    await fs.mkdir(projectDir, { recursive: true });
    const storedName = `${fileRef.id}-${sanitizeSafeSegment(fileName)}`;
    const destPath = path.join(projectDir, storedName);
    if (!destPath.startsWith(LOCAL_UPLOADS_ROOT)) {
      throw new AppError('Invalid file storage path.', 400, 'INVALID_PATH');
    }
    await fs.writeFile(destPath, buffer);
    localRelPath = path.relative(LOCAL_UPLOADS_ROOT, destPath);
  }

  const fileRecord = {
    uploadedBy: user.uid,
    name: fileName,
    mimeType,
    storageMode,
    localRelPath,
    url: '',
    publicId: `direct/${targetId}/${fileRef.id}`,
    resourceType: 'raw',
    deliveryType: 'authenticated',
    format: ext,
    bytes: buffer.length,
    kind,
    createdAt: FieldValue.serverTimestamp(),
  };

  await fileRef.set(fileRecord);
  await db.collection(`projects/${targetId}/updates`).add({
    authorId: user.uid,
    authorName: user.profile?.name || user.name || user.email || 'Team',
    message: `Uploaded ${kind}: ${fileName}`,
    createdAt: FieldValue.serverTimestamp(),
  });

  return { id: fileRef.id, ...fileRecord };
}

export async function saveProjectDocumentLink({ user, payload }) {
  const { projectId, title, url, kind = 'document_link' } = payload;
  await authorizeUploadPurpose({ purpose: 'project_deliverable', targetId: projectId, user });

  const fileRef = db.collection(`projects/${projectId}/files`).doc();
  const fileRecord = {
    uploadedBy: user.uid,
    name: String(title || '').trim(),
    url: String(url || '').trim(),
    storageMode: 'external',
    publicId: `link/${projectId}/${fileRef.id}`,
    resourceType: 'link',
    deliveryType: 'external',
    format: 'url',
    bytes: 0,
    kind,
    createdAt: FieldValue.serverTimestamp(),
  };

  await fileRef.set(fileRecord);
  await db.collection(`projects/${projectId}/updates`).add({
    authorId: user.uid,
    authorName: user.profile?.name || user.name || user.email || 'Team',
    message: `Attached document link: ${fileRecord.name}`,
    createdAt: FieldValue.serverTimestamp(),
  });

  return { id: fileRef.id, ...fileRecord };
}

export async function getPrivateDownloadUrl({ user, projectId, fileId, apiBaseUrl = '' }) {
  const [projectSnap, fileSnap] = await Promise.all([
    db.doc(`projects/${projectId}`).get(),
    db.doc(`projects/${projectId}/files/${fileId}`).get(),
  ]);

  if (!projectSnap.exists || !fileSnap.exists) {
    throw new AppError('File not found.', 404, 'FILE_NOT_FOUND');
  }

  const project = projectSnap.data();
  const isMember = user.role === 'admin' || (project.members || []).includes(user.uid);
  if (!isMember) {
    throw new AppError('You do not have permission to download this file.', 403, 'FORBIDDEN');
  }

  const file = fileSnap.data();
  const expiresAt = Math.floor(Date.now() / 1000) + 600; // 10 minutes

  if (file.storageMode === 'external' && file.url) {
    return {
      url: file.url,
      expiresAtUtc: new Date(expiresAt * 1000).toISOString(),
      fileName: file.name,
    };
  }

  if (file.storageMode === 'firestore' || file.storageMode === 'local') {
    const sig = signFileToken(projectId, fileId, expiresAt);
    const base = apiBaseUrl ? apiBaseUrl.replace(/\/$/, '') : '';
    const signedPath = `${base}/api/files/${encodeURIComponent(projectId)}/${encodeURIComponent(
      fileId
    )}/raw?exp=${expiresAt}&sig=${sig}`;
    return {
      url: signedPath,
      expiresAtUtc: new Date(expiresAt * 1000).toISOString(),
      fileName: file.name,
    };
  }

  if (!isCloudinaryConfigured()) {
    throw new AppError('Cloudinary is not configured.', 503, 'CLOUDINARY_NOT_CONFIGURED');
  }

  const format = file.format || getFileExtension(file.name) || '';
  const resourceType = file.resourceType || 'raw';
  const deliveryType = file.deliveryType || 'authenticated';

  const signedUrl = cloudinary.utils.private_download_url(file.publicId, format, {
    resource_type: resourceType,
    type: deliveryType,
    expires_at: expiresAt,
    attachment: true,
  });

  return {
    url: signedUrl,
    expiresAtUtc: new Date(expiresAt * 1000).toISOString(),
    fileName: file.name,
  };
}

export async function streamPrivateFile({ projectId, fileId, exp, sig }) {
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) {
    throw new AppError('Download link has expired.', 403, 'LINK_EXPIRED');
  }
  const expected = signFileToken(projectId, fileId, expNum);
  const sigStr = String(sig || '');
  if (
    expected.length !== sigStr.length ||
    !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sigStr))
  ) {
    throw new AppError('Invalid file signature.', 403, 'INVALID_SIGNATURE');
  }

  const fileSnap = await db.doc(`projects/${projectId}/files/${fileId}`).get();
  if (!fileSnap.exists) {
    throw new AppError('File not found.', 404, 'FILE_NOT_FOUND');
  }
  const file = fileSnap.data();

  if (file.storageMode === 'firestore') {
    const blobSnap = await db.doc(`projects/${projectId}/fileBlobs/${fileId}`).get();
    if (!blobSnap.exists) {
      throw new AppError('File payload not found.', 404, 'FILE_NOT_FOUND');
    }
    const blob = blobSnap.data();
    return {
      buffer: Buffer.from(blob.contentBase64, 'base64'),
      fileName: file.name || 'document',
      mimeType: blob.mimeType || file.mimeType || 'application/octet-stream',
    };
  }

  if (file.storageMode === 'local' && file.localRelPath) {
    const targetPath = path.resolve(LOCAL_UPLOADS_ROOT, file.localRelPath);
    if (!targetPath.startsWith(LOCAL_UPLOADS_ROOT)) {
      throw new AppError('Invalid file path.', 403, 'FORBIDDEN');
    }
    const buffer = await fs.readFile(targetPath);
    return {
      buffer,
      fileName: file.name || 'document',
      mimeType: file.mimeType || 'application/octet-stream',
    };
  }

  throw new AppError('File cannot be streamed directly.', 400, 'INVALID_STORAGE_MODE');
}

export async function removeProjectFile({ user, projectId, fileId }) {
  const fileRef = db.doc(`projects/${projectId}/files/${fileId}`);
  const fileSnap = await fileRef.get();
  if (!fileSnap.exists) {
    throw new AppError('File not found.', 404, 'FILE_NOT_FOUND');
  }

  const file = fileSnap.data();
  if (user.role !== 'admin' && file.uploadedBy !== user.uid) {
    throw new AppError('You cannot delete this file.', 403, 'FORBIDDEN');
  }

  if (file.storageMode === 'firestore') {
    await db.doc(`projects/${projectId}/fileBlobs/${fileId}`).delete().catch(() => {});
  } else if (file.storageMode === 'local' && file.localRelPath) {
    const targetPath = path.resolve(LOCAL_UPLOADS_ROOT, file.localRelPath);
    if (targetPath.startsWith(LOCAL_UPLOADS_ROOT)) {
      await fs.unlink(targetPath).catch(() => {});
    }
  } else if (file.publicId && file.storageMode !== 'external' && isCloudinaryConfigured()) {
    await cloudinary.uploader.destroy(file.publicId, {
      resource_type: file.resourceType || 'raw',
      type: file.deliveryType || 'authenticated',
    });
  }

  await fileRef.delete();
  return { deleted: true, id: fileId };
}
