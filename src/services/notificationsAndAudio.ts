import { Capacitor } from '@capacitor/core';
import { Clipboard } from '@capacitor/clipboard';
import { LocalNotifications } from '@capacitor/local-notifications';

let channelInitialized = false;
let swRegistration: ServiceWorkerRegistration | null = null;
let audioCtx: AudioContext | null = null;
let notifCounter = 100;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export async function initNotifications(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.requestPermissions();
      if (!channelInitialized) {
        await LocalNotifications.createChannel({
          id: 'order_mgmt_alerts',
          name: 'Order Management Real-Time Alerts',
          description: 'Real-time messages, alerts and verification updates',
          importance: 5,
          visibility: 1,
          vibration: true,
          lights: true,
          lightColor: '#00A884',
        });
        channelInitialized = true;
      }
    } catch {
      // ignore if permission not granted yet
    }
  } else if (typeof window !== 'undefined') {
    if ('serviceWorker' in navigator) {
      try {
        swRegistration = await navigator.serviceWorker.register('./sw.js');
      } catch {
        // ignore SW registration failures
      }
    }
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
  }
}

export function playSmsTone(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 880, start: 0, dur: 0.12 },
      { freq: 1174.66, start: 0.13, dur: 0.2 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.start + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.02);
    }
  } catch {
    // ignore WebAudio restrictions
  }
}

export function speakBengaliVoicePrompt(text: string): void {
  playSmsTone();
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const bnVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('bn')) ||
        voices.find((v) => v.lang.toLowerCase().includes('bd')) ||
        voices.find((v) => v.lang.toLowerCase().includes('in'));
      if (bnVoice) {
        utterance.voice = bnVoice;
        utterance.lang = bnVoice.lang;
      } else {
        utterance.lang = 'bn-BD';
      }
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // ignore TTS failures
  }
}

export async function triggerRealTimeNotification(
  title: string,
  body: string
): Promise<void> {
  playSmsTone();

  if (Capacitor.isNativePlatform()) {
    try {
      notifCounter = (notifCounter + 1) % 100000;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifCounter,
            title,
            body,
            channelId: 'order_mgmt_alerts',
            schedule: { at: new Date(Date.now() + 80), allowWhileIdle: true },
            smallIcon: 'ic_launcher',
          },
        ],
      });
    } catch {
      // ignore native notification errors
    }
    return;
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') {
      try {
        if (swRegistration && typeof swRegistration.showNotification === 'function') {
          await swRegistration.showNotification(title, {
            body,
            tag: `order-mgmt-${Date.now()}`,
            renotify: true,
          } as NotificationOptions);
        } else {
          new Notification(title, { body });
        }
      } catch {
        // ignore web notification errors
      }
    }
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (Capacitor.isNativePlatform()) {
    try {
      await Clipboard.write({ string: text });
      return true;
    } catch {
      // fallback below
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback to execCommand
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  return false;
}
