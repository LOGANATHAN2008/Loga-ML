import { addDoc, collection, limit, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { Mic, Send, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useFirestore';
import { formatIST } from '../../utils/format';
import { startVoiceRecording } from '../../utils/voiceRecorder';
import LinkifiedText from './LinkifiedText';

export default function ProjectChat({ projectId, theme = 'light' }) {
  const isDark = theme === 'dark';
  const { firebaseUser, profile } = useAuth();
  const [messageLimit, setMessageLimit] = useState(50);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const endRef = useRef(null);

  const { items: messages, loading } = useCollection(
    () =>
      projectId
        ? query(
          collection(db, 'projects', projectId, 'messages'),
          orderBy('createdAt', 'asc'),
          limit(messageLimit)
        )
        : null,
    [projectId, messageLimit]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const postVoiceNote = async (audioUrl) => {
    if (!audioUrl || !firebaseUser) return;
    setSending(true);
    try {
      await addDoc(collection(db, 'projects', projectId, 'messages'), {
        senderId: firebaseUser.uid,
        senderName: profile?.name || firebaseUser.displayName || firebaseUser.email,
        body: 'Voice note',
        audioUrl,
        createdAt: serverTimestamp(),
      });
      toast.success('Voice message sent!');
    } catch (err) {
      toast.error(err.message || 'Unable to send voice note.');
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
        if (clip?.dataUrl) await postVoiceNote(clip.dataUrl);
      } catch (err) {
        toast.error(err.message || 'Voice recording error.');
      }
      return;
    }

    try {
      const ctrl = await startVoiceRecording({
        maxSeconds: 20,
        onAutoStop: async (clip) => {
          if (timerRef.current) clearInterval(timerRef.current);
          setRecording(false);
          if (clip?.dataUrl) await postVoiceNote(clip.dataUrl);
        },
      });
      recorderRef.current = ctrl;
      setRecordSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch (err) {
      toast.error(err.message || 'Microphone access denied.');
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text || !firebaseUser) return;

    setSending(true);
    try {
      await addDoc(collection(db, 'projects', projectId, 'messages'), {
        senderId: firebaseUser.uid,
        senderName: profile?.name || firebaseUser.displayName || firebaseUser.email,
        body: text,
        createdAt: serverTimestamp(),
      });
      setBody('');
    } catch (err) {
      toast.error(err.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className={`rounded-card border p-5 flex flex-col h-[420px] ${
        isDark
          ? 'dev-card border-slate-800 text-slate-100'
          : 'border-blue-200 bg-white shadow-card text-slate-900'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b pb-3 mb-3 ${
          isDark ? 'border-slate-800' : 'border-blue-100'
        }`}
      >
        <h3
          className={`font-heading text-base font-semibold ${
            isDark ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          Project Chat
        </h3>
        {messages.length >= messageLimit && (
          <button
            type="button"
            onClick={() => setMessageLimit((n) => n + 50)}
            className={`text-xs font-medium hover:underline ${
              isDark ? 'text-cyan-400' : 'text-blue-600'
            }`}
          >
            Load older
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {loading ? (
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Loading messages...
          </p>
        ) : messages.length === 0 ? (
          <p className={`py-10 text-center text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            No messages yet. Say hello to start collaborating!
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === firebaseUser?.uid;
            return (
              <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <span className={`text-[11px] mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {msg.senderName} • {msg.createdAt ? formatIST(msg.createdAt) : 'Sending...'}
                </span>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    isDark
                      ? isMine
                        ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-semibold'
                        : 'border border-slate-700 bg-slate-900/90 text-slate-100'
                      : isMine
                        ? 'bg-blue-600 text-white font-medium'
                        : 'border border-blue-100 bg-blue-50 text-slate-900'
                  }`}
                >
                  {msg.body && (
                    <LinkifiedText text={msg.body} onBlueBubble={!isDark && isMine} />
                  )}
                  {msg.audioUrl && (
                    <audio controls src={msg.audioUrl} className="mt-1 h-8 max-w-[220px]" />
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
        className={`mt-3 flex gap-2 border-t pt-3 ${
          isDark ? 'border-slate-800' : 'border-blue-100'
        }`}
      >
        <button
          type="button"
          onClick={handleToggleVoice}
          title={recording ? 'Stop & send voice note' : 'Record voice message'}
          className={`flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-btn px-3 text-xs font-semibold ${
            recording
              ? 'bg-red-600 text-white animate-pulse'
              : isDark
                ? 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/60 hover:bg-slate-800'
                : 'border border-blue-200 bg-slate-50 text-slate-700 hover:bg-blue-50'
          }`}
        >
          {recording ? <Square size={14} /> : <Mic size={16} />}
          {recording && <span>{recordSeconds}s</span>}
        </button>
        <label htmlFor="project-chat-input" className="sr-only">
          Type a message
        </label>
        <input
          id="project-chat-input"
          type="text"
          maxLength={2000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message..."
          className={`min-h-[44px] flex-1 rounded-btn border px-4 text-sm focus:outline-none ${
            isDark
              ? 'border-slate-700 bg-slate-900/90 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
              : 'border-blue-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white'
          }`}
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          aria-label="Send message"
          className={`${isDark ? 'dev-btn-primary rounded-btn' : 'btn-gold'} inline-flex items-center justify-center min-h-[44px] px-4 disabled:opacity-50`}
        >
          <Send size={17} />
        </button>
      </form>
    </div>
  );
}
