import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  Calendar,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  Mic,
  Plus,
  Send,
  Square,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { db } from '../../../config/firebase';
import { useAuth } from '../../../context/AuthContext';
import { useSettings } from '../../../context/SettingsContext';
import { fetchAdminChatThreads, replyAdminChatThreadApi } from '../../../services/api';
import { formatINR, formatIST } from '../../../utils/format';
import { startVoiceRecording } from '../../../utils/voiceRecorder';
import LinkifiedText from '../../ui/LinkifiedText';

const TEMPLATES_STORAGE_KEY = 'lml_whatsapp_quick_templates_v1';

const DEFAULT_TEMPLATES = [
  {
    id: 'welcome',
    title: 'Welcome & Free Call Link',
    text: 'Vanakkam! Thanks for reaching out to Loga ML. Happy to discuss your website project — book a free Google Meet slot anytime at https://book.loganathanm.in/book or share your requirements here!',
  },
  {
    id: 'quote',
    title: 'Package & Pricing Summary',
    text: 'We have transparent fixed-price web packages starting from ₹599 (Starter) up to Custom Full-Stack Platforms. View packages and delivery timelines: https://book.loganathanm.in/packages',
  },
  {
    id: 'advance',
    title: 'Pending Advance Reminder',
    text: 'Hi! Friendly reminder from Loga ML regarding your pending website order payment. You can complete checkout securely anytime from your Dashboard → Orders.',
  },
  {
    id: 'milestone',
    title: 'Staging / Preview Ready',
    text: 'Great news! A new milestone update for your website is ready for review. Please check your Project Tracking workspace in Loga ML Dashboard and share feedback or revision notes.',
  },
  {
    id: 'feedback',
    title: 'Client Feedback & Rating',
    text: 'Thank you for launching your project with Loga ML! Would love a quick verified rating & review from your Project Tracking page — it takes 30 seconds and helps our studio grow.',
  },
];

function cleanWaPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function AdminCommunicationPanel({
  bookings = [],
  orders = [],
  inquiries = [],
  onOpenBookings,
  onOpenReviews,
  canManage = true,
}) {
  const { firebaseUser, getToken } = useAuth();
  const siteSettings = useSettings('site');
  const [subTab, setSubTab] = useState('inbox'); // 'inbox' | 'templates' | 'timeline' | 'feedback'

  const [threads, setThreads] = useState([]);
  const [selectedThreadId, setSelectedThreadId] = useState('');
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const endRef = useRef(null);

  const [templates, setTemplates] = useState(() => {
    try {
      const saved = localStorage.getItem(TEMPLATES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_TEMPLATES;
  });
  const [newTplTitle, setNewTplTitle] = useState('');
  const [newTplText, setNewTplText] = useState('');
  const [timelineSearch, setTimelineSearch] = useState('');

  // Realtime listener + initial API fetch on chatThreads
  useEffect(() => {
    let active = true;
    getToken()
      .then((t) => fetchAdminChatThreads(t))
      .then((res) => {
        if (!active || !Array.isArray(res?.data)) return;
        setThreads(res.data);
        setSelectedThreadId((prev) => prev || res.data[0]?.id || '');
      })
      .catch(() => { });

    const q = query(collection(db, 'chatThreads'), orderBy('updatedAt', 'desc'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setThreads(items);
        setSelectedThreadId((prev) =>
          prev && items.some((t) => t.id === prev) ? prev : items[0]?.id || ''
        );
      },
      () => {
        // fallback already loaded from API
      }
    );
    return () => {
      active = false;
      unsub();
    };
  }, [getToken]);

  // Realtime messages in selected thread
  useEffect(() => {
    if (!selectedThreadId) {
      setMessages([]);
      return undefined;
    }
    const q = query(
      collection(db, 'chatThreads', selectedThreadId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(80)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => { }
    );
    return () => unsub();
  }, [selectedThreadId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedThreadId]);

  useEffect(() => {
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
    } catch {
      // ignore
    }
  }, [templates]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) || null,
    [threads, selectedThreadId]
  );

  const handleSendReply = async (e, overrideAudioUrl = '') => {
    if (e) e.preventDefault();
    if (!selectedThreadId) return;
    const text = overrideAudioUrl ? '' : replyText.trim();
    if (!text && !overrideAudioUrl) return;

    setSending(true);
    try {
      const token = await getToken();
      await replyAdminChatThreadApi(
        selectedThreadId,
        { text, audioUrl: overrideAudioUrl || '' },
        token
      );
      if (!overrideAudioUrl) setReplyText('');
      toast.success(overrideAudioUrl ? 'Voice note sent!' : 'Reply sent!');
    } catch (err) {
      toast.error(err.message || 'Could not send reply.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleVoiceRecord = async () => {
    if (!selectedThreadId || !firebaseUser) return;
    if (recording) {
      try {
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);
        const clip = await recorderRef.current?.stop();
        recorderRef.current = null;
        if (clip?.dataUrl) {
          await handleSendReply(null, clip.dataUrl);
        }
      } catch (err) {
        toast.error(err.message || 'Could not attach voice note.');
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
            await handleSendReply(null, clip.dataUrl);
          }
        },
      });
      recorderRef.current = ctrl;
      setRecordSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      toast.error(err.message || 'Microphone access denied.');
    }
  };

  const handleUseTemplateInChat = (text) => {
    setReplyText(text);
    setSubTab('inbox');
    toast.success('Template loaded into chat composer.');
  };

  const handleCopyText = async (text, label = 'Copied!') => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error('Copy failed.');
    }
  };

  const handleAddTemplate = (e) => {
    e.preventDefault();
    if (!newTplTitle.trim() || !newTplText.trim()) return;
    setTemplates((prev) => [
      { id: `tpl-${Date.now()}`, title: newTplTitle.trim(), text: newTplText.trim() },
      ...prev,
    ]);
    setNewTplTitle('');
    setNewTplText('');
    toast.success('WhatsApp quick reply template added.');
  };

  // Unified timeline across threads, bookings, orders & inquiries
  const timelineEvents = useMemo(() => {
    const events = [];
    threads.forEach((t) =>
      events.push({
        id: `chat-${t.id}`,
        kind: 'Live Chat',
        name: t.customerName || 'Visitor',
        contact: t.customerPhone || t.customerEmail || '',
        summary: t.lastMessage || 'Chat started',
        ts: t.updatedAt?._seconds ? t.updatedAt._seconds * 1000 : Date.parse(t.updatedAt || '') || 0,
        badge: 'bg-blue-50 text-blue-700',
        onOpen: () => {
          setSelectedThreadId(t.id);
          setSubTab('inbox');
        },
      })
    );
    inquiries.forEach((inq) =>
      events.push({
        id: `inq-${inq.id}`,
        kind: 'Enquiry',
        name: inq.name || 'Visitor',
        contact: inq.phone || inq.email || '',
        summary: inq.message || '',
        ts: Date.parse(inq.createdAt || '') || (inq.createdAt?._seconds ? inq.createdAt._seconds * 1000 : 0),
        badge: 'bg-purple-50 text-purple-700',
      })
    );
    bookings.forEach((b) =>
      events.push({
        id: `bk-${b.id}`,
        kind: 'Meeting / Call',
        name: b.name || 'Client',
        contact: b.phone || b.email || '',
        summary: `${b.websiteType || 'Consultation'} (${b.date || ''} ${b.slot || ''}) • Status: ${b.status}`,
        ts: Date.parse(b.createdAt || '') || 0,
        badge: 'bg-emerald-50 text-emerald-700',
      })
    );
    orders.forEach((o) =>
      events.push({
        id: `ord-${o.id}`,
        kind: 'Order',
        name: o.customerName || 'Client',
        contact: o.customerPhone || o.customerEmail || '',
        summary: `${o.packageName || 'Package'} — ${formatINR(o.amountPaise ?? (o.amountInr ? o.amountInr * 100 : 0))} (${o.paymentStatus || o.status || 'pending'})`,
        ts: Date.parse(o.createdAt || '') || 0,
        badge: 'bg-amber-50 text-amber-800',
      })
    );

    const needle = timelineSearch.trim().toLowerCase();
    return events
      .filter((ev) =>
        !needle
          ? true
          : [ev.name, ev.contact, ev.summary, ev.kind].some((v) =>
            String(v || '').toLowerCase().includes(needle)
          )
      )
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 80);
  }, [threads, inquiries, bookings, orders, timelineSearch]);

  const unreadTotal = threads.reduce((sum, t) => sum + Number(t.unreadForAdmin || 0), 0);

  return (
    <div className="w-full min-w-0 max-w-full space-y-3.5 sm:space-y-5 overflow-x-hidden">
      {/* Header + Segmented Pill Navigation */}
      <div className="w-full min-w-0 rounded-2xl border border-blue-200/80 bg-white p-3.5 sm:p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-heading text-sm sm:text-lg font-bold text-slate-900 truncate">
              Client Communication Hub
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              Live Chat, Voice Notes, WhatsApp Replies &amp; Timeline
            </p>
          </div>
          {unreadTotal > 0 && (
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {unreadTotal} New
            </span>
          )}
        </div>

        <div className="flex w-full min-w-0 items-center gap-1 overflow-x-auto no-scrollbar rounded-2xl bg-slate-100/90 p-1">
          {[
            { id: 'inbox', label: `Live Chat${unreadTotal > 0 ? ` (${unreadTotal})` : ''}` },
            { id: 'templates', label: 'Quick Replies' },
            { id: 'timeline', label: 'Timeline' },
            { id: 'feedback', label: 'Meet & Feedback' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[34px] shrink-0 rounded-xl px-3 py-1 text-[11px] sm:text-xs font-semibold transition-all active:scale-95 ${
                subTab === tab.id
                  ? 'bg-white text-blue-700 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. LIVE CHAT INBOX + VOICE */}
      {subTab === 'inbox' && (
        <div className="grid w-full min-w-0 gap-3.5 lg:gap-5 lg:grid-cols-[300px,minmax(0,1fr)]">
          {/* Mobile Horizontal Customer Thread Switcher */}
          <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-blue-200/80 bg-white p-3 shadow-card lg:hidden">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Customer Threads ({threads.length})
              </p>
              {selectedThread && (
                <span className="truncate max-w-[140px] rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                  Active: {selectedThread.customerName || 'Visitor'}
                </span>
              )}
            </div>
            {threads.length === 0 ? (
              <p className="py-2 text-xs text-slate-500">No live chat conversations yet.</p>
            ) : (
              <div className="flex w-full min-w-0 gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {threads.map((t) => {
                  const active = t.id === selectedThreadId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedThreadId(t.id)}
                      className={`flex shrink-0 items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-all active:scale-95 ${
                        active
                          ? 'border-blue-600 bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm'
                          : 'border-slate-200/90 bg-slate-50/90 text-slate-800 hover:bg-blue-50/50'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          active ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {(t.customerName || 'V').slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0 max-w-[120px]">
                        <p className="truncate text-xs font-bold leading-tight">
                          {t.customerName || 'Visitor'}
                        </p>
                        <p
                          className={`mt-0.5 truncate text-[10px] ${
                            active ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {t.lastMessage || t.customerPhone || 'Open chat'}
                        </p>
                      </div>
                      {Number(t.unreadForAdmin || 0) > 0 && (
                        <span className="shrink-0 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
                          {t.unreadForAdmin}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop Thread List */}
          <div className="hidden lg:flex min-w-0 rounded-2xl border border-blue-200 bg-white overflow-hidden shadow-card flex-col h-[580px]">
            <div className="border-b border-blue-100 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Customer Threads ({threads.length})</span>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-blue-50">
              {threads.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  No live chat conversations yet. Visitor messages from the 24/7 Chatbot appear here automatically.
                </p>
              ) : (
                threads.map((t) => {
                  const active = t.id === selectedThreadId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedThreadId(t.id)}
                      className={`w-full text-left px-4 py-3 transition-colors ${active ? 'bg-blue-50' : 'hover:bg-slate-50'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-heading text-xs font-bold text-slate-900 truncate">
                          {t.customerName || 'Website Visitor'}
                        </p>
                        {Number(t.unreadForAdmin || 0) > 0 && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            {t.unreadForAdmin}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {t.customerPhone || t.customerEmail || t.id}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-1">{t.lastMessage}</p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Conversation (Native App Chat Canvas) */}
          <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-card flex flex-col h-[calc(100dvh-295px)] min-h-[430px] max-h-[600px] lg:h-[580px]">
            {selectedThread ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-3.5 py-2.5 sm:px-4 sm:py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-sm">
                      {(selectedThread.customerName || 'V').slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {selectedThread.customerName || 'Visitor'}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                        {selectedThread.customerPhone || selectedThread.customerEmail || selectedThread.id}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {cleanWaPhone(selectedThread.customerPhone) && (
                      <a
                        href={`https://wa.me/${cleanWaPhone(selectedThread.customerPhone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-600 px-2.5 sm:px-3 text-[11px] font-semibold text-white shadow-sm hover:bg-emerald-700"
                      >
                        <MessageCircle size={13} />
                        <span className="hidden sm:inline">WhatsApp</span>
                      </a>
                    )}
                    {onOpenBookings && (
                      <button
                        type="button"
                        onClick={onOpenBookings}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 sm:px-3 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        <Calendar size={13} />
                        <span>Meetings</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Messages Canvas */}
                <div className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-gradient-to-b from-slate-50/90 via-blue-50/25 to-slate-50/90 px-3 py-3.5 sm:p-4 space-y-3">
                  {messages.map((m) => {
                    const isAdminMsg = m.senderRole === 'admin';
                    return (
                      <div
                        key={m.id}
                        className={`flex min-w-0 flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                      >
                        <span className="px-1 text-[10px] font-medium text-slate-400 mb-1">
                          {m.senderName || (isAdminMsg ? 'Admin' : 'Client')} •{' '}
                          {m.createdAt ? formatIST(m.createdAt) : 'Now'}
                        </span>
                        <div
                          className={`min-w-0 max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                            isAdminMsg
                              ? 'rounded-br-sm bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm'
                              : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                          }`}
                        >
                          {m.text && <LinkifiedText text={m.text} onBlueBubble={isAdminMsg} />}
                          {m.audioUrl && (
                            <audio
                              controls
                              src={m.audioUrl}
                              className="mt-1.5 h-9 w-full max-w-[230px]"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                {/* Quick template bar + Native App Pill Composer */}
                <div className="w-full min-w-0 border-t border-slate-100 bg-white px-2.5 pt-2 pb-2.5 sm:p-3 space-y-2">
                  <div className="flex w-full min-w-0 items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                    {templates.slice(0, 4).map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setReplyText(tpl.text)}
                        className="shrink-0 rounded-full border border-blue-200/80 bg-blue-50/70 px-2.5 py-1 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 active:scale-95"
                      >
                        + {tpl.title}
                      </button>
                    ))}
                  </div>

                  {canManage && (
                    <form
                      onSubmit={handleSendReply}
                      className="flex w-full min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/90 p-1 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15"
                    >
                      <button
                        type="button"
                        onClick={handleToggleVoiceRecord}
                        title={recording ? 'Stop & send voice note' : 'Record voice note (max 20s)'}
                        className={`flex h-9 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors ${
                          recording
                            ? 'bg-red-600 text-white animate-pulse'
                            : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600'
                        }`}
                      >
                        {recording ? <Square size={14} /> : <Mic size={16} />}
                        {recording && <span>{recordSeconds}s</span>}
                      </button>
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Reply or tap mic for voice note..."
                        className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending || !replyText.trim()}
                        aria-label="Send message"
                        className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-blue-600 px-3.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-45"
                      >
                        <Send size={14} />
                        <span className="hidden sm:inline">Send</span>
                      </button>
                    </form>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-xs text-slate-500 text-center">
                Select a customer conversation to view messages and send text or voice replies.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. WHATSAPP QUICK REPLY TEMPLATES */}
      {subTab === 'templates' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <form
            onSubmit={handleAddTemplate}
            className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3 h-fit"
          >
            <h3 className="font-heading text-sm font-bold text-slate-900">Add Quick Reply Template</h3>
            <input
              type="text"
              required
              placeholder="Template title (e.g. Discount Reminder)"
              value={newTplTitle}
              onChange={(e) => setNewTplTitle(e.target.value)}
              className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
            />
            <textarea
              rows={4}
              required
              placeholder="Write your WhatsApp / Live Chat quick reply message..."
              value={newTplText}
              onChange={(e) => setNewTplText(e.target.value)}
              className="w-full rounded-btn border border-blue-200 bg-slate-50 p-3 text-xs text-slate-900"
            />
            <button type="submit" className="btn-gold w-full justify-center text-xs gap-1.5">
              <Plus size={14} /> Save Template
            </button>
          </form>

          <div className="lg:col-span-2 grid gap-3 sm:grid-cols-2">
            {templates.map((tpl) => {
              const waHref = `https://wa.me/${cleanWaPhone(
                siteSettings?.contact?.whatsapp || '916380169648'
              )}?text=${encodeURIComponent(tpl.text)}`;
              return (
                <div
                  key={tpl.id}
                  className="rounded-card border border-blue-200 bg-white p-4 shadow-card flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-heading text-xs font-bold text-slate-900">{tpl.title}</h4>
                      <button
                        type="button"
                        onClick={() => setTemplates((prev) => prev.filter((x) => x.id !== tpl.id))}
                        className="text-red-500 hover:opacity-75"
                        aria-label={`Delete ${tpl.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed break-words [overflow-wrap:anywhere]">{tpl.text}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 border-t border-blue-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => handleUseTemplateInChat(tpl.text)}
                      className="rounded-btn bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                    >
                      Use in Live Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText(tpl.text, 'Template copied!')}
                      className="inline-flex items-center gap-1 rounded-btn border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-50"
                    >
                      <Copy size={11} /> Copy
                    </button>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-btn bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <ExternalLink size={11} /> WhatsApp
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. UNIFIED COMMUNICATION TIMELINE */}
      {subTab === 'timeline' && (
        <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-heading text-sm font-bold text-slate-900">
                Full Communication Timeline
              </h3>
              <p className="text-xs text-slate-500">
                Combined chronological history across Live Chat, Contact Enquiries, Google Meet Bookings, and Orders.
              </p>
            </div>
            <input
              type="search"
              placeholder="Filter by client name, phone, or keyword..."
              value={timelineSearch}
              onChange={(e) => setTimelineSearch(e.target.value)}
              className="w-full sm:w-64 rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
            />
          </div>

          <div className="space-y-2.5">
            {timelineEvents.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No communication events match your search.</p>
            ) : (
              timelineEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-slate-50/70 p-3.5 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ev.badge}`}>
                        {ev.kind}
                      </span>
                      <span className="font-heading font-bold text-slate-900">{ev.name}</span>
                      {ev.contact && <span className="text-slate-500">{ev.contact}</span>}
                    </div>
                    <p className="text-slate-600 break-words [overflow-wrap:anywhere]">{ev.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <Clock size={12} />
                    <span>{ev.ts ? formatIST(new Date(ev.ts)) : 'Recent'}</span>
                    {ev.onOpen && (
                      <button
                        type="button"
                        onClick={ev.onOpen}
                        className="ml-2 rounded-btn border border-blue-200 bg-white px-2.5 py-1 font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        Reply
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 4. CLIENT FEEDBACK & MEETING SCHEDULER */}
      {subTab === 'feedback' && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-blue-700">
              <Star size={18} />
              <h3 className="font-heading text-sm font-bold text-slate-900">
                Client Feedback Collection Form
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Send clients directly to their verified project feedback page or open Reviews moderation to approve incoming ratings onto the public site.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopyText(
                    `${window.location.origin}/dashboard`,
                    'Customer feedback dashboard link copied!'
                  )
                }
                className="btn-gold text-xs gap-1.5"
              >
                <Copy size={13} /> Copy Client Portal Link
              </button>
              {onOpenReviews && (
                <button
                  type="button"
                  onClick={onOpenReviews}
                  className="btn-gold-outline text-xs gap-1.5"
                >
                  Manage Client Reviews
                </button>
              )}
            </div>
          </div>

          <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-blue-700">
              <Calendar size={18} />
              <h3 className="font-heading text-sm font-bold text-slate-900">
                Google Meet &amp; Consultation Scheduler
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Share your live consultation booking page with clients or manage weekly time slots &amp; Google Meet links from Bookings &amp; Slots.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopyText(
                    `${window.location.origin}/book`,
                    'Consultation booking link copied!'
                  )
                }
                className="btn-gold text-xs gap-1.5"
              >
                <Copy size={13} /> Copy /book Scheduling Link
              </button>
              {onOpenBookings && (
                <button
                  type="button"
                  onClick={onOpenBookings}
                  className="btn-gold-outline text-xs gap-1.5"
                >
                  Open Bookings &amp; Slots
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
