import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { db } from '../config/firebase';

export const NOTIF_PREFS_STORAGE_KEY = 'lml_notif_prefs_v1';

export function readNotificationPrefs() {
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_STORAGE_KEY);
    if (!raw) return { enabled: true, soundAlert: true, browserPush: false };
    return { enabled: true, soundAlert: true, browserPush: false, ...JSON.parse(raw) };
  } catch {
    return { enabled: true, soundAlert: true, browserPush: false };
  }
}

export function playNotificationChime() {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // ignore autoplay restriction errors cleanly
  }
}

function normalizeSnapshotData(data) {
  if (!data || typeof data !== 'object') return data;
  if (typeof data.toDate === 'function') return data.toDate().toISOString();
  if (Array.isArray(data)) return data.map(normalizeSnapshotData);
  const result = {};
  for (const [k, v] of Object.entries(data)) {
    result[k] = normalizeSnapshotData(v);
  }
  return result;
}

export function useDoc(docPath) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(docPath));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!docPath) {
      setData(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const ref = doc(db, docPath);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        setData(snap.exists() ? { id: snap.id, ...normalizeSnapshotData(snap.data()) } : null);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [docPath]);

  return { data, loading, error };
}

export function useCollection(buildQuery, deps = []) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const q = buildQuery();
    if (!q) {
      setItems([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setItems(
          snap.docs.map((docSnap) => ({
            id: docSnap.id,
            ...normalizeSnapshotData(docSnap.data()),
          }))
        );
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { items, loading, error };
}

export function useNotifications(uid) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const initialLoadRef = useRef(true);
  const seenIdsRef = useRef(new Set());

  useEffect(() => {
    if (!uid) {
      setNotifications([]);
      setLoading(false);
      return undefined;
    }

    initialLoadRef.current = true;
    seenIdsRef.current = new Set();

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs
          .map((docSnap) => ({
            id: docSnap.id,
            ...normalizeSnapshotData(docSnap.data()),
          }))
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          .slice(0, 40);

        if (!initialLoadRef.current) {
          const prefs = readNotificationPrefs();
          if (prefs.enabled !== false) {
            let triggered = false;
            for (const item of docs) {
              if (!item.isRead && !seenIdsRef.current.has(item.id)) {
                triggered = true;
                toast(item.title, { icon: '🔔' });
                if (
                  prefs.browserPush &&
                  typeof Notification !== 'undefined' &&
                  Notification.permission === 'granted'
                ) {
                  try {
                    new Notification(item.title, { body: item.body || '' });
                  } catch {
                    // ignore browser push restrictions
                  }
                }
              }
            }
            if (triggered && prefs.soundAlert !== false) {
              playNotificationChime();
            }
          }
        }

        seenIdsRef.current = new Set(docs.map((d) => d.id));
        initialLoadRef.current = false;
        setNotifications(docs);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [uid]);

  const unreadList = notifications.filter((n) => !n.isRead);

  const markRead = async (notificationId) => {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  };

  const markAllRead = async () => {
    await Promise.all(
      unreadList.map((n) => updateDoc(doc(db, 'notifications', n.id), { isRead: true }))
    );
  };

  const deleteNotification = async (notificationId) => {
    await deleteDoc(doc(db, 'notifications', notificationId));
  };

  const clearAllNotifications = async () => {
    await Promise.all(notifications.map((n) => deleteDoc(doc(db, 'notifications', n.id))));
  };

  return {
    notifications,
    unreadCount: unreadList.length,
    loading,
    markRead,
    markAllRead,
    deleteNotification,
    clearAllNotifications,
  };
}
