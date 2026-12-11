import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { auth, db, googleProvider } from '../config/firebase';
import { acceptLegalTermsApi, applyReferralCodeApi, syncAuthUser } from '../services/api';
import {
  clearPendingReferralCode,
  getPendingReferralCode,
  normalizeReferralCode,
} from '../utils/referral';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState(null);
  const [adminRole, setAdminRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const manualAuthInFlightRef = useRef(false);

  useEffect(() => {
    let unsubscribeProfile = null;
    getRedirectResult(auth).catch(() => {});

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (!user) {
        setFirebaseUser(null);
        setProfile(null);
        setRole(null);
        setAdminRole(null);
        setLoading(false);
        return;
      }

      setFirebaseUser(user);

      try {
        // Use cached local token claims immediately so reload/navigation never blocks on network
        const tokenResult = await user.getIdTokenResult();
        const hasClaimRole = Boolean(tokenResult.claims.role);
        const initialRole = tokenResult.claims.role || 'customer';
        if (hasClaimRole) {
          setRole(initialRole);
          setAdminRole(
            initialRole === 'admin' ? tokenResult.claims.adminRole || 'owner' : null
          );
          setLoading(false);
        }

        unsubscribeProfile = onSnapshot(
          doc(db, 'users', user.uid),
          (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              setProfile({ id: snap.id, ...data });
              if (!tokenResult.claims.role && data.role) {
                setRole(data.role);
              }
              const effectiveRole = tokenResult.claims.role || data.role || 'customer';
              if (effectiveRole === 'admin') {
                setAdminRole(
                  tokenResult.claims.adminRole || data.adminRole || 'owner'
                );
              } else {
                setAdminRole(null);
              }
            } else if (!hasClaimRole) {
              setRole('customer');
              setAdminRole(null);
            }
            setLoading(false);
          },
          () => {
            if (!hasClaimRole) {
              setRole('customer');
            }
            setLoading(false);
          }
        );

        // Sync user profile in background at most once per browser session per UID (unless pending referral exists)
        const pendingRef = getPendingReferralCode();
        const syncSessionKey = `lml_auth_synced_${user.uid}`;
        const alreadySynced =
          typeof sessionStorage !== 'undefined' && sessionStorage.getItem(syncSessionKey) === '1';

        if (!manualAuthInFlightRef.current && (!alreadySynced || pendingRef)) {
          user
            .getIdToken()
            .then((token) =>
              syncAuthUser(
                {
                  name: user.displayName || '',
                  avatarUrl: user.photoURL || '',
                  ...(pendingRef ? { referralCode: pendingRef } : {}),
                },
                token
              )
            )
            .then(async (res) => {
              if (typeof sessionStorage !== 'undefined') {
                sessionStorage.setItem(syncSessionKey, '1');
              }
              if (res?.data?.referredBy && pendingRef) {
                clearPendingReferralCode();
              }
              const syncedRole = res?.data?.role;
              const syncedAdminRole = res?.data?.adminRole;
              if (
                (syncedRole && syncedRole !== tokenResult.claims.role) ||
                (syncedRole === 'admin' && syncedAdminRole !== tokenResult.claims.adminRole)
              ) {
                await user.getIdToken(true);
                const refreshed = await user.getIdTokenResult();
                const nextRole = refreshed.claims.role || syncedRole || 'customer';
                setRole(nextRole);
                setAdminRole(
                  nextRole === 'admin' ? refreshed.claims.adminRole || syncedAdminRole || 'owner' : null
                );
              }
            })
            .catch(() => {
              // Non-fatal background sync error
            });
        }
      } catch (err) {
        console.error('[auth] Failed to initialize user:', err);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const registerWithEmail = async ({
    name,
    email,
    phone,
    password,
    referralCode,
    termsVersion,
    privacyVersion,
  }) => {
    manualAuthInFlightRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      const token = await cred.user.getIdToken();
      const effectiveReferral = normalizeReferralCode(referralCode || getPendingReferralCode());
      const syncRes = await syncAuthUser(
        {
          name,
          phone,
          ...(effectiveReferral ? { referralCode: effectiveReferral } : {}),
          ...(typeof termsVersion === 'string' && termsVersion ? { termsVersion } : {}),
          ...(typeof privacyVersion === 'string' && privacyVersion ? { privacyVersion } : {}),
        },
        token
      );
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`lml_auth_synced_${cred.user.uid}`, '1');
      }
      if (syncRes?.data) {
        setProfile(syncRes.data);
        if (syncRes.data.referredBy) clearPendingReferralCode();
      }
      await cred.user.getIdToken(true);
      const tokenResult = await cred.user.getIdTokenResult();
      setRole(tokenResult.claims.role || 'customer');
      await sendEmailVerification(cred.user);
      return cred.user;
    } finally {
      manualAuthInFlightRef.current = false;
    }
  };

  const resolveUserRoleAndSync = async (user, syncPayload = {}) => {
    const token = await user.getIdToken();
    const effectiveReferral = normalizeReferralCode(
      syncPayload.referralCode || getPendingReferralCode()
    );
    const payload = {
      ...syncPayload,
      ...(effectiveReferral ? { referralCode: effectiveReferral } : {}),
    };
    const syncRes = await syncAuthUser(payload, token).catch(() => null);
    if (syncRes && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`lml_auth_synced_${user.uid}`, '1');
    }
    if (syncRes?.data) {
      setProfile(syncRes.data);
      if (syncRes.data.referredBy) {
        clearPendingReferralCode();
      }
    }
    await user.getIdToken(true).catch(() => {});
    const tokenResult = await user.getIdTokenResult().catch(() => ({ claims: {} }));

    let fsData = null;
    if (!tokenResult.claims?.role && !syncRes?.data?.role) {
      const snap = await getDoc(doc(db, 'users', user.uid)).catch(() => null);
      if (snap?.exists()) {
        fsData = snap.data();
      }
    }

    const finalRole =
      tokenResult.claims?.role || syncRes?.data?.role || fsData?.role || 'customer';
    const finalAdminRole =
      finalRole === 'admin'
        ? tokenResult.claims?.adminRole || syncRes?.data?.adminRole || fsData?.adminRole || 'owner'
        : null;

    setRole(finalRole);
    setAdminRole(finalAdminRole);
    return { user, role: finalRole };
  };

  const loginWithEmail = async (email, password, rememberMe = true, opts = {}) => {
    manualAuthInFlightRef.current = true;
    try {
      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
      } catch {
        // Ignore persistence errors in restricted WebViews / private mode
      }
      const cred = await signInWithEmailAndPassword(auth, email, password);
      return await resolveUserRoleAndSync(cred.user, {
        ...(opts?.referralCode ? { referralCode: opts.referralCode } : {}),
      });
    } finally {
      manualAuthInFlightRef.current = false;
    }
  };

  const loginWithGoogle = async (legal = {}) => {
    const termsVersion =
      typeof legal?.termsVersion === 'string' ? legal.termsVersion : '';
    const privacyVersion =
      typeof legal?.privacyVersion === 'string' ? legal.privacyVersion : '';
    const referralCode =
      typeof legal?.referralCode === 'string' ? legal.referralCode : '';

    manualAuthInFlightRef.current = true;
    try {
      let cred;
      try {
        cred = await signInWithPopup(auth, googleProvider);
      } catch (err) {
        if (
          err?.code === 'auth/popup-blocked' ||
          err?.code === 'auth/operation-not-supported-in-this-environment'
        ) {
          await signInWithRedirect(auth, googleProvider);
          return { user: null, role: 'customer', redirected: true };
        }
        throw err;
      }

      return await resolveUserRoleAndSync(cred.user, {
        name: cred.user.displayName || '',
        avatarUrl: cred.user.photoURL || '',
        ...(referralCode ? { referralCode } : {}),
        ...(termsVersion ? { termsVersion } : {}),
        ...(privacyVersion ? { privacyVersion } : {}),
      });
    } finally {
      manualAuthInFlightRef.current = false;
    }
  };

  const applyReferralCode = async (referralCode) => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    const token = await auth.currentUser.getIdToken();
    const res = await applyReferralCodeApi(referralCode, token);
    if (res?.data) {
      setProfile((prev) => ({ ...(prev || {}), ...res.data }));
      clearPendingReferralCode();
    }
    return res?.data;
  };

  const resetPassword = (email) => sendPasswordResetEmail(auth, email);

  const resendVerification = async () => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await sendEmailVerification(auth.currentUser);
  };

  const changePassword = async (newPassword) => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await updatePassword(auth.currentUser, newPassword);
  };

  const logout = () => {
    const uid = auth.currentUser?.uid;
    if (uid && typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(`lml_auth_synced_${uid}`);
    }
    return signOut(auth);
  };

  const getToken = async (forceRefresh = false) => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken(forceRefresh);
  };

  const refreshClaims = async () => {
    if (!auth.currentUser) return null;
    await auth.currentUser.getIdToken(true);
    const res = await auth.currentUser.getIdTokenResult();
    const nextRole = res.claims.role || 'customer';
    setRole(nextRole);
    setAdminRole(nextRole === 'admin' ? res.claims.adminRole || 'owner' : null);
    return nextRole;
  };

  const acceptLegalTerms = async ({ termsVersion, privacyVersion }) => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    const token = await auth.currentUser.getIdToken();
    const res = await acceptLegalTermsApi({ termsVersion, privacyVersion }, token);
    if (res?.data) {
      setProfile((prev) => ({ ...(prev || {}), ...res.data }));
    }
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        role: role || profile?.role || null,
        adminRole:
          (role || profile?.role) === 'admin'
            ? adminRole || profile?.adminRole || 'owner'
            : null,
        emailVerified: Boolean(firebaseUser?.emailVerified),
        loading,
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        resetPassword,
        resendVerification,
        changePassword,
        logout,
        getToken,
        refreshClaims,
        acceptLegalTerms,
        applyReferralCode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
