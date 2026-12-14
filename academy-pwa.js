/* Academy PWA + Web Push client bootstrap.
 * This file is deliberately additive: it does not alter the academy's login,
 * exam, realtime, or existing Supabase flows.
 */
(() => {
  "use strict";

  const APP_BASE = "/1/";
  const SW_URL = APP_BASE + "academy-sw.js";
  const EDGE_FUNCTION = "academy-push";
  const PROMPT_ID = "academyPushPromptV2";
  let registrationPromise = null;
  let busy = false;

  const byId = (id) => document.getElementById(id);

  function currentStudent() {
    try {
      // These are the existing global lexical variables defined by index.html.
      return typeof student !== "undefined" && student && typeof teacher !== "undefined" && !teacher
        ? student
        : null;
    } catch (_) {
      return null;
    }
  }

  function platformName() {
    const ua = navigator.userAgent || "";
    if (/iPad/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "iPad";
    if (/iPhone|iPod/i.test(ua)) return "iPhone";
    if (/Android/i.test(ua)) return "Android";
    if (/Windows/i.test(ua)) return "Windows";
    if (/Macintosh|Mac OS X/i.test(ua)) return "macOS";
    if (/Linux/i.test(ua)) return "Linux";
    return "Other";
  }

  function toastMessage(message) {
    if (typeof window.toast === "function") window.toast(message);
    else console.info("[Academy Push]", message);
  }

  function base64UrlToBytes(value) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    return Uint8Array.from(raw, (char) => char.charCodeAt(0));
  }

  async function getRegistration() {
    if (!("serviceWorker" in navigator)) throw new Error("مرورگر از اعلان‌های وب پشتیبانی نمی‌کند.");
    if (!window.isSecureContext) throw new Error("اعلان‌ها فقط روی اتصال امن HTTPS فعال می‌شوند.");
    if (!registrationPromise) {
      registrationPromise = navigator.serviceWorker.register(SW_URL, { scope: APP_BASE })
        .then(async (registration) => {
          await navigator.serviceWorker.ready;
          return registration;
        })
        .catch((error) => {
          registrationPromise = null;
          throw error;
        });
    }
    return registrationPromise;
  }

  async function invokePush(action, extra = {}) {
    if (typeof db === "undefined" || !db?.functions) {
      throw new Error("اتصال آکادمی هنوز آماده نیست؛ صفحه را دوباره بارگذاری کنید.");
    }
    const { data, error } = await db.functions.invoke(EDGE_FUNCTION, {
      body: { action, ...extra }
    });
    if (error) {
      let message = error.message || "ارتباط با سرویس اعلان ناموفق بود.";
      try {
        const response = error.context;
        if (response && typeof response.clone === "function") {
          const result = await response.clone().json();
          if (result?.error) message = result.error;
        }
      } catch (_) {}
      throw new Error(message);
    }
    return data || {};
  }

  async function enablePush() {
    if (busy) return;
    busy = true;

    try {
      if (!currentStudent()) throw new Error("برای فعال‌سازی اعلان، ابتدا وارد حساب دانش‌آموز شوید.");
      if (!("PushManager" in window) || !("Notification" in window)) {
        throw new Error("این مرورگر از اعلان وب پشتیبانی نمی‌کند.");
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("اجازه نمایش اعلان داده نشد.");

      const registration = await getRegistration();
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        // The public VAPID key is returned by the server; the private key never reaches the browser.
        const config = await invokePush("get_public_key");
        if (!config.public_key) throw new Error("کلید عمومی اعلان هنوز در سرور تنظیم نشده است.");
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToBytes(config.public_key)
        });
      }

      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData?.session?.access_token;
      if (!token) throw new Error("نشست ورود معتبر نیست؛ دوباره وارد آکادمی شوید.");

      const installationId = getInstallationId();
      await invokePush("save_subscription", {
        subscription: subscription.toJSON(),
        installation_id: installationId,
        platform: platformName(),
        user_agent: navigator.userAgent.slice(0, 500)
      });

      toastMessage("اعلان‌های آکادمی برای این دستگاه فعال شد.");
      renderPrompt();
    } catch (error) {
      console.warn("[Academy Push] Enable failed:", error);
      toastMessage(error?.message || "فعال‌سازی اعلان انجام نشد.");
    } finally {
      busy = false;
      renderPrompt();
    }
  }

  async function disablePush() {
    if (busy) return;
    busy = true;
    try {
      const registration = await getRegistration();
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await invokePush("remove_subscription", { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      toastMessage("اعلان‌های این دستگاه غیرفعال شد.");
    } catch (error) {
      console.warn("[Academy Push] Disable failed:", error);
      toastMessage(error?.message || "غیرفعال‌سازی اعلان انجام نشد.");
    } finally {
      busy = false;
      renderPrompt();
    }
  }

  function getInstallationId() {
    const key = "academy_installation_id_v1";
    try {
      let id = localStorage.getItem(key);
      if (!id) {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(key, id);
      }
      return id;
    } catch (_) {
      return null;
    }
  }

  async function renderPrompt() {
    const header = document.querySelector("header.top");
    if (!header || document.body.classList.contains("academy-exam-route")) {
      byId(PROMPT_ID)?.remove();
      return;
    }
    if (!("Notification" in window) || !("PushManager" in window)) {
      byId(PROMPT_ID)?.remove();
      return;
    }

    let active = false;
    try {
      if (Notification.permission === "granted") {
        const registration = await getRegistration();
        active = !!(await registration.pushManager.getSubscription());
      }
    } catch (error) {
      console.warn("[Academy Push] Status check failed:", error);
    }
    if (active || Notification.permission === "denied") {
      byId(PROMPT_ID)?.remove();
      return;
    }
    try {
      if (sessionStorage.getItem("academy_push_prompt_dismissed_v2") === "1") {
        byId(PROMPT_ID)?.remove();
        return;
      }
    } catch (_) {}

    let prompt = byId(PROMPT_ID);
    if (!prompt) {
      prompt = document.createElement("aside");
      prompt.id = PROMPT_ID;
      if (getComputedStyle(header).position === "static") header.style.position = "relative";
      prompt.setAttribute("role", "region");
      prompt.setAttribute("aria-label", "فعال‌سازی اعلان‌های آکادمی");
      prompt.style.cssText = "position:absolute!important;top:calc(100% + 9px)!important;right:8px!important;left:auto!important;z-index:10000!important;width:min(340px,calc(100vw - 32px))!important;box-sizing:border-box!important;padding:13px 14px!important;border:1px solid #f0d58a!important;border-radius:15px!important;background:#fffdf4!important;color:#34415f!important;box-shadow:0 10px 28px rgba(30,45,80,.2)!important;text-align:right!important;font:700 13px/1.9 Vazirmatn,Tahoma,sans-serif!important;direction:rtl!important;";
      prompt.innerHTML = '<div style="font-weight:900;margin-bottom:5px">از خبرهای آکادمی باخبر شوید</div><div style="margin-bottom:10px">می‌خواهید از جدیدترین آزمون‌ها و اطلاعیه‌های آکادمی باخبر شوید؟</div><div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap"><button type="button" data-academy-push-enable style="border:0;border-radius:9px;padding:7px 12px;background:linear-gradient(110deg,#ffd45b,#ffb34f);color:#4a3510;font-weight:900">فعال‌سازی اعلان‌ها</button><button type="button" data-academy-push-later style="border:1px solid #dce2ed;border-radius:9px;padding:7px 11px;background:#fff;color:#59647c;font-weight:800">بعداً</button></div>';
      prompt.addEventListener("click", async (event) => {
        const target = event.target;
        if (target.closest("[data-academy-push-later]")) {
          try { sessionStorage.setItem("academy_push_prompt_dismissed_v2", "1"); } catch (_) {}
          prompt.remove();
          return;
        }
        if (target.closest("[data-academy-push-enable]")) {
          if (!currentStudent()) {
            toastMessage("برای فعال‌سازی اعلان‌ها، ابتدا وارد حساب دانش‌آموز شوید.");
            (byId("studentLoginBox") || document.querySelector(".loginbox"))?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
          }
          await enablePush();
        }
      });
      header.appendChild(prompt);
    }
  }

  function boot() {
    if (!("serviceWorker" in navigator)) return;
    // Register only; do not request notification permission until the student taps the button.
    getRegistration()
      .then(() => renderPrompt())
      .catch((error) => console.warn("[Academy PWA] Service worker registration failed:", error));
    const observer = new MutationObserver(() => renderPrompt());
    const header = document.querySelector("header.top");
    if (header) {
      if (getComputedStyle(header).position === "static") header.style.position = "relative";
      observer.observe(header, { childList: true });
    }
    window.addEventListener("focus", renderPrompt);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") renderPrompt();
    });
    window.academyPush = Object.freeze({
      enable: enablePush,
      disable: disablePush,
      getRegistration,
      isSupported: () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
