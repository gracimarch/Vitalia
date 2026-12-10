'use client';

/**
 * Voice guide for the routine player.
 *
 * Lines are pre-rendered to static MP3 clips (see `scripts/generate-routine-voices.mts`)
 * and played through a single `HTMLAudioElement`. That gives every browser the
 * same two voices — Dalia and Jorge — instead of whatever `speechSynthesis`
 * happens to ship with the operating system. The Web Speech API is kept only
 * as a fallback for text that has no clip yet.
 */

import { clipUrl, getVoicePreference } from './voice-clips';

class VoiceServiceClass {
  rate: number = 1.0;
  isMuted: boolean = false;
  onSpeakingStateChange: ((isSpeaking: boolean) => void) | null = null;

  private audio: HTMLAudioElement | null = null;
  private synth: SpeechSynthesis | null = null;
  private fallbackVoice: SpeechSynthesisVoice | null = null;
  private currentText: string | null = null;
  private preloaded = new Map<string, HTMLAudioElement>();
  private resumeAfterPause = false;
  private initialized = false;

  init() {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;

    this.synth = window.speechSynthesis ?? null;
    if (this.synth) {
      const loadVoices = () => {
        if (!this.synth) return;
        const voices = this.synth.getVoices();
        if (voices.length === 0) return;
        this.fallbackVoice =
          voices.find(
            (voice) =>
              voice.lang.startsWith('es-MX') && /Dalia|Jorge/i.test(voice.name),
          ) ??
          voices.find((voice) => voice.lang.startsWith('es-MX')) ??
          voices.find((voice) => voice.lang.startsWith('es')) ??
          null;
      };
      loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = loadVoices;
      }
    }

    if (typeof Audio === 'undefined') return;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.addEventListener('playing', () => {
      this.onSpeakingStateChange?.(true);
    });
    audio.addEventListener('ended', () => {
      this.currentText = null;
      this.onSpeakingStateChange?.(false);
    });
    audio.addEventListener('error', () => {
      const failed = this.currentText;
      if (!failed) return;
      this.currentText = null;
      this.fallbackSpeak(failed);
    });
    this.audio = audio;
  }

  speak(text: string, interrupt = true) {
    if (typeof window === 'undefined') return;
    this.init();
    if (!this.audio || this.isMuted) return;

    const audio = this.audio;
    const url = clipUrl(getVoicePreference(), text);

    if (interrupt) {
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        /* some browsers throw before metadata is loaded */
      }
    }

    this.currentText = text;
    this.resumeAfterPause = false;
    audio.src = url;
    const playback = audio.play();
    playback?.catch((error: DOMException) => {
      // A new clip replacing this one aborts the pending play() harmlessly.
      if (error?.name === 'AbortError') return;
      if (this.currentText !== text) return;
      this.currentText = null;
      this.fallbackSpeak(text);
    });
  }

  /** Warms the cache for clips that must start on a precise beat. */
  preload(texts: string[]) {
    if (typeof window === 'undefined') return;
    this.init();
    if (typeof Audio === 'undefined') return;

    const voice = getVoicePreference();
    for (const text of texts) {
      const url = clipUrl(voice, text);
      if (this.preloaded.has(url)) continue;
      const clip = new Audio();
      clip.preload = 'auto';
      clip.src = url;
      this.preloaded.set(url, clip);
    }

    while (this.preloaded.size > 80) {
      const oldest = this.preloaded.keys().next().value;
      if (oldest === undefined) break;
      this.preloaded.delete(oldest);
    }
  }

  stop() {
    if (this.audio) {
      this.audio.pause();
      try {
        this.audio.currentTime = 0;
      } catch {
        /* ignore */
      }
    }
    this.currentText = null;
    this.resumeAfterPause = false;
    this.synth?.cancel();
    this.onSpeakingStateChange?.(false);
  }

  pause() {
    if (this.audio && !this.audio.paused && !this.audio.ended) {
      this.resumeAfterPause = true;
      this.audio.pause();
    }
    this.synth?.pause();
  }

  resume() {
    if (this.resumeAfterPause && this.audio) {
      this.resumeAfterPause = false;
      this.audio.play().catch(() => {
        /* the clip may have been replaced */
      });
    }
    this.synth?.resume();
  }

  private fallbackSpeak(text: string) {
    if (!this.synth) return;
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.fallbackVoice) utterance.voice = this.fallbackVoice;
    utterance.lang = this.fallbackVoice?.lang ?? 'es-MX';
    utterance.rate = this.rate;
    utterance.pitch = 1.0;

    utterance.onstart = () => this.onSpeakingStateChange?.(true);
    utterance.onend = () => this.onSpeakingStateChange?.(false);
    utterance.onerror = (event) => {
      if (event.error !== 'canceled') this.onSpeakingStateChange?.(false);
    };

    this.synth.speak(utterance);
  }
}

export const VoiceService = new VoiceServiceClass();

export type { VoiceId } from './voice-clips';
export {
  DEFAULT_VOICE,
  VOICE_OPTIONS,
  getVoicePreference,
  isVoiceId,
  setVoicePreference,
  subscribeVoicePreference,
} from './voice-clips';
