export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export const DAILY_REMINDER_TAG = 'vitalia-daily-reminder';
export const WEEKLY_SUMMARY_TAG = 'vitalia-weekly-summary';

const DAILY_REMINDER_KEY = 'vitalia.daily-reminder-time';
const WEEKLY_SUMMARY_KEY = 'vitalia.weekly-summary-enabled';

let dailyTimer: number | null = null;
let weeklyTimer: number | null = null;

function hasWindow(): boolean {
  return typeof window !== 'undefined';
}

export function isNotificationSupported(): boolean {
  if (!hasWindow()) return false;
  return 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission as NotificationPermissionState;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return 'unsupported';

  const current = Notification.permission;
  if (current === 'granted' || current === 'denied') {
    return current;
  }

  try {
    // Safari <= 16 uses a callback-based signature; modern browsers return a Promise.
    const result = await new Promise<NotificationPermission>((resolve) => {
      let settled = false;
      const resolveOnce = (value: NotificationPermission) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };

      const maybePromise = (Notification.requestPermission as unknown as (
        cb?: (permission: NotificationPermission) => void,
      ) => Promise<NotificationPermission> | void)((permission) => {
        resolveOnce(permission);
      });

      if (maybePromise && typeof (maybePromise as Promise<NotificationPermission>).then === 'function') {
        (maybePromise as Promise<NotificationPermission>).then(resolveOnce).catch(() => resolveOnce(Notification.permission));
      }
    });

    return result;
  } catch {
    return getNotificationPermission();
  }
}

export async function showLocalNotification(
  title: string,
  options?: NotificationOptions,
): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    // Prefer service worker registration when available (required on some mobile browsers).
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return true;
      }
    }

    // Fallback to the Notification constructor (desktop browsers).
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

function parseTimeHHMM(value: string): { hours: number; minutes: number } | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

function msUntilNextTime(timeHHMM: string): number | null {
  const parsed = parseTimeHHMM(timeHHMM);
  if (!parsed) return null;

  const now = new Date();
  const next = new Date(now);
  next.setHours(parsed.hours, parsed.minutes, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next.getTime() - now.getTime();
}

function msUntilNextWeeklySummary(): number {
  // Next Monday at 09:00 local time.
  const now = new Date();
  const next = new Date(now);
  const day = now.getDay(); // 0 Sun ... 6 Sat
  const daysUntilMonday = (8 - day) % 7 || 7;
  next.setDate(now.getDate() + daysUntilMonday);
  next.setHours(9, 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 7);
  }
  return next.getTime() - now.getTime();
}

export function cancelDailyReminder(): void {
  if (dailyTimer !== null && hasWindow()) {
    window.clearTimeout(dailyTimer);
    dailyTimer = null;
  }
}

export function cancelWeeklySummary(): void {
  if (weeklyTimer !== null && hasWindow()) {
    window.clearTimeout(weeklyTimer);
    weeklyTimer = null;
  }
}

export function scheduleDailyReminder(timeHHMM: string): void {
  cancelDailyReminder();
  if (!hasWindow()) return;
  if (getNotificationPermission() !== 'granted') return;

  const delay = msUntilNextTime(timeHHMM);
  if (delay === null) return;

  try {
    window.localStorage.setItem(DAILY_REMINDER_KEY, timeHHMM);
  } catch {
    // Ignore storage errors (private mode / denied storage).
  }

  dailyTimer = window.setTimeout(async () => {
    await showLocalNotification('Tu momento de bienestar', {
      body: 'Tómate unos minutos para cuidar de ti hoy con Vitalia.',
      tag: DAILY_REMINDER_TAG,
      icon: '/assets/favicons/vitalia-favicon.png',
      badge: '/assets/favicons/vitalia-favicon.png',
      lang: 'es',
    });
    // Reschedule for the next day.
    scheduleDailyReminder(timeHHMM);
  }, delay);
}

export function scheduleWeeklySummary(): void {
  cancelWeeklySummary();
  if (!hasWindow()) return;
  if (getNotificationPermission() !== 'granted') return;

  try {
    window.localStorage.setItem(WEEKLY_SUMMARY_KEY, '1');
  } catch {
    // Ignore storage errors.
  }

  const delay = msUntilNextWeeklySummary();
  weeklyTimer = window.setTimeout(async () => {
    await showLocalNotification('Tu resumen semanal de Vitalia', {
      body: 'Revisa tus avances y celebra los pequeños pasos de esta semana.',
      tag: WEEKLY_SUMMARY_TAG,
      icon: '/assets/favicons/vitalia-favicon.png',
      badge: '/assets/favicons/vitalia-favicon.png',
      lang: 'es',
    });
    // Reschedule for next week.
    scheduleWeeklySummary();
  }, delay);
}

export function syncReminderSchedules(preferences: {
  dailyReminder: boolean;
  reminderTime: string;
  weeklySummary: boolean;
}): void {
  if (!hasWindow()) return;

  if (preferences.dailyReminder) {
    scheduleDailyReminder(preferences.reminderTime);
  } else {
    cancelDailyReminder();
    try {
      window.localStorage.removeItem(DAILY_REMINDER_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  if (preferences.weeklySummary) {
    scheduleWeeklySummary();
  } else {
    cancelWeeklySummary();
    try {
      window.localStorage.removeItem(WEEKLY_SUMMARY_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}
