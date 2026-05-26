/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SteampunkAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private tickInterval: number | null = null;
  private isMuted: boolean = false;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      if (this.ambientGain) {
        this.ambientGain.gain.setValueAtTime(0, this.ctx?.currentTime || 0);
      }
    } else {
      if (this.ambientGain) {
        this.ambientGain.gain.setValueAtTime(0.04, this.ctx?.currentTime || 0);
      }
    }
    return this.isMuted;
  }

  getMuteState() {
    return this.isMuted;
  }

  playClick() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    // Brass wood block click
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(450, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);
  }

  playGearTick() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    // A light mechanical ratchet sound
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.02);

    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.03);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.03);
  }

  playSteamHiss() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const bufferSize = this.ctx.sampleRate * 1.2; // 1.2 seconds of white noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    // Filter white noise to sound like escaping high-pressure steam
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2000, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(500, this.ctx.currentTime + 1.2);
    filter.Q.value = 4.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, this.ctx.currentTime + 1.2);

    noiseNode.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noiseNode.start();
    noiseNode.stop(this.ctx.currentTime + 1.3);
  }

  playElectricity() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    // Electrical sparks (rapid crackles)
    const now = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const timeOffset = now + i * 0.04 + Math.random() * 0.01;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100 + Math.random() * 600, timeOffset);
      
      gain.gain.setValueAtTime(0.15, timeOffset);
      gain.gain.setValueAtTime(0.01, timeOffset + 0.02);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(timeOffset);
      osc.stop(timeOffset + 0.03);
    }
  }

  playLever() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const time = this.ctx.currentTime;
    // Layer 1: Low heavy gear thud
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(80, time);
    osc1.frequency.exponentialRampToValueAtTime(40, time + 0.2);
    gain1.gain.setValueAtTime(0.6, time);
    gain1.gain.exponentialRampToValueAtTime(0.005, time + 0.25);
    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);

    // Layer 2: Metallic ring clack
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(320, time);
    osc2.frequency.exponentialRampToValueAtTime(160, time + 0.1);
    gain2.gain.setValueAtTime(0.3, time);
    gain2.gain.setValueAtTime(0.01, time + 0.12);
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);

    osc1.start(time);
    osc1.stop(time + 0.3);
    osc2.start(time);
    osc2.stop(time + 0.15);
  }

  playSuccess() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    // A beautiful brass melody / ascending major-chord arpeggio
    const chord = [329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // E4, G4, C5, E5, G5, C6
    const now = this.ctx.currentTime;
    
    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      
      gain.gain.setValueAtTime(0.18, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.005, now + idx * 0.08 + 0.6);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.6);
    });

    // Back steam release
    setTimeout(() => {
      this.playSteamHiss();
    }, 150);
  }

  playFailure() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, time);
    osc.frequency.linearRampToValueAtTime(80, time + 0.3);

    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.45);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(time);
    osc.stop(time + 0.5);
  }

  startAmbient() {
    this.initCtx();
    if (!this.ctx) return;

    // Low mechanical humming loop
    if (this.ambientOsc) return;

    this.ambientOsc = this.ctx.createOscillator();
    this.ambientGain = this.ctx.createGain();

    this.ambientOsc.type = 'triangle';
    // Gentle binaural beat/hum
    this.ambientOsc.frequency.setValueAtTime(65.4, this.ctx.currentTime); // C2

    // Modulator for the hum to sound like spinning rotors
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    modulator.type = 'sine';
    modulator.frequency.value = 2; // 2Hz heartbeat of the machine
    modGain.gain.value = 10; // offset of 10Hz

    modulator.connect(modGain);
    modGain.connect(this.ambientOsc.frequency);

    this.ambientGain.gain.setValueAtTime(this.isMuted ? 0 : 0.04, this.ctx.currentTime);

    this.ambientOsc.connect(this.ambientGain);
    this.ambientGain.connect(this.ctx.destination);

    modulator.start();
    this.ambientOsc.start();

    // Set up a background clock ratchet tick-toc every 1.5 seconds
    this.tickInterval = window.setInterval(() => {
      if (this.isMuted) return;
      this.playClockworkTick();
    }, 1800);
  }

  stopAmbient() {
    if (this.ambientOsc) {
      try {
        this.ambientOsc.stop();
        this.ambientOsc.disconnect();
      } catch (e) {}
      this.ambientOsc = null;
    }
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.ambientGain) {
      this.ambientGain.disconnect();
      this.ambientGain = null;
    }
  }

  private playClockworkTick() {
    if (!this.ctx || this.isMuted) return;
    
    // Double click tick... toc...
    const now = this.ctx.currentTime;
    
    // Tick
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(320, now);
    osc1.frequency.exponentialRampToValueAtTime(10, now + 0.04);
    gain1.gain.setValueAtTime(0.012, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.05);

    // Toc 0.4s later
    setTimeout(() => {
      if (!this.ctx || this.isMuted) return;
      const nowToc = this.ctx.currentTime;
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(240, nowToc);
      osc2.frequency.exponentialRampToValueAtTime(10, nowToc + 0.04);
      gain2.gain.setValueAtTime(0.009, nowToc);
      gain2.gain.exponentialRampToValueAtTime(0.001, nowToc + 0.04);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(nowToc);
      osc2.stop(nowToc + 0.05);
    }, 400);
  }
}

export const sound = new SteampunkAudioEngine();
