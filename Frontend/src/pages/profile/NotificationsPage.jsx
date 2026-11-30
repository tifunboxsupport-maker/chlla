import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, BellRing, CheckCheck } from "lucide-react";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Card from "../../components/common/Card";
import Seo from "../../components/common/Seo";
import { EmptyState, ErrorState, LoadingState } from "../../components/common/StateViews";
import { useToast } from "../../context/ToastContext";
import {
  isFirebaseWebConfigured,
  requestAndRegisterFcmToken,
} from "../../services/firebaseMessaging";
import notificationService from "../../services/notification.service";
import { extractApiError, formatDateTime } from "../../utils/formatters";

export default function NotificationsPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [prefs, setPrefs] = useState({
    pushEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    whatsappEnabled: false,
    essentialUpdates: true,
    promotionalUpdates: false,
  });
  const [activeDevicesCount, setActiveDevicesCount] = useState(0);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [enablingPush, setEnablingPush] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [notifData, prefData] = await Promise.all([
        notificationService.listNotifications({
          limit: 40,
          ...(unreadOnly ? { unreadOnly: true } : {}),
        }),
        notificationService.getPreferences().catch(() => null),
      ]);
      setNotifications(notifData.notifications || []);
      setUnreadCount(notifData.unreadCount || 0);
      if (prefData?.preferences) {
        setPrefs(prefData.preferences);
        setActiveDevicesCount(prefData.activeDevicesCount || 0);
      }
    } catch (err) {
      setError(extractApiError(err, "Unable to load notifications"));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(extractApiError(err, "Failed to mark notification read"));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      toast.success("All notifications marked as read");
      loadNotifications();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to mark all notifications read"));
    }
  };

  const handleTogglePref = async (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setSavingPrefs(true);
    try {
      await notificationService.updatePreferences({ [key]: next[key] });
      toast.success("Notification preferences updated");
    } catch (err) {
      setPrefs(prefs);
      toast.error(extractApiError(err, "Failed to update preferences"));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleEnableFcm = async () => {
    setEnablingPush(true);
    try {
      await requestAndRegisterFcmToken();
      toast.success("Browser push notifications enabled (FCM)!");
      loadNotifications();
    } catch (err) {
      toast.error(err.message || "Unable to enable browser push notifications");
    } finally {
      setEnablingPush(false);
    }
  };

  return (
    <>
      <Seo title="Notifications" canonicalPath="/account/notifications" />
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Notifications &amp; Preferences</h1>
            <p className="text-sm text-slate-600">
              Booking confirmations, payment alerts, driver assignments, tour reminders, and FCM push settings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={enablingPush}
              onClick={handleEnableFcm}
            >
              <BellRing className="mr-1.5 h-4 w-4" />
              {enablingPush ? "Enabling..." : `Enable Push (${activeDevicesCount} device)`}
            </Button>
            <Button
              variant={unreadOnly ? "secondary" : "outline"}
              size="sm"
              onClick={() => setUnreadOnly((v) => !v)}
            >
              {unreadOnly ? "Showing Unread" : `Unread (${unreadCount})`}
            </Button>
            {unreadCount > 0 && (
              <Button size="sm" onClick={handleMarkAllRead}>
                <CheckCheck className="mr-1.5 h-4 w-4" />
                Mark All Read
              </Button>
            )}
          </div>
        </div>

        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Communication Preferences</h2>
            <Badge tone={isFirebaseWebConfigured() ? "emerald" : "amber"}>
              {isFirebaseWebConfigured() ? "FCM Web Push Configured" : "FCM Web Config Pending"}
            </Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            {[
              ["pushEnabled", "Push Notifications (FCM)"],
              ["emailEnabled", "Email Updates"],
              ["smsEnabled", "SMS Alerts"],
              ["whatsappEnabled", "WhatsApp Updates"],
              ["essentialUpdates", "Essential Booking & Payment Alerts"],
              ["promotionalUpdates", "Promotional Offers & Deals (Consent)"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={savingPrefs}
                  checked={Boolean(prefs[key])}
                  onChange={() => handleTogglePref(key)}
                />
                <span className="font-medium text-slate-700">{label}</span>
              </label>
            ))}
          </div>
        </Card>

        {loading ? (
          <LoadingState label="Loading notifications..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadNotifications} />
        ) : notifications.length === 0 ? (
          <EmptyState
            title="You're all caught up"
            description="No notifications to show right now."
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => {
              const isRead = Boolean(item.readAt);
              const bookingId = item.bookingId || item.metadata?.bookingId;
              return (
                <Card
                  key={item._id}
                  className={`p-4 transition ${isRead ? "bg-white" : "border-teal-200 bg-teal-50/40"}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-lg bg-teal-100 p-2 text-teal-700">
                        <Bell className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                          {!isRead && <Badge tone="teal">New</Badge>}
                          <Badge tone="slate">{item.channel}</Badge>
                          <Badge tone="slate">{item.event}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{item.message}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>{formatDateTime(item.createdAt)}</span>
                          {bookingId && (
                            <Link
                              to={`/account/bookings/${bookingId}`}
                              className="font-semibold text-teal-700 hover:underline"
                            >
                              Open Booking →
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                    {!isRead && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkRead(item._id)}
                      >
                        Mark Read
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
