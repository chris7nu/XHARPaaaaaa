
"use client";

import { useState } from "react";
import { createClient } from "../../utils/supabase/client";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    output[i] = rawData.charCodeAt(i);
  }

  return output;
}

export default function PushNotificationSetup() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [testing, setTesting] = useState(false);

  async function enableNotifications() {
    setLoading(true);
    setMessage("");

    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error("Push notifications are not supported by this browser.");
      }

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        throw new Error("Notification public key is missing.");
      }

      const supabase = createClient();

      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please log in again.");
      }

      const { data: adminRecord, error: adminError } = await supabase
        .from("admin_users")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError || adminRecord?.role !== "admin") {
        throw new Error("Only administrators can enable notifications.");
      }

      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error("Notification permission was not granted.");
      }
      setMessage("Permission granted. Waiting for service worker...");

      setMessage("Registering SHOPPA service worker...");

const registration = await navigator.serviceWorker.register("/sw.js");

await registration.update();

if (!registration.active) {
  await new Promise<void>((resolve, reject) => {
    const worker = registration.installing || registration.waiting;

    if (!worker) {
      reject(new Error("Service worker could not start."));
      return;
    }

    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") resolve();

      if (worker.state === "redundant") {
        reject(new Error("Service worker installation failed."));
      }
    });
  });
}

      setMessage("Service worker ready. Creating push subscription...");

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        });
      }

      setMessage("Push subscription created. Saving to Supabase...");
      const { error: saveError } = await supabase
        .from("admin_push_subscriptions")
        .upsert(
          {
            user_id: user.id,
            subscription: subscription.toJSON(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (saveError) {
        throw new Error(saveError.message);
      }

      setMessage("Notifications enabled successfully!");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to enable notifications."
      );
    } finally {
      setLoading(false);
    }
  }
  async function sendTestNotification() {
  setTesting(true);
  setMessage("");

  try {
    const response = await fetch("/api/admin/send-test-push", {
      method: "POST",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Notification failed.");
    }

    setMessage("Test notification sent! Check your phone.");
  } catch (error) {
    setMessage(
      error instanceof Error ? error.message : "Test failed."
    );
  } finally {
    setTesting(false);
  }
}

  return (
    <div style={{
      background: "white",
      padding: 18,
      borderRadius: 12,
      marginTop: 20,
      border: "1px solid #dbeafe",
    }}>
      <h3 style={{
        margin: "0 0 8px",
        color: "#1e40af",
      }}>
        SHOPPA Push Notifications
      </h3>

      <p style={{
        color: "#64748b",
        fontSize: 13,
        marginBottom: 14,
      }}>
        Enable notifications to receive important SHOPPA business alerts.
      </p>

      <button
        onClick={enableNotifications}
        disabled={loading}
        style={{
          background: "#2563eb",
          color: "white",
          border: "none",
          padding: "12px 18px",
          borderRadius: 9,
          fontWeight: 700,
          cursor: "pointer",
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? "Enabling..." : "Enable Push Notifications"}
      </button>
      <button
  onClick={sendTestNotification}
  disabled={testing}
  style={{
    background: "#16a34a",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: 9,
    fontWeight: 700,
    cursor: "pointer",
    marginLeft: 10,
    opacity: testing ? 0.6 : 1,
  }}
>
  {testing ? "Sending..." : "Send Test Notification"}
</button>

      {message && (
        <p style={{
          marginTop: 12,
          fontSize: 13,
          color: message.includes("successfully")
            ? "#15803d"
            : "#dc2626",
        }}>
          {message}
        </p>
      )}
    </div>
  );
}
