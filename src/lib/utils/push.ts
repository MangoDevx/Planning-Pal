import { fetchPushPublicKey, savePushSubscription } from "@/lib/api/notifications";

const ENDPOINT_CACHE_KEY = "planning-pal:last-push-endpoint";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = typeof window !== "undefined" && window.atob ? window.atob(base64) : "";
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

type EnsureOptions = {
  promptUser?: boolean;
};

export async function ensurePushSubscription(registration: ServiceWorkerRegistration, options: EnsureOptions = {}) {
  if (typeof window === "undefined") return false;
  if (!("Notification" in window) || !("PushManager" in window)) return false;

  let permission = Notification.permission;
  if (permission !== "granted")
  {
    if (options.promptUser) {
      permission = await Notification.requestPermission();
    } else {
      return false;
    }
  }

  if (permission !== "granted") return false;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const publicKey = await fetchPushPublicKey();
    if (!publicKey) return false;
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const endpoint = subscription.endpoint;
  if (!endpoint) return false;

  const cachedEndpoint = window.localStorage.getItem(ENDPOINT_CACHE_KEY);
  if (cachedEndpoint === endpoint) {
    return true;
  }

  const subscriptionJson = subscription.toJSON();
  const p256dh = subscriptionJson.keys?.p256dh;
  const auth = subscriptionJson.keys?.auth;
  if (!p256dh || !auth) {
    return false;
  }
  await savePushSubscription({
    Endpoint: endpoint,
    Keys: {
      P256dh: p256dh,
      Auth: auth,
    },
    ExpirationTimeUnixMs: subscriptionJson.expirationTime ?? null,
    Platform: window.navigator.platform,
    UserAgent: window.navigator.userAgent,
  });

  window.localStorage.setItem(ENDPOINT_CACHE_KEY, endpoint);
  return true;
}

let notificationPromptInFlight = false;

export async function promptNotificationPermissionIfNeeded() {
  if (typeof window === "undefined") return false;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return false;

  if (Notification.permission === "denied") {
    return false;
  }

  const registration = await navigator.serviceWorker.ready;

  if (Notification.permission === "granted") {
    await ensurePushSubscription(registration);
    return true;
  }

  if (notificationPromptInFlight) {
    return false;
  }

  notificationPromptInFlight = true;
  try {
    return await ensurePushSubscription(registration, { promptUser: true });
  } finally {
    notificationPromptInFlight = false;
  }
}
