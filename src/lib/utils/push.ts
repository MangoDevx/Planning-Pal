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

export async function ensurePushSubscription(registration: ServiceWorkerRegistration) {
  if (typeof window === "undefined") return;
  if (!("Notification" in window) || !("PushManager" in window)) return;

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    const publicKey = await fetchPushPublicKey();
    if (!publicKey) return;
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const endpoint = subscription.endpoint;
  if (!endpoint) return;

  const cachedEndpoint = window.localStorage.getItem(ENDPOINT_CACHE_KEY);
  if (cachedEndpoint === endpoint) {
    return;
  }

  const subscriptionJson = subscription.toJSON();
  const p256dh = subscriptionJson.keys?.p256dh;
  const auth = subscriptionJson.keys?.auth;
  if (!p256dh || !auth) {
    return;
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
}
