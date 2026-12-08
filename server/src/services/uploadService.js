import {
  cloudinary,
  getUploadTargetConfig,
  isCloudinaryConfigured,
} from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { db, FieldValue } from '../config/firebase.js';
import { AppError } from '../utils/errors.js';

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
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Cloudinary credentials are not configured on the server.',
      503,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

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

export async function getPrivateDownloadUrl({ user, projectId, fileId }) {
  if (!isCloudinaryConfigured()) {
    throw new AppError('Cloudinary is not configured.', 503, 'CLOUDINARY_NOT_CONFIGURED');
  }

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

  if (file.publicId && isCloudinaryConfigured()) {
    await cloudinary.uploader.destroy(file.publicId, {
      resource_type: file.resourceType || 'raw',
      type: file.deliveryType || 'authenticated',
    });
  }

  await fileRef.delete();
  return { deleted: true, id: fileId };
}
