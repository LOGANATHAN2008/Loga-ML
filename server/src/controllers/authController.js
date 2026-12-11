import {
  acceptUserLegalTerms,
  deleteUserAccountData,
  exportUserAccountData,
  markUserPwaInstalled,
  syncUserProfile,
} from '../services/authService.js';
import { asyncHandler } from '../utils/errors.js';

export const syncAuth = asyncHandler(async (req, res) => {
  const profile = await syncUserProfile({
    uid: req.user.uid,
    name: req.body?.name,
    phone: req.body?.phone,
    company: req.body?.company,
    websiteOrInstagram: req.body?.websiteOrInstagram,
    avatarUrl: req.body?.avatarUrl,
    referralCode: req.body?.referralCode,
    termsVersion: req.body?.termsVersion,
    privacyVersion: req.body?.privacyVersion,
  });

  res.json({ ok: true, data: profile });
});

export const postAcceptLegal = asyncHandler(async (req, res) => {
  const profile = await acceptUserLegalTerms({
    uid: req.user.uid,
    termsVersion: req.body.termsVersion,
    privacyVersion: req.body.privacyVersion,
  });
  res.json({ ok: true, data: profile });
});

export const exportMyData = asyncHandler(async (req, res) => {
  const data = await exportUserAccountData(req.user.uid);
  res.json({ ok: true, data });
});

export const deleteMyAccount = asyncHandler(async (req, res) => {
  const result = await deleteUserAccountData(req.user.uid);
  res.json({ ok: true, data: result });
});

export const postPwaInstalled = asyncHandler(async (req, res) => {
  const result = await markUserPwaInstalled(req.user.uid);
  res.json({ ok: true, data: result });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.json({
    ok: true,
    data: {
      uid: req.user.uid,
      email: req.user.email,
      emailVerified: req.user.emailVerified,
      role: req.user.role,
      adminRole: req.user.adminRole,
      profile: req.user.profile,
    },
  });
});
