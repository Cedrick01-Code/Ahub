import React, { useEffect, useState } from "react";
import { BellRing, BellOff, LoaderCircle } from "lucide-react";
import { operationsApi } from "../lib/operationsApi";

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export async function removePushSubscriptionOnLogout() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;
    await operationsApi("/push-subscriptions", "DELETE", { endpoint: subscription.endpoint });
    await subscription.unsubscribe();
  } catch (error) {
    console.warn("Could not remove AHub push subscription:", error);
  }
}

export function PushNotificationControl() {
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    setPermission(Notification.permission);
    void operationsApi<{data:{enabled:boolean}}>("/push-subscriptions")
      .then((result) => setEnabled(Boolean(result.data?.enabled)))
      .catch(() => {});
  }, []);

  const enable = async () => {
    setMessage("");
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setMessage("Push notifications are not supported by this browser.");
      return;
    }
    const publicKey = "BHe18L276bgSYX135wSkoiavR0GpeB2YLWJBfYLOB7bZDqIZooRAQ58XxUtsNP5t8L2aGayjLXhw4loMDZvSi4c";
    if (!publicKey) {
      setMessage("Push notifications are not configured yet. Please try again later.");
      return;
    }
    setLoading(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        setMessage(result === "denied" ? "Allow notifications for AHub in your browser or device settings." : "Notification permission was not granted.");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeBase64Url(publicKey),
        });
      }
      await operationsApi("/push-subscriptions", "POST", { subscription: subscription.toJSON() });
      setEnabled(true);
      setMessage("Notifications are enabled on this device.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not enable notifications.");
    } finally {
      setLoading(false);
    }
  };

  if (!("Notification" in window)) return null;

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white">
        {enabled ? <BellRing size={16} className="text-[#C6F52D]" /> : <BellOff size={16} className="text-white/70" />}
        <span>Push notifications: {enabled ? "Enabled" : permission === "denied" ? "Blocked" : "Disabled"}</span>
      </div>
      {!enabled && permission !== "denied" && (
        <button type="button" onClick={enable} disabled={loading} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-white/20 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/10 disabled:opacity-60">
          {loading ? <LoaderCircle size={14} className="animate-spin" /> : <BellRing size={14} />}
          {loading ? "Enabling…" : "Enable on this device"}
        </button>
      )}
      {permission === "denied" && <span className="max-w-64 text-[11px] text-white/80">Allow notifications in your browser or device settings.</span>}
      {message && <span role="status" className="max-w-64 text-[11px] text-white/80">{message}</span>}
    </div>
  );
}
