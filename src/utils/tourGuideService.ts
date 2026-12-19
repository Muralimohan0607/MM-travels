import { TourGuideExplanation, TourGuideRequestPayload } from '../types/tourGuide';

/**
 * Client service to fetch authoritative AI Local Tour Guide explanation
 */
export async function fetchTourGuideExplanation(
  payload: TourGuideRequestPayload
): Promise<TourGuideExplanation> {
  const res = await fetch('/api/tour-guide/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Tour guide explanation failed with status: ${res.status}`);
  }

  const data = await res.json();
  return data;
}

export type VoiceGuideState = 'idle' | 'loading' | 'playing' | 'paused' | 'stopped';

export class VoiceTourNarrator {
  private utterance: SpeechSynthesisUtterance | null = null;
  private state: VoiceGuideState = 'idle';
  private rate: number = 1.0;
  private onStateChange?: (state: VoiceGuideState) => void;
  private onProgress?: (charIndex: number, textLength: number) => void;

  constructor(
    onStateChange?: (state: VoiceGuideState) => void,
    onProgress?: (charIndex: number, textLength: number) => void
  ) {
    this.onStateChange = onStateChange;
    this.onProgress = onProgress;
  }

  public setRate(rate: number) {
    this.rate = rate;
    if (this.utterance && this.state === 'playing') {
      // Re-apply rate on the fly if needed
      this.utterance.rate = rate;
    }
  }

  public speak(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('[VoiceTourNarrator] SpeechSynthesis not supported in this browser');
      return;
    }

    this.stop();

    if (!text || text.trim().length === 0) return;

    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = this.rate;
    utter.pitch = 1.0;

    // Pick best English voice if available
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.includes('en-IN')) ||
      voices.find((v) => v.lang.includes('en-GB') || v.lang.includes('en-US')) ||
      voices[0];

    if (preferredVoice) {
      utter.voice = preferredVoice;
    }

    utter.onstart = () => {
      this.state = 'playing';
      this.onStateChange?.('playing');
    };

    utter.onpause = () => {
      this.state = 'paused';
      this.onStateChange?.('paused');
    };

    utter.onresume = () => {
      this.state = 'playing';
      this.onStateChange?.('playing');
    };

    utter.onend = () => {
      this.state = 'idle';
      this.onStateChange?.('idle');
      this.onProgress?.(text.length, text.length);
    };

    utter.onerror = (e) => {
      console.warn('[VoiceTourNarrator] Speech error:', e);
      this.state = 'idle';
      this.onStateChange?.('idle');
    };

    utter.onboundary = (e) => {
      if (e.charIndex !== undefined) {
        this.onProgress?.(e.charIndex, text.length);
      }
    };

    this.utterance = utter;
    window.speechSynthesis.speak(utter);
  }

  public pause() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      this.state = 'paused';
      this.onStateChange?.('paused');
    }
  }

  public resume() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      this.state = 'playing';
      this.onStateChange?.('playing');
    }
  }

  public stop() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.state = 'idle';
      this.onStateChange?.('idle');
    }
  }
}
