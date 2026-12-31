// Guitar Shark — Shared Web Audio Engine (Zero Dependencies)
// YIN Pitch Detection (27-2200 Hz, adaptive 8192 window for bass) + Plucked String Synth + Lookahead Metronome/Speed Trainer

(function (global) {
  "use strict";

  let sharedAudioCtx = null;
  function getAudioCtx() {
    if (!sharedAudioCtx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      sharedAudioCtx = new AC();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  }

  // Warm acoustic-style plucked string synthesis (filtered harmonics + natural decay)
  function playPluck(freq, durationSec = 1.6, gainLevel = 0.24, delaySec = 0) {
    if (!freq || freq < 24 || freq > 4200) return;
    const ctx = getAudioCtx();
    const now = ctx.currentTime + delaySec;

    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(freq * 7, 5200), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.8, 320), now + durationSec);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    const osc1 = ctx.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.28, now);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
  }

  function playChord(frequencies, durationSec = 1.8) {
    frequencies.forEach((f, idx) => {
      playPluck(f, durationSec, 0.16, idx * 0.038);
    });
  }

  function recommendedFftSize(minFreq, sampleRate) {
    const needed = Math.ceil((2.5 * Math.max(8000, sampleRate || 48000)) / Math.max(24, minFreq || 27));
    let p = 2048;
    while (p < needed && p < 32768) p *= 2;
    return Math.min(32768, Math.max(4096, p));
  }

  // YIN Pitch Detection with high-SR decimation, sub-harmonic bass check, and parabolic interpolation
  function detectPitchYIN(buffer, sampleRate, opts = {}) {
    const threshold = opts.threshold ?? 0.14;
    const minFreq = opts.minFreq ?? 27;
    const maxFreq = opts.maxFreq ?? 2200;
    const rmsFloor = opts.rmsFloor ?? 0.0035;

    const len = buffer.length;
    if (len < 512 || !sampleRate || sampleRate <= 0) {
      return { frequency: 0, confidence: 0, rms: 0 };
    }

    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < len; i++) {
      const v = buffer[i];
      sumSq += v * v;
      const av = Math.abs(v);
      if (av > peak) peak = av;
    }
    const rms = Math.sqrt(sumSq / len);
    if (rms < rmsFloor || peak < 1e-5) {
      return { frequency: 0, confidence: 0, rms };
    }

    // Boxcar anti-alias + integer decimation for 88.2/96/192 kHz studio interfaces
    const decim = sampleRate > 64000 ? Math.max(2, Math.round(sampleRate / 48000)) : 1;
    let work = buffer;
    let effSr = sampleRate;
    if (decim > 1) {
      const outLen = Math.floor(len / decim);
      work = new Float32Array(outLen);
      const inv = 1 / decim;
      for (let i = 0; i < outLen; i++) {
        let s = 0;
        const base = i * decim;
        for (let k = 0; k < decim; k++) s += buffer[base + k];
        work[i] = s * inv;
      }
      effSr = sampleRate / decim;
    }

    const n = work.length;
    const half = Math.floor(n / 2);
    const minTau = Math.max(2, Math.floor(effSr / maxFreq));
    const maxTau = Math.min(half - 1, Math.ceil(effSr / minFreq));
    if (maxTau <= minTau || half < 4) return { frequency: 0, confidence: 0, rms };

    let workPeak = 0;
    for (let i = 0; i < n; i++) {
      const av = Math.abs(work[i]);
      if (av > workPeak) workPeak = av;
    }
    if (workPeak < 1e-5) return { frequency: 0, confidence: 0, rms };

    const invPeak = 1 / workPeak;
    const norm = new Float32Array(n);
    for (let i = 0; i < n; i++) norm[i] = work[i] * invPeak;

    const diff = new Float32Array(maxTau + 1);
    for (let tau = 1; tau <= maxTau; tau++) {
      let sum = 0;
      for (let i = 0; i < half; i++) {
        const d = norm[i] - norm[i + tau];
        sum += d * d;
      }
      diff[tau] = sum;
    }

    const cmndf = new Float32Array(maxTau + 1);
    cmndf[0] = 1;
    let running = 0;
    for (let tau = 1; tau <= maxTau; tau++) {
      running += diff[tau];
      cmndf[tau] = running > 0 ? (diff[tau] * tau) / running : 1;
    }

    let tauEstimate = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmndf[tau] < threshold) {
        while (tau < maxTau && cmndf[tau + 1] < cmndf[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }

    if (tauEstimate < minTau) {
      return { frequency: 0, confidence: 0, rms };
    }

    // Sub-harmonic check for harmonic-dominant bass strings
    const baseVal = cmndf[tauEstimate];
    for (const mult of [2, 3]) {
      const center = tauEstimate * mult;
      if (center >= maxTau) break;
      const lo = Math.max(minTau, center - 3);
      const hi = Math.min(maxTau, center + 3);
      let bestT = lo;
      for (let t = lo + 1; t <= hi; t++) {
        if (cmndf[t] < cmndf[bestT]) bestT = t;
      }
      while (bestT < maxTau && cmndf[bestT + 1] < cmndf[bestT]) bestT++;
      while (bestT > minTau && cmndf[bestT - 1] < cmndf[bestT]) bestT--;
      const subVal = cmndf[bestT];
      if (subVal < threshold && subVal < baseVal * 0.55 && (baseVal - subVal) > 0.015) {
        tauEstimate = bestT;
        break;
      }
    }

    let betterTau = tauEstimate;
    if (tauEstimate > 1 && tauEstimate < maxTau) {
      const s0 = cmndf[tauEstimate - 1];
      const s1 = cmndf[tauEstimate];
      const s2 = cmndf[tauEstimate + 1];
      const denom = 2 * s1 - s2 - s0;
      if (Math.abs(denom) > 1e-10) {
        betterTau = tauEstimate + (s2 - s0) / (2 * denom);
      }
    }

    const frequency = effSr / betterTau;
    const confidence = Math.max(0, Math.min(1, 1 - cmndf[tauEstimate]));
    if (frequency < minFreq || frequency > maxFreq || confidence < 0.78) {
      return { frequency: 0, confidence: 0, rms };
    }

    return { frequency, confidence, rms };
  }

  class MicTuner {
    constructor(onReading, opts = {}) {
      this.onReading = onReading;
      this.opts = opts;
      this.running = false;
      this.stream = null;
      this.source = null;
      this.analyser = null;
      this.rafId = null;
      this.medianBuf = [];
      this.emaFreq = 0;
      this.silentFrames = 0;
    }

    resetSmoother() {
      this.medianBuf = [];
      this.emaFreq = 0;
      this.silentFrames = 0;
    }

    setOptions(opts) {
      this.opts = Object.assign({}, this.opts, opts);
      this.resetSmoother();
      if (this.analyser) {
        const ctx = getAudioCtx();
        const wantSize = recommendedFftSize(this.opts.minFreq || 50, ctx.sampleRate);
        if (this.analyser.fftSize !== wantSize) {
          this.analyser.fftSize = wantSize;
          this.buffer = new Float32Array(wantSize);
        }
      }
    }

    async start() {
      if (this.running) return;
      const ctx = getAudioCtx();
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      this.source = ctx.createMediaStreamSource(this.stream);
      this.analyser = ctx.createAnalyser();
      const fftSize = recommendedFftSize(this.opts.minFreq || 50, ctx.sampleRate);
      this.analyser.fftSize = fftSize;
      this.analyser.smoothingTimeConstant = 0;
      this.source.connect(this.analyser);
      this.buffer = new Float32Array(fftSize);
      this.running = true;
      this.resetSmoother();

      let lastAnalyzeTs = 0;
      const loop = (ts) => {
        if (!this.running) return;
        // Throttle YIN analysis to ~20 Hz (50ms) to keep mobile & bass CPU cool
        if (ts - lastAnalyzeTs >= 50) {
          lastAnalyzeTs = ts;
          this.analyser.getFloatTimeDomainData(this.buffer);
          const res = detectPitchYIN(this.buffer, ctx.sampleRate, this.opts);
          if (res.frequency > 0) {
            this.silentFrames = 0;
            this.medianBuf.push(res.frequency);
            if (this.medianBuf.length > 5) this.medianBuf.shift();
            const sorted = this.medianBuf.slice().sort((a, b) => a - b);
            const med = sorted[Math.floor(sorted.length / 2)];
            if (this.emaFreq === 0 || Math.abs(med - this.emaFreq) / this.emaFreq > 0.06) {
              this.emaFreq = med;
            } else {
              const deltaRatio = Math.abs(med - this.emaFreq) / this.emaFreq;
              const alpha = deltaRatio < 0.004 ? 0.16 : 0.36;
              this.emaFreq = alpha * med + (1 - alpha) * this.emaFreq;
            }
            this.onReading({
              frequency: this.emaFreq,
              confidence: res.confidence,
              rms: res.rms,
            });
          } else {
            this.silentFrames += 1;
            if (this.silentFrames >= 8) this.resetSmoother();
            this.onReading({ frequency: 0, confidence: 0, rms: res.rms });
          }
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = null;
      if (this.source) {
        try { this.source.disconnect(); } catch (_) {}
        this.source = null;
      }
      if (this.stream) {
        this.stream.getTracks().forEach((t) => t.stop());
        this.stream = null;
      }
      this.analyser = null;
    }
  }

  class MetronomeEngine {
    constructor(onBeat) {
      this.onBeat = onBeat;
      this.running = false;
      this.bpm = 90;
      this.beatsPerBar = 4;
      this.subdivision = 1; // 1=quarter, 2=eighth, 3=triplet, 4=sixteenth
      this.sound = "woodblock";
      this.speedTrainer = false;
      this.startBpm = 70;
      this.targetBpm = 110;
      this.stepBpm = 5;
      this.barsPerPhrase = 4;

      this.currentStep = 0;
      this.barCount = 0;
      this.phraseCount = 1;
      this.nextNoteTime = 0;
      this.timerId = null;
    }

    configure(cfg) {
      Object.assign(this, cfg);
      this.bpm = Math.max(30, Math.min(300, Number(this.bpm) || 90));
      this.startBpm = Math.max(30, Math.min(300, Number(this.startBpm) || 70));
      this.targetBpm = Math.max(30, Math.min(300, Number(this.targetBpm) || 110));
      this.stepBpm = Math.max(0, Math.min(30, Number(this.stepBpm) || 0));
      this.barsPerPhrase = Math.max(1, Math.min(32, Number(this.barsPerPhrase) || 4));
    }

    scheduleClick(time, isDownbeat, isMainBeat) {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      let freq = 880;
      if (this.sound === "woodblock") {
        osc.type = "triangle";
        freq = isDownbeat ? 1150 : isMainBeat ? 820 : 620;
      } else if (this.sound === "cowbell") {
        osc.type = "square";
        freq = isDownbeat ? 780 : isMainBeat ? 540 : 420;
      } else {
        osc.type = "sine";
        freq = isDownbeat ? 1320 : isMainBeat ? 960 : 680;
      }

      const vol = isDownbeat ? 0.34 : isMainBeat ? 0.22 : 0.11;
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.055);
    }

    async start() {
      if (this.running) return;
      const ctx = getAudioCtx();
      if (ctx.state === "suspended") {
        await ctx.resume().catch(() => {});
      }
      this.running = true;
      if (this.speedTrainer) {
        this.bpm = this.startBpm;
      }
      this.currentStep = 0;
      this.barCount = 0;
      this.phraseCount = 1;
      this.nextNoteTime = ctx.currentTime + 0.04;

      const scheduleAhead = 0.12;
      const tick = () => {
        if (!this.running) return;
        const now = ctx.currentTime;
        while (this.nextNoteTime < now + scheduleAhead) {
          const stepsPerBar = this.beatsPerBar * this.subdivision;
          const stepInBar = this.currentStep % stepsPerBar;
          const isMainBeat = stepInBar % this.subdivision === 0;
          const beatIndex = Math.floor(stepInBar / this.subdivision);
          const isDownbeat = stepInBar === 0;

          if (isDownbeat && this.currentStep > 0) {
            this.barCount += 1;
            if (this.speedTrainer && this.barCount >= this.barsPerPhrase) {
              this.barCount = 0;
              this.phraseCount += 1;
              if (this.stepBpm > 0 && this.bpm < this.targetBpm) {
                this.bpm = Math.min(this.targetBpm, this.bpm + this.stepBpm);
              }
            }
          }

          this.scheduleClick(this.nextNoteTime, isDownbeat, isMainBeat);

          const snapBeat = beatIndex;
          const snapMain = isMainBeat;
          const snapBpm = this.bpm;
          const snapBar = this.barCount + 1;
          const snapPhrase = this.phraseCount;
          const delayMs = Math.max(0, (this.nextNoteTime - now) * 1000);
          setTimeout(() => {
            if (this.running && snapMain) {
              this.onBeat({
                beatIndex: snapBeat,
                bpm: snapBpm,
                barInPhrase: snapBar,
                phrase: snapPhrase,
              });
            }
          }, delayMs);

          const secPerSub = 60 / this.bpm / this.subdivision;
          this.nextNoteTime += secPerSub;
          this.currentStep += 1;
        }
        this.timerId = setTimeout(tick, 25);
      };
      tick();
    }

    stop() {
      this.running = false;
      if (this.timerId) clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  global.GuitarSharkAudio = {
    playPluck,
    playChord,
    recommendedFftSize,
    detectPitchYIN,
    MicTuner,
    MetronomeEngine,
  };
})(typeof window !== "undefined" ? window : globalThis);
