import type { VoiceVariant } from '../types';

const MAX_TTS_LEN = 180;
const audioBlobCache = new Map<string, string>();
let currentAudioEl: HTMLAudioElement | null = null;
let voicesLoaded = false;

function normalizeTextForSpeech(text: string): string {
  return text
    .replace(/\s*\/\s*/g, ', ')
    .replace(/[¿¡—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TTS_LEN);
}

function getSpanishVoice(preferred: VoiceVariant): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const prefLower = preferred.toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === prefLower);
  if (exact) return exact;

  const anyEs = voices.find((v) => v.lang.toLowerCase().startsWith('es'));
  return anyEs || null;
}

async function waitForVoices(timeoutMs = 280): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (voicesLoaded || window.speechSynthesis.getVoices().length > 0) {
    voicesLoaded = true;
    return;
  }

  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => {
      resolve();
    }, timeoutMs);

    const onChanged = () => {
      voicesLoaded = true;
      window.clearTimeout(timer);
      window.speechSynthesis.removeEventListener('voiceschanged', onChanged);
      resolve();
    };

    window.speechSynthesis.addEventListener('voiceschanged', onChanged);
  });
}

export function stopAllAudio(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (currentAudioEl) {
    try {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudioEl = null;
  }
}

async function playViaServerTTS(
  cleanText: string,
  lang: VoiceVariant,
  slow: boolean
): Promise<void> {
  const cacheKey = `${lang}:${cleanText.toLowerCase()}`;
  let objectUrl = audioBlobCache.get(cacheKey);

  if (!objectUrl) {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleanText, lang }),
    });

    if (!res.ok) {
      throw new Error('Server audio fallback failed');
    }

    const blob = await res.blob();
    objectUrl = URL.createObjectURL(blob);
    audioBlobCache.set(cacheKey, objectUrl);
  }

  const audio = new Audio(objectUrl);
  audio.playbackRate = slow ? 0.6 : 1.0;
  currentAudioEl = audio;

  await new Promise<void>((resolve, reject) => {
    audio.onended = () => {
      if (currentAudioEl === audio) currentAudioEl = null;
      resolve();
    };
    audio.onerror = () => {
      if (currentAudioEl === audio) currentAudioEl = null;
      reject(new Error('Playback error'));
    };
    audio.play().catch(reject);
  });
}

export interface SpeakOptions {
  text: string;
  lang?: VoiceVariant;
  slow?: boolean;
  onEngine?: (engine: 'browser' | 'server') => void;
}

export async function speakSpanish({
  text,
  lang = 'es-ES',
  slow = false,
  onEngine,
}: SpeakOptions): Promise<'browser' | 'server' | 'error'> {
  const cleanText = normalizeTextForSpeech(text);
  if (!cleanText) return 'error';

  stopAllAudio();
  await waitForVoices();

  const localVoice = getSpanishVoice(lang);

  // Path 1: Browser Web Speech API when a real Spanish voice exists
  if (localVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const ok = await new Promise<boolean>((resolve) => {
        const utter = new SpeechSynthesisUtterance(cleanText);
        utter.voice = localVoice;
        utter.lang = localVoice.lang || lang;
        utter.rate = slow ? 0.6 : 0.96;

        let settled = false;
        const finish = (val: boolean) => {
          if (settled) return;
          settled = true;
          resolve(val);
        };

        const safetyTimer = window.setTimeout(() => finish(true), 6000);
        utter.onend = () => {
          window.clearTimeout(safetyTimer);
          finish(true);
        };
        utter.onerror = () => {
          window.clearTimeout(safetyTimer);
          finish(false);
        };

        window.speechSynthesis.speak(utter);
      });

      if (ok) {
        onEngine?.('browser');
        return 'browser';
      }
    } catch {
      // fall through to server TTS
    }
  }

  // Path 2: Automatic fallback to /api/tts cached in browser memory
  try {
    await playViaServerTTS(cleanText, lang, slow);
    onEngine?.('server');
    return 'server';
  } catch {
    return 'error';
  }
}
