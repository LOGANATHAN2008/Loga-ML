import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  CheckCheck,
  ExternalLink,
  FileText,
  Headphones,
  MessageCircle,
  Mic,
  RotateCcw,
  Send,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { db } from '../../config/firebase';
import { getWhatsAppUrl, SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { getChatbotReply, QUICK_REPLIES } from '../../data/chatbotKnowledge';
import { fetchPublicChatMessages, sendPublicChatMessage } from '../../services/api';
import { formatIST } from '../../utils/format';
import { startVoiceRecording } from '../../utils/voiceRecorder';
import { BrandMark } from './BrandLogo';
import LinkifiedText from './LinkifiedText';

const STORAGE_KEY = 'loga_ml_chatbot_v1';
const LIVE_THREAD_STORAGE_KEY = 'loga_ml_live_thread_v1';

function getOrCreateVisitorThreadId() {
  try {
    const existing = localStorage.getItem(LIVE_THREAD_STORAGE_KEY);
    if (existing) return existing;
    const created = `anon_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(LIVE_THREAD_STORAGE_KEY, created);
    return created;
  } catch {
    return `anon_${Date.now()}`;
  }
}

function formatNowIst() {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialMessages() {
  return [
    {
      id: 'welcome',
      sender: 'bot',
      time: formatNowIst(),
      text: `Hi! 👋 Welcome to **${SITE.brand}**.\n\nAsk me anything 24/7 — pricing, services, coupons, booking a free Google Meet call, or tap WhatsApp anytime!`,
      actions: [
        { label: 'View Packages', to: '/packages' },
        { label: 'Book Free Call', to: '/book' },
      ],
    },
  ];
}

function renderFormattedText(text) {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={lineIdx} className="block min-h-[1em]">
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} className="font-semibold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </span>
    );
  });
}

export default function SupportChatbot() {
  const { firebaseUser, profile, getToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('bot'); // 'bot' | 'live'
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return createInitialMessages();
  });

  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [liveMessages, setLiveMessages] = useState([]);
  const [liveSending, setLiveSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorderRef = useRef(null);
  const recordTimerRef = useRef(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const threadId = firebaseUser?.uid || getOrCreateVisitorThreadId();

  useEffect(() => {
    if (!open || mode !== 'live') return undefined;
    let active = true;

    const pullMessages = () => {
      fetchPublicChatMessages(threadId)
        .then((res) => {
          if (active && Array.isArray(res?.data)) {
            setLiveMessages(res.data);
          }
        })
        .catch(() => {});
    };

    pullMessages();
    const interval = window.setInterval(pullMessages, 5000);

    let unsub = () => {};
    if (firebaseUser?.uid === threadId) {
      unsub = onSnapshot(
        query(
          collection(db, 'chatThreads', threadId, 'messages'),
          orderBy('createdAt', 'asc'),
          limit(50)
        ),
        (snap) => {
          if (active) setLiveMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        () => {}
      );
    }

    return () => {
      active = false;
      window.clearInterval(interval);
      unsub();
    };
  }, [open, mode, threadId, firebaseUser?.uid]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open, messages.length, typing]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendLiveMessage = async (rawText, audioUrl = '') => {
    const text = audioUrl ? '' : (rawText ?? input).trim();
    if ((!text && !audioUrl) || liveSending) return;

    setLiveSending(true);
    try {
      const token = firebaseUser ? await getToken().catch(() => null) : null;
      const res = await sendPublicChatMessage(
        {
          threadId,
          text,
          audioUrl,
          senderName: profile?.name || firebaseUser?.displayName || visitorName.trim() || 'Website Visitor',
          senderEmail: firebaseUser?.email || '',
          senderPhone: visitorPhone.trim(),
        },
        token
      );
      if (!audioUrl && rawText === undefined) setInput('');
      if (res?.data) {
        setLiveMessages((prev) =>
          prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]
        );
      }
    } catch (err) {
      toast.error(err.message || 'Unable to send message to support.');
    } finally {
      setLiveSending(false);
    }
  };

  const handleToggleVoice = async () => {
    if (mode !== 'live') setMode('live');
    if (recording) {
      try {
        if (recordTimerRef.current) clearInterval(recordTimerRef.current);
        setRecording(false);
        const clip = await recorderRef.current?.stop();
        recorderRef.current = null;
        if (clip?.dataUrl) {
          await sendLiveMessage('', clip.dataUrl);
          toast.success('Voice message sent to Admin!');
        }
      } catch (err) {
        toast.error(err.message || 'Voice note error.');
      }
      return;
    }

    try {
      const ctrl = await startVoiceRecording({
        maxSeconds: 20,
        onAutoStop: async (clip) => {
          if (recordTimerRef.current) clearInterval(recordTimerRef.current);
          setRecording(false);
          if (clip?.dataUrl) {
            await sendLiveMessage('', clip.dataUrl);
            toast.success('Voice message sent to Admin!');
          }
        },
      });
      recorderRef.current = ctrl;
      setRecordSeconds(0);
      setRecording(true);
      recordTimerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch (err) {
      toast.error(err.message || 'Microphone access denied.');
    }
  };

  const sendMessage = (rawText) => {
    if (mode === 'live') {
      sendLiveMessage(rawText);
      return;
    }
    const text = (rawText ?? input).trim();
    if (!text || typing) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      time: formatNowIst(),
      text,
      actions: [],
    };

    setMessages((prev) => [...prev, userMsg]);
    if (rawText === undefined) setInput('');
    setTyping(true);

    setTimeout(() => {
      const reply = getChatbotReply(text);
      const botMsg = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        time: formatNowIst(),
        text: reply.text,
        actions: reply.actions,
      };
      setMessages((prev) => [...prev, botMsg]);
      setTyping(false);
    }, 380);
  };

  const handleReset = () => {
    const fresh = createInitialMessages();
    setMessages(fresh);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <>
      {/* Chat Window */}
      {open && (
        <section
          aria-label="Loga ML 24/7 Support Chatbot"
          className="fixed bottom-20 left-3 right-3 sm:left-auto sm:right-5 z-50 flex h-[74vh] max-h-[540px] sm:w-[390px] flex-col overflow-hidden rounded-card border border-blue-200 bg-white shadow-[0_20px_50px_rgba(37,99,235,0.22)]"
        >
          {/* WhatsApp-style Royal Blue Header */}
          <header className="flex items-center justify-between gap-3 bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700 px-4 py-3 text-white">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#071022] p-1.5 ring-2 ring-white/40">
                <BrandMark className="h-full w-full" />
                <span
                  className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-blue-700"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-heading text-sm font-bold text-white truncate">
                  {SITE.brand} 24/7 Assistant
                </h2>
                <p className="text-[11px] text-blue-100 truncate">
                  Online 24/7 • Instant answers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMode((m) => (m === 'bot' ? 'live' : 'bot'))}
                title={mode === 'bot' ? 'Switch to Live Admin Chat & Voice' : 'Switch to 24/7 FAQ Bot'}
                className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                  mode === 'live'
                    ? 'bg-white text-blue-700'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <Headphones size={13} />
                <span>{mode === 'live' ? 'Live Admin' : 'FAQ Bot'}</span>
              </button>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Switch to WhatsApp"
                title="Open WhatsApp Chat"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
              >
                <MessageCircle size={15} />
              </a>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset chat"
                title="Restart conversation"
                className="flex h-8 w-8 items-center justify-center rounded-full text-blue-100 hover:bg-white/15 hover:text-white"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="flex h-8 w-8 items-center justify-center rounded-full text-blue-100 hover:bg-white/15 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          {/* Guest Contact Bar in Live Admin Mode */}
          {mode === 'live' && !firebaseUser && (
            <div className="grid grid-cols-2 gap-1.5 border-b border-blue-100 bg-blue-50/60 px-3 py-2">
              <input
                type="text"
                placeholder="Your name (optional)"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <input
                type="tel"
                placeholder="Phone / WhatsApp"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          )}

          {/* Messages Area (WhatsApp-style soft blue canvas) */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-b from-blue-50/60 to-slate-50 p-3.5 space-y-3">
            {mode === 'live' ? (
              liveMessages.length === 0 ? (
                <div className="rounded-2xl border border-blue-100 bg-white p-3.5 text-xs text-slate-600 shadow-sm">
                  <p className="font-semibold text-slate-900">Direct Live Chat with Loga ML Admin</p>
                  <p className="mt-1">
                    Send a message or tap the microphone button below to send a voice note directly to Loganathan M&apos;s Admin Inbox!
                  </p>
                </div>
              ) : (
                liveMessages.map((m) => {
                  const isAdminMsg = m.senderRole === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isAdminMsg ? 'items-start' : 'items-end'}`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5">
                        {isAdminMsg ? 'Loga ML Team' : m.senderName || 'You'} •{' '}
                        {m.createdAt ? formatIST(m.createdAt) : 'Now'}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] shadow-sm ${
                          isAdminMsg
                            ? 'rounded-tl-sm border border-blue-100 bg-white text-slate-700'
                            : 'rounded-tr-sm bg-blue-600 text-white'
                        }`}
                      >
                        {m.text && <LinkifiedText text={m.text} onBlueBubble={!isAdminMsg} />}
                        {m.audioUrl && (
                          <audio controls src={m.audioUrl} className="mt-1.5 h-8 max-w-[210px]" />
                        )}
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm ${
                      isUser
                        ? 'rounded-tr-sm bg-blue-600 text-white'
                        : 'rounded-tl-sm border border-blue-100 bg-white text-slate-700'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    ) : (
                      <div className="space-y-0.5 break-words">{renderFormattedText(msg.text)}</div>
                    )}

                    {/* Action buttons inside bot bubble */}
                    {!isUser && msg.actions?.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-blue-100 pt-2">
                        {msg.actions.map((act) =>
                          act.external ? (
                            <a
                              key={act.label}
                              href={act.external}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                                act.kind === 'pdf'
                                  ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {act.kind === 'pdf' ? (
                                <FileText size={12} />
                              ) : (
                                <MessageCircle size={12} />
                              )}
                              <span>{act.label}</span>
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <Link
                              key={act.label}
                              to={act.to}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              {act.label} →
                            </Link>
                          )
                        )}
                      </div>
                    )}

                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                        isUser ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      <span>{msg.time}</span>
                      {isUser && <CheckCheck size={12} aria-hidden="true" />}
                    </div>
                  </div>
                </div>
              );
            })
            )}

            {typing && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-tl-sm border border-blue-100 bg-white px-4 py-2.5 shadow-sm">
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500" />
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Reply Chips */}
          {mode === 'bot' && (
            <div className="no-scrollbar flex flex-wrap gap-1.5 bg-white px-3 pt-2.5 pb-1">
              {QUICK_REPLIES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendMessage(chip)}
                  className="rounded-full border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:border-blue-500 hover:bg-blue-100 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 bg-white p-2.5 border-t border-blue-100"
          >
            <button
              type="button"
              onClick={handleToggleVoice}
              title={recording ? 'Stop & send voice message' : 'Send voice message to admin'}
              className={`flex h-10 shrink-0 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors ${
                recording
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'border border-blue-200 bg-slate-50 text-slate-700 hover:bg-blue-50'
              }`}
            >
              {recording ? <Square size={13} /> : <Mic size={16} />}
              {recording && <span>{recordSeconds}s</span>}
            </button>
            <label htmlFor="chatbot-input" className="sr-only">
              Ask a question
            </label>
            <input
              ref={inputRef}
              id="chatbot-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'live'
                  ? 'Message admin directly...'
                  : 'Type a message (English / Tanglish)...'
              }
              className="min-h-[42px] flex-1 rounded-full border border-blue-200 bg-slate-50 px-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || typing || liveSending}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button (WhatsApp + 24/7 Chatbot style) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close 24/7 chat assistant' : 'Open 24/7 chat assistant'}
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2.5 rounded-full border border-blue-400 bg-gradient-to-r from-blue-600 to-blue-700 px-4 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.35)] transition-transform duration-200 hover:-translate-y-0.5 hover:brightness-105"
      >
        <span className="relative flex items-center justify-center">
          {open ? <X size={20} /> : <MessageCircle size={20} />}
          {!open && (
            <span
              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-blue-600"
              aria-hidden="true"
            />
          )}
        </span>
        <span className="hidden sm:inline">{open ? 'Close Chat' : '24/7 Chat'}</span>
      </button>
    </>
  );
}
