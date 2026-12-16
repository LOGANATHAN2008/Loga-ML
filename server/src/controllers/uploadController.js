import {
  confirmSignedUpload,
  createSignedUpload,
  getPrivateDownloadUrl,
  removeProjectFile,
  saveDirectProjectFile,
  saveProjectDocumentLink,
  streamPrivateFile,
} from '../services/uploadService.js';
import { asyncHandler } from '../utils/errors.js';

export const postUploadSignature = asyncHandler(async (req, res) => {
  const signaturePayload = await createSignedUpload({
    user: req.user,
    payload: req.body,
  });
  res.json({ ok: true, data: signaturePayload });
});

export const postUploadConfirm = asyncHandler(async (req, res) => {
  const result = await confirmSignedUpload({
    user: req.user,
    payload: req.body,
  });
  res.status(201).json({ ok: true, data: result });
});

export const postDirectUpload = asyncHandler(async (req, res) => {
  const result = await saveDirectProjectFile({
    user: req.user,
    payload: req.body,
  });
  res.status(201).json({ ok: true, data: result });
});

export const postDocumentLink = asyncHandler(async (req, res) => {
  const result = await saveProjectDocumentLink({
    user: req.user,
    payload: req.body,
  });
  res.status(201).json({ ok: true, data: result });
});

export const getFileDownload = asyncHandler(async (req, res) => {
  const apiBaseUrl = `${req.protocol}://${req.get('host')}`;
  const result = await getPrivateDownloadUrl({
    user: req.user,
    projectId: req.params.projectId,
    fileId: req.params.fileId,
    apiBaseUrl,
  });
  res.json({ ok: true, data: result });
});

export const getRawFile = asyncHandler(async (req, res) => {
  const { buffer, fileName, mimeType } = await streamPrivateFile({
    projectId: req.params.projectId,
    fileId: req.params.fileId,
    exp: req.query.exp,
    sig: req.query.sig,
  });
  const safeName = String(fileName || 'document').replace(/["\r\n]/g, '_');
  res.setHeader('Content-Type', mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(buffer);
});

export const deleteFile = asyncHandler(async (req, res) => {
  const result = await removeProjectFile({
    user: req.user,
    projectId: req.params.projectId,
    fileId: req.params.fileId,
  });
  res.json({ ok: true, data: result });
});
