// Sourthumbs.com — Live Interactive App Demos (Zero External Dependencies)
(function () {
  "use strict";

  const T = window.GuitarSharkTheory;
  const A = window.GuitarSharkAudio;

  function toast(msg) {
    const el = document.getElementById("st-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2000);
  }

  // ─── 1. GUITAR SHARK LIVE PLAYGROUND ─────────────────────────────────────
  function initGuitarSharkDemo() {
    if (!T || !A) return;

    // Tabs inside Guitar Shark widget
    const tabs = document.querySelectorAll("[data-gs-tab]");
    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.gsTab;
        tabs.forEach((b) => {
          const active = b.dataset.gsTab === target;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        document.querySelectorAll(".gs-pane").forEach((p) => {
          p.classList.toggle("active", p.id === `gs-pane-${target}`);
        });
      });
    });

    // Live Tuner
    let tuningId = "standard";
    let a4 = 440;
    let silentFrames = 0;
    const demoTunings = ["standard", "drop-d", "bass-5", "ukulele", "chromatic"];
    const pillsEl = document.getElementById("gs-tuning-pills");
    const stringsEl = document.getElementById("gs-strings");
    const stageEl = document.getElementById("gs-stage");
    const noteEl = document.getElementById("gs-note");
    const flatEl = document.getElementById("gs-flat");
    const sharpEl = document.getElementById("gs-sharp");
    const statusEl = document.getElementById("gs-status");
    const needleEl = document.getElementById("gs-needle");
    const hzEl = document.getElementById("gs-hz");
    const centsEl = document.getElementById("gs-cents");
    const rmsEl = document.getElementById("gs-rms");
    const micBtn = document.getElementById("gs-mic-btn");
    const a4Btn = document.getElementById("gs-a4-btn");

    const tuner = new A.MicTuner((reading) => {
      const pct = Math.min(100, Math.round(Math.sqrt(Math.max(0, reading.rms || 0)) * 220));
      rmsEl.style.width = `${pct}%`;

      if (!reading.frequency || reading.frequency <= 0) {
        silentFrames += 1;
        if (silentFrames >= 10) {
          noteEl.textContent = "—";
          hzEl.textContent = "--.- Hz";
          centsEl.textContent = "0 ¢";
          needleEl.style.left = "50%";
          stageEl.classList.remove("in-tune");
          flatEl.className = "gs-arrow";
          sharpEl.className = "gs-arrow";
          if (tuner.running) {
            statusEl.textContent = "Listening — pluck a string or sing a note";
            statusEl.style.color = "var(--gs-steel)";
          }
        }
        return;
      }
      silentFrames = 0;

      const preset = T.TUNINGS[tuningId];
      const freq = reading.frequency;
      hzEl.textContent = `${freq.toFixed(1)} Hz`;

      let label = "";
      let cents = 0;
      let activeIdx = -1;
      if (preset.strings.length) {
        let best = Infinity;
        preset.strings.forEach((s, i) => {
          const d = Math.abs(1200 * Math.log2(freq / T.midiToFreq(s.midi, a4)));
          if (d < best) { best = d; activeIdx = i; }
        });
        const st = preset.strings[activeIdx];
        label = st.name;
        cents = 1200 * Math.log2(freq / T.midiToFreq(st.midi, a4));
      } else {
        const info = T.freqToNoteInfo(freq, a4, false);
        if (!info) return;
        label = info.label;
        cents = info.cents;
      }

      noteEl.textContent = label;
      const rc = Math.round(cents);
      centsEl.textContent = `${rc > 0 ? "+" : ""}${rc} ¢`;
      needleEl.style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
      const inTune = Math.abs(cents) <= 4;
      stageEl.classList.toggle("in-tune", inTune);
      flatEl.className = "gs-arrow" + (cents < -4 ? " flat" : "");
      sharpEl.className = "gs-arrow" + (cents > 4 ? " sharp" : "");
      statusEl.textContent = inTune ? "In tune!" : cents < 0 ? "Tune up (flat)" : "Tune down (sharp)";
      statusEl.style.color = inTune ? "var(--gs-teal)" : cents < 0 ? "var(--gs-amber)" : "var(--gs-coral)";

      stringsEl.querySelectorAll(".gs-str").forEach((b, i) => b.classList.toggle("active", i === activeIdx));
    });

    function renderTuningUI() {
      pillsEl.innerHTML = "";
      demoTunings.forEach((k) => {
        const p = T.TUNINGS[k];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "gs-pill" + (k === tuningId ? " active" : "");
        b.textContent = p.shortName;
        b.addEventListener("click", () => {
          tuningId = k;
          renderTuningUI();
          if (tuner.running) tuner.setOptions({ minFreq: p.minFreq, maxFreq: p.maxFreq });
        });
        pillsEl.appendChild(b);
      });

      stringsEl.innerHTML = "";
      const preset = T.TUNINGS[tuningId];
      if (!preset.strings.length) {
        const note = document.createElement("span");
        note.style.cssText = "font-size:0.82rem;color:var(--gs-steel)";
        note.textContent = "Chromatic mode — tracks any pitch from 27 Hz (B0) to 2,200 Hz.";
        stringsEl.appendChild(note);
        return;
      }
      preset.strings.forEach((st) => {
        const freq = T.midiToFreq(st.midi, a4);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gs-str";
        btn.title = `Hear ${st.name} (${freq.toFixed(1)} Hz)`;
        const strong = document.createElement("strong");
        strong.textContent = st.name;
        const sub = document.createElement("span");
        sub.textContent = `${freq.toFixed(1)} Hz`;
        btn.append(strong, sub);
        btn.addEventListener("click", () => {
          A.playPluck(freq, 1.5, 0.26);
          noteEl.textContent = st.name;
          hzEl.textContent = `${freq.toFixed(1)} Hz`;
          centsEl.textContent = "Ref";
          statusEl.textContent = `Reference tone: ${st.name}`;
          statusEl.style.color = "var(--gs-teal)";
        });
        stringsEl.appendChild(btn);
      });
    }

    micBtn.addEventListener("click", async () => {
      if (tuner.running) {
        tuner.stop();
        rmsEl.style.width = "0%";
        micBtn.textContent = "Start Live Mic Tuner";
        micBtn.className = "gs-btn gs-btn-primary";
        statusEl.textContent = "Mic stopped — click any string pill for a reference tone";
        statusEl.style.color = "var(--gs-steel)";
      } else {
        const p = T.TUNINGS[tuningId];
        tuner.setOptions({ minFreq: p.minFreq, maxFreq: p.maxFreq });
        try {
          await tuner.start();
          micBtn.textContent = "Stop Live Mic";
          micBtn.className = "gs-btn gs-btn-danger";
          statusEl.textContent = "Listening — pluck a string or hum a note";
          statusEl.style.color = "var(--gs-teal)";
        } catch (err) {
          statusEl.textContent = "Microphone permission declined — click any string below to hear reference tones";
          statusEl.style.color = "var(--gs-coral)";
        }
      }
    });

    a4Btn.addEventListener("click", () => {
      a4 = a4 === 440 ? 432 : 440;
      a4Btn.textContent = `A4 = ${a4} Hz`;
      renderTuningUI();
      toast(`Reference pitch set to A4 = ${a4} Hz`);
    });

    renderTuningUI();

    // Live Metronome
    let bpm = 96;
    let metroSound = "woodblock";
    let taps = [];
    const bpmEl = document.getElementById("gs-bpm");
    const dotsEl = document.getElementById("gs-dots");
    const metroStatus = document.getElementById("gs-metro-status");
    const slider = document.getElementById("gs-bpm-slider");
    const metroBtn = document.getElementById("gs-metro-btn");
    const tapBtn = document.getElementById("gs-tap-btn");

    function renderDots(lit = -1) {
      dotsEl.innerHTML = "";
      for (let i = 0; i < 4; i++) {
        const d = document.createElement("div");
        d.className = "gs-dot" + (i === 0 ? " accent" : "") + (i === lit ? " lit" : "");
        dotsEl.appendChild(d);
      }
    }
    const metro = new A.MetronomeEngine(({ beatIndex }) => renderDots(beatIndex));

    slider.addEventListener("input", () => {
      bpm = Number(slider.value);
      bpmEl.textContent = String(bpm);
      metro.configure({ bpm });
    });

    metroBtn.addEventListener("click", async () => {
      if (metro.running) {
        metro.stop();
        metroBtn.textContent = "Start Metronome";
        metroBtn.className = "gs-btn gs-btn-primary";
        renderDots(-1);
      } else {
        metro.configure({ bpm, beatsPerBar: 4, subdivision: 1, sound: metroSound });
        await metro.start();
        metroBtn.textContent = "Stop Metronome";
        metroBtn.className = "gs-btn gs-btn-danger";
      }
    });

    tapBtn.addEventListener("click", () => {
      const now = performance.now();
      if (taps.length && now - taps[taps.length - 1] > 2200) taps = [];
      taps.push(now);
      if (taps.length > 6) taps.shift();
      if (taps.length >= 2) {
        let sum = 0;
        for (let i = 1; i < taps.length; i++) sum += taps[i] - taps[i - 1];
        bpm = Math.max(40, Math.min(220, Math.round(60000 / (sum / (taps.length - 1)))));
        bpmEl.textContent = String(bpm);
        slider.value = String(bpm);
        metro.configure({ bpm });
      }
    });

    document.querySelectorAll("#gs-sound-pills [data-sound]").forEach((btn) => {
      btn.addEventListener("click", () => {
        metroSound = btn.dataset.sound;
        document.querySelectorAll("#gs-sound-pills [data-sound]").forEach((b) => b.classList.toggle("active", b === btn));
        metro.configure({ sound: metroSound });
        const nice = metroSound.charAt(0).toUpperCase() + metroSound.slice(1);
        metroStatus.textContent = `4/4 · ${nice}`;
      });
    });
    renderDots(-1);

    // Quick Capo Finder
    const capoIn = document.getElementById("gs-capo-input");
    const capoOut = document.getElementById("gs-capo-out");
    const capoPlay = document.getElementById("gs-capo-play");

    function renderCapo() {
      const recs = T.recommendCapo(capoIn.value);
      capoOut.innerHTML = "";
      capoPlay.innerHTML = "";
      if (!recs.length) {
        capoOut.textContent = "Enter chord names like Bb F Gm Eb";
        return;
      }
      const best = recs[0];
      const lbl = document.createElement("div");
      lbl.style.cssText = "font-size:0.78rem;font-weight:700;color:#8CF5E5;text-transform:uppercase;letter-spacing:0.05em";
      lbl.textContent = best.capo === 0 ? "Best: No Capo (Open)" : `Best: Capo Fret ${best.capo} (${best.easyCount}/${best.total} open shapes)`;

      const shapes = document.createElement("div");
      shapes.className = "gs-capo-shapes";
      shapes.textContent = best.shapes.map((s) => s.shape).join("  –  ");

      const sub = document.createElement("div");
      sub.style.cssText = "font-size:0.8rem;color:var(--gs-steel)";
      sub.textContent = `Sounds as: ${best.shapes.map((s) => s.sounding).join(" – ")} · Click a chord below to hear it`;
      capoOut.append(lbl, shapes, sub);

      const seen = new Set();
      best.shapes.forEach((s) => {
        if (seen.has(s.shape)) return;
        seen.add(s.shape);
        const parsed = T.parseChordSymbol(s.shape);
        const v = parsed && T.getChordVoicing(parsed.rootName, parsed.quality);
        if (!v) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "gs-btn gs-btn-ghost";
        b.textContent = `♪ ${v.name}`;
        b.addEventListener("click", () => A.playChord(T.voicingToFrequencies(v.frets)));
        capoPlay.appendChild(b);
      });
    }

    capoIn.addEventListener("input", renderCapo);
    document.querySelectorAll("#gs-capo-presets [data-chords]").forEach((btn) => {
      btn.addEventListener("click", () => {
        capoIn.value = btn.dataset.chords;
        renderCapo();
      });
    });
    renderCapo();
  }

  // ─── 2. PROOFCAM LIVE TAMPER & FINGERPRINT LAB ───────────────────────────
  function initProofCamLab() {
    const canvas = document.getElementById("pc-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const verdictEl = document.getElementById("pc-verdict");
    const verdictHead = document.getElementById("pc-verdict-head");
    const verdictBody = document.getElementById("pc-verdict-body");
    const shaEl = document.getElementById("pc-sha");
    const wmEl = document.getElementById("pc-wm");
    const fileInput = document.getElementById("pc-local-file");

    const MODES = {
      original: {
        cls: "exact",
        head: "✓ Exact signed original",
        body: "Hardware Secure Enclave signature (COSE_Sign1), exact SHA-256 pixel hash, and invisible watermark all match @sourthumbs.",
        wm: "100% tile match · BTC OTS ✓",
      },
      screenshot: {
        cls: "match",
        head: "≈ Close match to a signed original",
        body: "Re-encoding changed the raw file hash, but ProofCam's resilient invisible watermark survived compression and linked back to the signed capture.",
        wm: "94% tile match · Recompressed",
      },
      filter: {
        cls: "warn",
        head: "⚠ Edited version of a signed capture",
        body: "Color grading altered the pixels from the hardware-signed original. ProofCam flags the modification while preserving attribution.",
        wm: "78% tile match · Pixels altered",
      },
      spoof: {
        cls: "danger",
        head: "✕ No valid ProofCam signature",
        body: "Synthetic pixel replacement broke both the cryptographic signature and the invisible tile watermark — flagged immediately as unverified.",
        wm: "0% tile match · Signature invalid",
      },
    };

    function drawScene(mode) {
      const w = canvas.width;
      const h = canvas.height;
      ctx.save();

      // Vibrant Film-Candy sunset hill-country scene
      const sky = ctx.createLinearGradient(0, 0, w, h);
      if (mode === "filter") {
        sky.addColorStop(0, "#1E1B4B");
        sky.addColorStop(0.55, "#BE185D");
        sky.addColorStop(1, "#F59E0B");
      } else {
        sky.addColorStop(0, "#5037CF");
        sky.addColorStop(0.5, "#FA95C9");
        sky.addColorStop(1, "#FFD84A");
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun
      ctx.beginPath();
      ctx.arc(mode === "spoof" ? 130 : 415, 92, 46, 0, Math.PI * 2);
      ctx.fillStyle = mode === "spoof" ? "#FF3B5C" : "#FFF6B8";
      ctx.fill();

      // Layered hills
      ctx.fillStyle = mode === "filter" ? "#312E81" : "#35267A";
      ctx.beginPath();
      ctx.moveTo(0, 210);
      ctx.quadraticCurveTo(150, 130, 320, 195);
      ctx.quadraticCurveTo(450, 240, w, 170);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = mode === "filter" ? "#0F172A" : "#201C32";
      ctx.beginPath();
      ctx.moveTo(0, 248);
      ctx.quadraticCurveTo(210, 192, 390, 245);
      ctx.quadraticCurveTo(490, 270, w, 224);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Subtle watermark tile visualization
      if (mode !== "spoof") {
        ctx.strokeStyle = mode === "original" ? "rgba(166, 233, 213, 0.28)" : "rgba(255, 255, 255, 0.16)";
        ctx.lineWidth = 1;
        for (let x = 28; x < w; x += 56) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 28; y < h; y += 56) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      }

      // Compression artifacts or AI spoof overlay
      if (mode === "screenshot") {
        ctx.fillStyle = "rgba(255,255,255,0.06)";
        for (let x = 0; x < w; x += 16) {
          for (let y = 0; y < h; y += 16) {
            if ((x + y) % 32 === 0) ctx.fillRect(x, y, 8, 8);
          }
        }
      } else if (mode === "spoof") {
        ctx.fillStyle = "rgba(255, 59, 92, 0.22)";
        ctx.fillRect(190, 62, 185, 130);
        ctx.strokeStyle = "#FFE5E9";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.strokeRect(190, 62, 185, 130);
        ctx.setLineDash([]);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 14px ui-monospace, monospace";
        ctx.fillText("SYNTHETIC PATCH", 215, 132);
      }

      // Corner capture badge
      ctx.fillStyle = "rgba(32, 28, 50, 0.84)";
      ctx.fillRect(16, 16, 214, 30);
      ctx.fillStyle = mode === "spoof" ? "#FF9CAE" : "#A6E9D5";
      ctx.font = "bold 12px ui-monospace, monospace";
      ctx.fillText(mode === "spoof" ? "UNVERIFIED · TAMPERED" : "PROOFCAM · SIGNED CAPTURE", 26, 35);

      ctx.restore();
    }

    async function sha256Hex(buffer) {
      if (!window.crypto || !window.crypto.subtle) {
        return "local-demo-digest (HTTPS required)";
      }
      const digest = await window.crypto.subtle.digest("SHA-256", buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }

    async function setMode(mode) {
      drawScene(mode);
      const info = MODES[mode];
      verdictEl.className = `pc-verdict ${info.cls}`;
      verdictHead.textContent = info.head;
      verdictBody.textContent = info.body;
      wmEl.textContent = info.wm;

      document.querySelectorAll("[data-pc-mode]").forEach((b) => b.classList.toggle("active", b.dataset.pcMode === mode));

      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer;
      const hash = await sha256Hex(pixels);
      shaEl.textContent = `${hash.slice(0, 16)}…${hash.slice(-8)}`;
    }

    document.querySelectorAll("[data-pc-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setMode(btn.dataset.pcMode));
    });

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const buf = await file.arrayBuffer();
      const hash = await sha256Hex(buf);

      // Draw local preview onto canvas
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "#1C1830";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
        URL.revokeObjectURL(url);
      };
      img.src = url;

      document.querySelectorAll("[data-pc-mode]").forEach((b) => b.classList.remove("active"));
      verdictEl.className = "pc-verdict match";
      verdictHead.textContent = `🔒 Hashed locally: ${file.name}`;
      verdictBody.textContent = "Computed 100% on your device with zero bytes uploaded. Open proofcam.me to check this photo against signed Secure Enclave records.";
      shaEl.textContent = `${hash.slice(0, 16)}…${hash.slice(-8)}`;
      wmEl.textContent = `${(file.size / 1024).toFixed(1)} KB · Local only`;
      toast("Photo hashed 100% locally — zero bytes uploaded");
    });

    setMode("original");
  }

  // ─── 3. COPY BUTTONS ─────────────────────────────────────────────────────
  function initCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.dataset.copy;
        try {
          await navigator.clipboard.writeText(text);
          toast("Copied clone command!");
        } catch {
          toast("Select and copy the command");
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initGuitarSharkDemo();
    initProofCamLab();
    initCopyButtons();
  });
})();
