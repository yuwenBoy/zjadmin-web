// 聊天通知工具：提示音、浏览器桌面通知、设置读取
let audioCtx = null;

/**
 * 读取设置面板保存在 localStorage 中的聊天设置（含默认值）
 */
export function getChatSettings() {
  const defaults = {
    onlineEnabled: true,
    soundEnabled: true,
    popupEnabled: true,
    systemNoticeEnabled: true,
    auditLogEnabled: true,
    deliveryReminderEnabled: true,
    deliverySoundEnabled: true,
  };
  try {
    const raw = localStorage.getItem("chatSettings");
    if (raw) {
      return { ...defaults, ...JSON.parse(raw) };
    }
  } catch (e) {
    // 读取失败时使用默认值
  }
  return defaults;
}

function ensureAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch (e) {
      return null;
    }
  }
  return audioCtx;
}

/**
 * 浏览器自动播放策略要求用户交互后才能出声，绑定一次性的解锁监听
 */
export function unlockChatAudio() {
  const ctx = ensureAudioContext();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  if (typeof window !== "undefined" && !window.__chatAudioUnlockBound) {
    window.__chatAudioUnlockBound = true;
    const unlock = () => {
      const c = ensureAudioContext();
      if (c && c.state === "suspended") {
        c.resume().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
  }
}

function beep(ctx, freq, start, duration, volume = 0.12) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

/**
 * 播放提示音
 * @param {'message'|'order'|'delivery'} type
 */
export function playNotifySound(type = "message") {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return false;
    const play = () => {
      const t = ctx.currentTime + 0.02;
      if (type === "delivery") {
        beep(ctx, 880, t, 0.16);
        beep(ctx, 1174.66, t + 0.18, 0.16);
        beep(ctx, 1318.51, t + 0.36, 0.26);
      } else if (type === "order") {
        beep(ctx, 987.77, t, 0.16);
        beep(ctx, 1318.51, t + 0.18, 0.22);
      } else {
        beep(ctx, 1046.5, t, 0.12);
        beep(ctx, 1318.51, t + 0.14, 0.18);
      }
    };
    if (ctx.state === "suspended") {
      ctx.resume().then(play).catch(() => {});
    } else {
      play();
    }
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * 请求浏览器桌面通知权限（需要在用户点击等交互中调用）
 */
export function requestNotifyPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return Promise.resolve("unsupported");
  }
  if (Notification.permission === "granted") return Promise.resolve("granted");
  if (Notification.permission === "denied") return Promise.resolve("denied");
  try {
    return Notification.requestPermission().catch(() => "denied");
  } catch (e) {
    return Promise.resolve("denied");
  }
}

/**
 * 显示浏览器桌面通知；未授权或环境不支持时返回 false，由调用方决定是否回退到站内提示
 */
export function showDesktopNotification({ title, body, tag, onClick }) {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    const notification = new Notification(title || "新消息", {
      body: body || "",
      tag,
      requireInteraction: false,
      silent: true, // 提示音由 playNotifySound 统一控制，避免重复出声
    });
    notification.onclick = () => {
      window.focus();
      try {
        notification.close();
      } catch (e) {}
      if (typeof onClick === "function") onClick();
    };
    setTimeout(() => {
      try {
        notification.close();
      } catch (e) {}
    }, 8000);
    return true;
  } catch (e) {
    return false;
  }
}
