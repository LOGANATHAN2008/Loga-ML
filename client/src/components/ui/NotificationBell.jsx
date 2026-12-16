import { Bell, Check, CheckCheck, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../hooks/useFirestore';
import { formatIST } from '../../utils/format';

export default function NotificationBell({ theme = 'light' }) {
  const isDark = theme === 'dark';
  const { firebaseUser, role } = useAuth();
  const {
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    deleteNotification,
    clearAllNotifications,
  } = useNotifications(firebaseUser?.uid);
  const [open, setOpen] = useState(false);
  const [viewAllOpen, setViewAllOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (!firebaseUser) return null;

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      await markRead(item.id).catch(() => {});
    }
    setOpen(false);
    setViewAllOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className={`relative flex h-10 w-10 items-center justify-center rounded-btn border transition-colors ${
          isDark
            ? 'border-slate-700 bg-slate-900/90 text-cyan-400 hover:border-cyan-500/60 hover:bg-slate-800'
            : 'border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50'
        }`}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            className={`absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
              isDark ? 'bg-cyan-500 text-slate-950' : 'bg-blue-600 text-white'
            }`}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute right-0 mt-2 w-80 sm:w-96 rounded-card border p-4 shadow-xl z-50 ${
            isDark
              ? 'border-slate-700 bg-[#0D1322] text-slate-100'
              : 'border-blue-200 bg-white text-slate-900'
          }`}
        >
          <div
            className={`mb-3 flex items-center justify-between border-b pb-2.5 ${
              isDark ? 'border-slate-800' : 'border-blue-100'
            }`}
          >
            <span
              className={`font-heading text-sm font-semibold ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              Notifications ({unreadCount} unread)
            </span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllRead()}
                  className={`inline-flex items-center gap-1 text-xs font-medium hover:underline ${
                    isDark ? 'text-cyan-400' : 'text-blue-600'
                  }`}
                >
                  <CheckCheck size={14} />
                  <span>Mark all</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (role === 'admin') {
                    navigate('/admin?tab=notifications');
                  } else {
                    setViewAllOpen(true);
                  }
                }}
                className={`text-xs font-medium ${
                  isDark
                    ? 'text-slate-400 hover:text-cyan-400'
                    : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                View all
              </button>
            </div>
          </div>

          {notifications.length === 0 ? (
            <p className={`py-6 text-center text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              You are all caught up.
            </p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {notifications.slice(0, 10).map((item) => (
                <li
                  key={item.id}
                  className={`flex items-start gap-2 rounded-xl border p-3 transition-colors ${
                    isDark
                      ? item.isRead
                        ? 'border-slate-800 bg-slate-900/60'
                        : 'border-cyan-500/40 bg-cyan-950/30'
                      : item.isRead
                        ? 'border-slate-100 bg-slate-50/60'
                        : 'border-blue-200 bg-blue-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className="flex-1 text-left min-w-0"
                  >
                    <p
                      className={`text-xs font-semibold truncate ${
                        isDark ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p
                      className={`mt-0.5 text-xs line-clamp-2 ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {item.body}
                    </p>
                    {item.createdAt && (
                      <p className={`mt-1 text-[10px] ${isDark ? 'text-cyan-400' : 'text-blue-600'}`}>
                        {formatIST(item.createdAt)}
                      </p>
                    )}
                  </button>
                  <div className="flex flex-col gap-1 shrink-0">
                    {!item.isRead && (
                      <button
                        type="button"
                        onClick={() => markRead(item.id).catch(() => {})}
                        aria-label="Mark as read"
                        className={`rounded p-1 ${
                          isDark
                            ? 'text-cyan-400 hover:bg-slate-800'
                            : 'text-blue-600 hover:bg-white'
                        }`}
                      >
                        <Check size={12} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteNotification(item.id).catch(() => {})}
                      aria-label="Delete notification"
                      className={`rounded p-1 hover:text-red-500 ${
                        isDark ? 'text-slate-500 hover:bg-slate-800' : 'text-slate-400 hover:bg-white'
                      }`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* View All Modal (non-admin or quick popup) */}
      {viewAllOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl space-y-4 ${
              isDark
                ? 'border-slate-700 bg-[#0D1322] text-slate-100'
                : 'border-blue-200 bg-white text-slate-900'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 ${
                isDark ? 'border-slate-800' : 'border-blue-100'
              }`}
            >
              <h2
                className={`font-heading text-base font-bold ${
                  isDark ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                All Notifications ({notifications.length})
              </h2>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearAllNotifications().catch(() => {})}
                    className="text-xs font-semibold text-red-500 hover:underline"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewAllOpen(false)}
                  className={`rounded p-1 ${
                    isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {notifications.length === 0 ? (
              <p className={`py-8 text-center text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                No notifications yet.
              </p>
            ) : (
              <ul className="max-h-96 space-y-2 overflow-y-auto">
                {notifications.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-start justify-between gap-2 rounded-xl border p-3 ${
                      isDark
                        ? item.isRead
                          ? 'border-slate-800 bg-slate-900/60'
                          : 'border-cyan-500/40 bg-cyan-950/30'
                        : item.isRead
                          ? 'border-slate-200 bg-white'
                          : 'border-blue-200 bg-blue-50/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleNotificationClick(item)}
                      className="flex-1 text-left"
                    >
                      <p
                        className={`text-xs font-semibold ${
                          isDark ? 'text-slate-100' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className={`mt-0.5 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {item.body}
                      </p>
                      {item.createdAt && (
                        <p className={`mt-1 text-[10px] ${isDark ? 'text-cyan-400' : 'text-blue-600'}`}>
                          {formatIST(item.createdAt)}
                        </p>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteNotification(item.id).catch(() => {})}
                      className="rounded p-1 text-slate-400 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
