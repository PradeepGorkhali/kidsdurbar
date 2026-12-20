import { useEffect, useRef, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import api from '../../services/api.js';
import { enableNotificationSound, playNotificationSound } from '../../utils/notificationSound.js';

export default function NotificationBell() {
  const { user } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const seenNotificationIds = useRef(new Set());
  const notificationsLoaded = useRef(false);

  useEffect(() => {
    const unlockAudio = () => {
      enableNotificationSound();
    };
    document.addEventListener('pointerdown', unlockAudio, { once: true });
    document.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      document.removeEventListener('pointerdown', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  useEffect(() => {
    seenNotificationIds.current.clear();
    notificationsLoaded.current = false;
    if (!user?._id) {
      setNotifications([]);
      return undefined;
    }

    let active = true;
    let errorWasShown = false;
    let requestInProgress = false;
    const loadNotifications = async () => {
      if (requestInProgress) return;
      requestInProgress = true;
      try {
        const { data } = await api.get('/notifications');
        if (!active) return;
        const nextNotifications = data.notifications || [];
        if (notificationsLoaded.current) {
          const newlyArrived = nextNotifications.filter((item) => !seenNotificationIds.current.has(item._id));
          if (newlyArrived.length) {
            playNotificationSound();
            const newest = newlyArrived[0];
            toast(`${newest.title}: ${newest.message}`, { icon: '🔔', duration: 6000 });
          }
        }
        nextNotifications.forEach((item) => seenNotificationIds.current.add(item._id));
        notificationsLoaded.current = true;
        setNotifications(nextNotifications);
        errorWasShown = false;
      } catch (error) {
        if (!errorWasShown) {
          toast.error(`Could not load notifications: ${error.message}`);
          errorWasShown = true;
        }
      } finally {
        requestInProgress = false;
      }
    };

    loadNotifications();
    const intervalId = window.setInterval(loadNotifications, 5000);
    window.addEventListener('focus', loadNotifications);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', loadNotifications);
    };
  }, [user?._id]);

  const markNotificationRead = async (notification) => {
    try {
      const { data } = await api.patch(`/notifications/${notification._id}/read`);
      setNotifications((current) => current.map((item) =>
        item._id === notification._id ? data.notification : item
      ));
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (!user) return null;
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setNotificationsOpen((open) => !open)}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={notificationsOpen}
        className="relative inline-flex h-10 w-10 items-center justify-center text-slate-700 hover:text-[#19a8c0]"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ed7199] px-1 text-[9px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>
      {notificationsOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-xl">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-slate-900">Notifications</p>
          </div>
          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {notifications.length ? notifications.map((notification) => (
              <div key={notification._id} className={`px-4 py-3 ${notification.isRead ? 'bg-white' : 'bg-cyan-50/60'}`}>
                <p className="text-xs font-bold text-slate-900">{notification.title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{notification.message}</p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <time className="text-[10px] text-slate-400">{new Date(notification.createdAt).toLocaleString()}</time>
                  {notification.isRead ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800">
                      <Check className="h-3 w-3" /> Read
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(notification)}
                      className="text-[10px] font-bold text-[#148da3] hover:underline"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            )) : (
              <p className="px-4 py-6 text-center text-xs text-slate-500">You’re all caught up.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
