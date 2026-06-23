/**
 * Simple 8-bit Web Audio Synthesizer for Retro Game Effects.
 * Generates square/triangle wave notes fully in the client browser.
 */

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private initCtx() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    } catch (e) {
      console.warn("AudioContext init skipped", e);
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = "square", volume: number = 0.08) {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      // Retro envelope
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {
      console.warn("Audio Context failure", e);
    }
  }

  public playSelect() {
    // Light high-pitched bleep
    this.playTone(880, 0.08, "triangle", 0.05);
  }

  public playMove() {
    // Classic short sliding step note
    this.playTone(440, 0.12, "square", 0.06);
  }

  public playCapture() {
    if (!this.enabled) return;
    try {
      this.initCtx();
      if (!this.ctx) return;

      const time = this.ctx.currentTime;
      const duration = 0.25;

      // Noise simulation for explosion capture effect
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(400, time);
      filter.frequency.exponentialRampToValueAtTime(10, time + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start();
      noise.stop(time + duration);

      // Add a low metallic thump osc underneath
      this.playTone(110, 0.15, "sawtooth", 0.08);
    } catch (_) {}
  }

  public playCheck() {
    // Alternating beep beep
    this.playTone(587.33, 0.15, "square", 0.08);
    setTimeout(() => {
      this.playTone(587.33, 0.15, "square", 0.08);
    }, 120);
  }

  public playGameOver(win: boolean) {
    if (win) {
      // Victory fanfare (arpeggio)
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        setTimeout(() => {
          this.playTone(freq, 0.35, "square", 0.06);
        }, idx * 150);
      });
    } else {
      // Defeat tone (descending sad)
      const notes = [392.00, 349.23, 311.13, 220.00];
      notes.forEach((freq, idx) => {
        setTimeout(() => {
          this.playTone(freq, 0.45, "square", 0.07);
        }, idx * 200);
      });
    }
  }

  public playTick() {
    this.playTone(1200, 0.03, "sine", 0.05);
  }

  public playChime() {
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 0.4, "triangle", 0.07);
      }, idx * 80);
    });
  }

  public playTimerHurt() {
    this.playTone(180, 0.3, "sawtooth", 0.08);
    setTimeout(() => {
      this.playTone(120, 0.4, "sawtooth", 0.08);
    }, 150);
  }
}

export const retroAudio = new RetroAudioEngine();
