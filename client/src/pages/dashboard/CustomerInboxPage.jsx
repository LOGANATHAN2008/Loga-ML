import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  Calendar,
  ExternalLink,
  FolderKanban,
  MessageCircle,
  Mic,
  Send,
  Square,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getWhatsAppUrl, SITE } from '../../config/site';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { fetchPublicChatMessages, sendPublicChatMessage } from '../../services/api';
import { formatIST } from '../../utils/format';
import { startVoiceRecording } from '../../utils/voiceRecorder';
import LinkifiedText from '../../components/ui/LinkifiedText';

export default function CustomerInboxPage() {
  const { firebaseUser, profile, getToken } = useAuth();
  const site = useSettings('site');
  const threadId = firebaseUser?.uid || '';

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (!threadId) return undefined;
    let active = true;

    fetchPublicChatMessages(threadId)
      .then((res) => {
        if (active && Array.isArray(res?.data)) setMessages(res.data);
      })
      .catch(() => { })
      .finally(() => {
        if (active) setLoading(false);
      });

    const q = query(
      collection(db, 'chatThreads', threadId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(80)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!active) return;
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => {
        if (active) setLoading(false);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [threadId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSend = async (e, overrideAudioUrl = '') => {
    if (e) e.preventDefault();
    if (!threadId) return;
    const trimmed = overrideAudioUrl ? '' : text.trim();
    if (!trimmed && !overrideAudioUrl) return;

    setSending(true);
    try {
      const token = await getToken();
      const res = await sendPublicChatMessage(
        {
          threadId,
          text: trimmed,
          audioUrl: overrideAudioUrl || '',
          senderName: profile?.name || firebaseUser?.displayName || firebaseUser?.email || 'Client',
          senderEmail: firebaseUser?.email || '',
          senderPhone: profile?.phone || '',
        },
        token
      );
      if (!overrideAudioUrl) setText('');
      if (res?.data) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]
        );
      }
    } catch (err) {
      toast.error(err.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleVoice = async () => {
    if (recording) {
      try {
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);
        const clip = await recorderRef.current?.stop();
        recorderRef.current = null;
        if (clip?.dataUrl) {
          await handleSend(null, clip.dataUrl);
          toast.success('Voice message sent!');
        }
      } catch (err) {
        toast.error(err.message || 'Unable to attach voice note.');
      }
      return;
    }

    try {
      const ctrl = await startVoiceRecording({
        maxSeconds: 20,
        onAutoStop: async (clip) => {
          if (timerRef.current) clearInterval(timerRef.current);
          setRecording(false);
          if (clip?.dataUrl) {
            await handleSend(null, clip.dataUrl);
            toast.success('Voice message sent!');
          }
        },
      });
      recorderRef.current = ctrl;
      setRecordSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch (err) {
      toast.error(err.message || 'Microphone permission denied.');
    }
  };

  const brand = site?.brand || SITE.brand;
  const owner = site?.owner || SITE.owner;

  return (
    <DashboardLayout title="Inbox & Direct Support">
      <div className="grid w-full min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr),300px]">
        {/* Direct Admin Chat & Voice Thread */}
        <div className="w-full min-w-0 rounded-2xl border border-blue-200 bg-white shadow-card flex flex-col h-[calc(100dvh-230px)] min-h-[450px] max-h-[600px] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-slate-50 px-5 py-3.5">
            <div>
              <h2 className="font-heading text-base font-bold text-slate-900">
                Direct Chat with {brand} ({owner})
              </h2>
              <p className="text-xs text-slate-500">
                Send real-time messages or voice notes directly to your admin support inbox.
              </p>
            </div>
            <a
              href={getWhatsAppUrl(`Hi ${owner}, I am reaching out from my ${brand} client inbox.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-btn bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <MessageCircle size={14} />
              <span>WhatsApp</span>
              <ExternalLink size={12} />
            </a>
          </div>

          <div className="flex-1 overflow-y-auto bg-gradient-to-b from-blue-50/40 to-slate-50 p-4 space-y-3">
            {loading ? (
              <div className="space-y-3">
                <div className="h-12 w-2/3 rounded-2xl bg-slate-200/70 animate-pulse" />
                <div className="ml-auto h-12 w-1/2 rounded-2xl bg-blue-100/80 animate-pulse" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center p-6">
                <div className="max-w-sm space-y-2">
                  <p className="font-heading text-sm font-bold text-slate-900">
                    Your {brand} Inbox is Ready
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Have questions about pricing, project progress, invoices, or custom requirements? Send a text or tap the mic button to send a voice message!
                  </p>
                </div>
              </div>
            ) : (
              messages.map((m) => {
                const isAdminReply = m.senderRole === 'admin';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isAdminReply ? 'items-start' : 'items-end'}`}
                  >
                    <span className="mb-1 text-[11px] text-slate-500">
                      {isAdminReply ? `${owner} (Admin)` : 'You'} •{' '}
                      {m.createdAt ? formatIST(m.createdAt) || 'Just now' : 'Just now'}
                    </span>
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${isAdminReply
                          ? 'rounded-tl-sm border border-blue-100 bg-white text-slate-800'
                          : 'rounded-tr-sm bg-blue-600 text-white'
                        }`}
                    >
                      {m.text && <LinkifiedText text={m.text} onBlueBubble={!isAdminReply} />}
                      {m.audioUrl && (
                        <audio controls src={m.audioUrl} className="mt-1.5 h-9 max-w-[230px]" />
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="border-t border-slate-100 bg-white p-2.5 sm:p-3.5"
          >
            <div className="flex w-full min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/90 p-1 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15">
              <button
                type="button"
                onClick={handleToggleVoice}
                title={recording ? 'Stop & send voice note' : 'Record voice note (max 20s)'}
                className={`flex h-9 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors ${recording
                    ? 'bg-red-600 text-white animate-pulse'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600'
                  }`}
              >
                {recording ? <Square size={14} /> : <Mic size={16} />}
                {recording && <span>{recordSeconds}s</span>}
              </button>
              <label htmlFor="client-inbox-input" className="sr-only">
                Type your message
              </label>
              <input
                id="client-inbox-input"
                type="text"
                maxLength={2000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a message or voice note..."
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                aria-label="Send message"
                className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-blue-600 px-3.5 sm:px-4 text-xs font-bold text-white shadow-sm hover:bg-blue-700 active:scale-95 disabled:opacity-45"
              >
                <Send size={14} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </div>

        {/* Helpful Shortcuts */}
        <aside className="min-w-0 space-y-4">
          <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
            <h3 className="font-heading text-sm font-bold text-slate-900">Quick Shortcuts</h3>
            <Link
              to="/dashboard"
              className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs font-semibold text-blue-700 hover:bg-blue-100/70"
            >
              <FolderKanban size={16} />
              <span>Project Tracking &amp; Revisions</span>
            </Link>
            <Link
              to="/book"
              className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-slate-50 p-3 text-xs font-semibold text-slate-800 hover:bg-blue-50"
            >
              <Calendar size={16} className="text-blue-600" />
              <span>Schedule Google Meet Call</span>
            </Link>
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}
