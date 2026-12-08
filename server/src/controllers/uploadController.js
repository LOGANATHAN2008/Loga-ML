import {
  confirmSignedUpload,
  createSignedUpload,
  getPrivateDownloadUrl,
  removeProjectFile,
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

export const getFileDownload = asyncHandler(async (req, res) => {
  const result = await getPrivateDownloadUrl({
    user: req.user,
    projectId: req.params.projectId,
    fileId: req.params.fileId,
  });
  res.json({ ok: true, data: result });
});

export const deleteFile = asyncHandler(async (req, res) => {
  const result = await removeProjectFile({
    user: req.user,
    projectId: req.params.projectId,
    fileId: req.params.fileId,
  });
  res.json({ ok: true, data: result });
});
