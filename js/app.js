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

    setMode("original");
  }

  // ─── 3. PAPERKEEP LIVE SCAN, ENHANCE & SIGN STUDIO ──────────────────────
  function initPaperkeepDemo() {
    const canvas = document.getElementById("pk-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const expSlider = document.getElementById("pk-exp");
    const conSlider = document.getElementById("pk-con");
    const expVal = document.getElementById("pk-exp-val");
    const conVal = document.getElementById("pk-con-val");
    const sigToggle = document.getElementById("pk-sig-toggle");
    const sigSmaller = document.getElementById("pk-sig-smaller");
    const sigLarger = document.getElementById("pk-sig-larger");
    const copyOCRBtn = document.getElementById("pk-copy-ocr");
    const hintEl = document.getElementById("pk-stage-hint");

    const DOCS = {
      receipt: {
        header: "COMMUNITY PHARMACY",
        sub: "MAIN ST · BOERNE, TX · 01/01/2027",
        lines: [
          "Prescription Refill (90-Day)     $14.50",
          "Vitamin D3 2000 IU               $12.25",
          "Subtotal                         $26.75",
          "TOTAL PAID                       $26.75",
        ],
        footer: "Thank you · FSA/HSA Eligible Receipt",
        ocr: "COMMUNITY PHARMACY\nMAIN ST · BOERNE, TX · 01/01/2027\nPrescription Refill (90-Day)  $14.50\nVitamin D3 2000 IU  $12.25\nTOTAL PAID  $26.75",
      },
      card: {
        header: "MEDICARE HEALTH INSURANCE",
        sub: "SAMPLE DUAL-SIDED CARD · PRINT ON 1 SHEET",
        lines: [
          "Name: JANE A. SAMPLE",
          "Hospital (Part A)       Effective 01/01/2024",
          "Medical  (Part B)       Effective 01/01/2024",
          "Back Side: Member Services 1-800-555-0199",
        ],
        footer: "Front & Back Combined · Letter / A4 Ready",
        ocr: "MEDICARE HEALTH INSURANCE\nName: JANE A. SAMPLE\nHospital (Part A) Effective 01/01/2024\nMedical (Part B) Effective 01/01/2024\nMember Services 1-800-555-0199",
      },
      letter: {
        header: "FAMILY WELLNESS CLINIC",
        sub: "ANNUAL VISIT SUMMARY · DR. E. MORALES",
        lines: [
          "Blood Pressure: 118 / 74 mmHg (Normal)",
          "Lab Panel: All markers within target range",
          "Next Routine Checkup: July 2027",
          "Patient Acknowledgment Signature Below:",
        ],
        footer: "Export as Searchable PDF or Word (.docx)",
        ocr: "FAMILY WELLNESS CLINIC\nANNUAL VISIT SUMMARY · DR. E. MORALES\nBlood Pressure: 118 / 74 mmHg (Normal)\nLab Panel: All markers within target range\nNext Routine Checkup: July 2027",
      },
    };

    const state = {
      docKey: "receipt",
      look: "crisp",
      exposure: 0.2,
      contrast: 1.15,
      ink: "#161616",
      showSig: true,
      sigX: 356,
      sigY: 254,
      sigScale: 1.0,
      dragging: false,
      dragOffsetX: 0,
      dragOffsetY: 0,
    };

    // Smooth cursive fountain-pen vector signature strokes (matches Paperkeep's vector ink model)
    const SIG_STROKES = [
      [[0.04, 0.68], [0.09, 0.24], [0.16, 0.16], [0.14, 0.56], [0.09, 0.72], [0.18, 0.64], [0.25, 0.44], [0.30, 0.62], [0.36, 0.46], [0.42, 0.62], [0.49, 0.44], [0.55, 0.62], [0.64, 0.24], [0.61, 0.62], [0.70, 0.50], [0.77, 0.60], [0.87, 0.50], [0.95, 0.54]],
      [[0.12, 0.84], [0.48, 0.77], [0.94, 0.74]],
    ];

    function sigBox() {
      const w = 136 * state.sigScale;
      const h = 44 * state.sigScale;
      return { x: state.sigX - w / 2, y: state.sigY - h / 2, w, h };
    }

    function drawPaperkeep() {
      const w = canvas.width;
      const h = canvas.height;
      const doc = DOCS[state.docKey];

      // Desk background with subtle archival tone
      ctx.save();
      ctx.fillStyle = state.look === "original" ? "#D6CBB8" : "#E8E3D8";
      ctx.fillRect(0, 0, w, h);

      // Paper sheet geometry (leaves clean archival margin below for the drag hint pill)
      const px = 44, py = 18, pw = w - 88, ph = h - 58;

      // Soft shadow under scanned page
      ctx.shadowColor = "rgba(22, 32, 29, 0.16)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = state.look === "original" ? "#F2EBDC" : "#FFFFFF";
      ctx.fillRect(px, py, pw, ph);
      ctx.shadowColor = "transparent";

      // Subtle original-photo shadow gradient if "Original Photo" look is active
      if (state.look === "original") {
        const shade = ctx.createLinearGradient(px, py, px + pw, py + ph);
        shade.addColorStop(0, "rgba(120, 95, 60, 0.14)");
        shade.addColorStop(0.55, "rgba(255, 255, 255, 0.0)");
        shade.addColorStop(1, "rgba(80, 62, 42, 0.16)");
        ctx.fillStyle = shade;
        ctx.fillRect(px, py, pw, ph);
      }

      // Header accent stripe (or B&W grayscale)
      ctx.fillStyle = state.look === "bw" ? "#222222" : (state.docKey === "card" ? "#1646A0" : "#1D3C34");
      ctx.fillRect(px, py, pw, 8);

      // Document Typography
      ctx.fillStyle = state.look === "bw" ? "#111111" : "#16201D";
      ctx.font = "800 18px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(doc.header, px + 26, py + 44);

      ctx.fillStyle = state.look === "bw" ? "#444444" : "#53605A";
      ctx.font = "600 11px ui-monospace, Menlo, monospace";
      ctx.fillText(doc.sub, px + 26, py + 64);

      ctx.strokeStyle = state.look === "bw" ? "#CCCCCC" : "#DDD7CD";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 26, py + 76);
      ctx.lineTo(px + pw - 26, py + 76);
      ctx.stroke();

      ctx.fillStyle = state.look === "bw" ? "#111111" : "#1E2925";
      ctx.font = "500 13.5px ui-monospace, Menlo, monospace";
      doc.lines.forEach((line, idx) => {
        ctx.fillText(line, px + 26, py + 106 + idx * 30);
      });

      // Signature baseline
      ctx.strokeStyle = "#B8B2A6";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px + 26, py + ph - 52);
      ctx.lineTo(px + pw - 26, py + ph - 52);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#6B7470";
      ctx.font = "600 10.5px ui-monospace, Menlo, monospace";
      ctx.fillText(doc.footer, px + 26, py + ph - 22);

      // Apply real Exposure & Contrast adjustment to the scanned paper region
      const imgData = ctx.getImageData(px, py, pw, ph);
      const d = imgData.data;
      const expMul = Math.pow(2, state.exposure * 0.45);
      const con = state.contrast;
      const isBW = state.look === "bw";
      for (let i = 0; i < d.length; i += 4) {
        let r = d[i], g = d[i + 1], b = d[i + 2];
        if (isBW) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          r = g = b = lum;
        }
        r = ((r * expMul - 128) * con) + 128;
        g = ((g * expMul - 128) * con) + 128;
        b = ((b * expMul - 128) * con) + 128;
        d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
        d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
        d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      }
      ctx.putImageData(imgData, px, py);

      // Paperkeep signature burnished-gold crop lock-on corner ticks
      ctx.strokeStyle = "#C3812A";
      ctx.lineWidth = 2.5;
      const corner = 16;
      const corners = [
        [px, py, 1, 1],
        [px + pw, py, -1, 1],
        [px, py + ph, 1, -1],
        [px + pw, py + ph, -1, -1],
      ];
      corners.forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * corner, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * corner);
        ctx.stroke();
      });

      // Draw crisp multi-color vector signature overlay (always stays razor-sharp over the adjusted scan!)
      if (state.showSig) {
        const box = sigBox();
        // Subtle selection guide while dragging
        ctx.save();
        ctx.strokeStyle = state.dragging ? "#C3812A" : "rgba(195, 129, 42, 0.45)";
        ctx.lineWidth = state.dragging ? 1.8 : 1;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(box.x - 6, box.y - 4, box.w + 12, box.h + 8);
        ctx.setLineDash([]);

        ctx.strokeStyle = state.ink;
        ctx.lineWidth = 2.5 * Math.sqrt(state.sigScale);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        SIG_STROKES.forEach((stroke) => {
          if (stroke.length < 2) return;
          const pts = stroke.map(([nx, ny]) => [box.x + nx * box.w, box.y + ny * box.h]);
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i][0] + pts[i + 1][0]) / 2;
            const my = (pts[i][1] + pts[i + 1][1]) / 2;
            ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last[0], last[1]);
          ctx.stroke();
        });
        ctx.restore();
      }

      ctx.restore();
    }

    function pointerToCanvas(ev) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
        y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
      };
    }

    canvas.addEventListener("pointerdown", (ev) => {
      if (!state.showSig) return;
      const pt = pointerToCanvas(ev);
      const box = sigBox();
      if (pt.x >= box.x - 16 && pt.x <= box.x + box.w + 16 && pt.y >= box.y - 16 && pt.y <= box.y + box.h + 16) {
        state.dragging = true;
        state.dragOffsetX = pt.x - state.sigX;
        state.dragOffsetY = pt.y - state.sigY;
        canvas.classList.add("dragging");
        canvas.setPointerCapture(ev.pointerId);
        if (hintEl) hintEl.textContent = "Drop anywhere inside the page";
        drawPaperkeep();
      }
    });

    canvas.addEventListener("pointermove", (ev) => {
      if (!state.dragging) return;
      const pt = pointerToCanvas(ev);
      const halfW = (136 * state.sigScale) / 2;
      const halfH = (44 * state.sigScale) / 2;
      state.sigX = Math.max(54 + halfW, Math.min(canvas.width - 54 - halfW, pt.x - state.dragOffsetX));
      state.sigY = Math.max(30 + halfH, Math.min(canvas.height - 46 - halfH, pt.y - state.dragOffsetY));
      drawPaperkeep();
    });

    function endDrag() {
      if (!state.dragging) return;
      state.dragging = false;
      canvas.classList.remove("dragging");
      if (hintEl) hintEl.textContent = "Signature placed · Drag anytime to move";
      drawPaperkeep();
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    document.querySelectorAll("[data-pk-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.docKey = btn.dataset.pkDoc;
        document.querySelectorAll("[data-pk-doc]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        drawPaperkeep();
      });
    });

    document.querySelectorAll("[data-pk-look]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.look = btn.dataset.pkLook;
        document.querySelectorAll("[data-pk-look]").forEach((b) => b.classList.toggle("active", b === btn));
        drawPaperkeep();
      });
    });

    expSlider.addEventListener("input", () => {
      state.exposure = Number(expSlider.value) / 100;
      expVal.textContent = `${state.exposure >= 0 ? "+" : ""}${state.exposure.toFixed(1)} EV`;
      drawPaperkeep();
    });

    conSlider.addEventListener("input", () => {
      state.contrast = Number(conSlider.value) / 100;
      conVal.textContent = `${state.contrast.toFixed(2)}×`;
      drawPaperkeep();
    });

    document.querySelectorAll("[data-pk-ink]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.ink = btn.dataset.pkInk;
        state.showSig = true;
        if (sigToggle) sigToggle.textContent = "Hide Signature";
        document.querySelectorAll("[data-pk-ink]").forEach((b) => b.classList.toggle("active", b === btn));
        drawPaperkeep();
      });
    });

    sigSmaller.addEventListener("click", () => {
      state.sigScale = Math.max(0.6, +(state.sigScale - 0.15).toFixed(2));
      drawPaperkeep();
    });
    sigLarger.addEventListener("click", () => {
      state.sigScale = Math.min(1.55, +(state.sigScale + 0.15).toFixed(2));
      drawPaperkeep();
    });
    sigToggle.addEventListener("click", () => {
      state.showSig = !state.showSig;
      sigToggle.textContent = state.showSig ? "Hide Signature" : "Show Signature";
      if (hintEl) hintEl.style.display = state.showSig ? "" : "none";
      drawPaperkeep();
    });

    copyOCRBtn.addEventListener("click", async () => {
      const text = DOCS[state.docKey].ocr;
      try {
        await navigator.clipboard.writeText(text);
        toast("Copied extracted OCR text!");
      } catch {
        toast("OCR text ready to copy");
      }
    });

    drawPaperkeep();
  }

  // ─── 4. THRIVE PLATE LIVE INGREDIENT & OFFLINE MEAL DEMO ────────────────
  function initThrivePlateDemo() {
    const ingInput = document.getElementById("tp-ing-input");
    const insightsOut = document.getElementById("tp-insights-out");
    const mealInput = document.getElementById("tp-meal-input");
    const macrosGrid = document.getElementById("tp-macros-grid");
    const mealItemsOut = document.getElementById("tp-meal-items");
    if (!ingInput || !insightsOut || !mealInput) return;

    const PRESETS = {
      trailmix: "Ingredients: Rolled oats, roasted almonds, honey, cane sugar, soybean oil, contains 2% or less of: sea salt, Red 40, soy lecithin. May contain peanuts.",
      cracker: "Ingredients: Enriched wheat flour, cheddar cheese (pasteurized milk, cheese culture, salt, enzymes), canola oil, yeast, Yellow 6, TBHQ. Contains: Wheat, Milk.",
      oats: "Ingredients: 100% whole grain rolled oats.",
    };

    const ALLERGENS = [
      { id: "tree nuts", label: "Tree nuts", words: ["almond", "almonds", "walnut", "walnuts", "cashew", "cashews", "pecan", "pecans", "pistachio", "pistachios", "hazelnut", "hazelnuts", "tree nut", "tree nuts"] },
      { id: "peanuts", label: "Peanuts", words: ["peanut", "peanuts", "peanut butter"] },
      { id: "milk", label: "Milk", words: ["milk", "whey", "casein", "butter", "cream", "cheese", "yogurt", "dairy"] },
      { id: "wheat", label: "Wheat", words: ["wheat", "wheat flour", "semolina", "durum", "spelt"] },
      { id: "shellfish", label: "Shellfish", words: ["shellfish", "shrimp", "shrimps", "crab", "crabs", "lobster", "clam", "oyster"] },
      { id: "soy", label: "Soy", words: ["soy", "soya", "soybean", "soybeans", "soy lecithin", "tofu"] },
    ];

    const ADDITIVES = [
      { name: "Synthetic food dyes", words: ["red 40", "yellow 5", "yellow 6", "blue 1", "e129", "e102", "e110"], note: "Petroleum-derived synthetic color detected in ingredients." },
      { name: "Artificial sweeteners", words: ["sucralose", "aspartame", "acesulfame", "saccharin"], note: "Non-nutritive artificial sweetener detected." },
      { name: "Refined seed oils", words: ["soybean oil", "canola oil", "corn oil", "vegetable oil", "sunflower oil"], note: "Matches personal watchlist preference (refined seed oil)." },
      { name: "BHA / BHT / TBHQ", words: ["bha", "bht", "tbhq"], note: "Synthetic antioxidant preservative detected." },
    ];

    const USDA_MINI = [
      { keys: ["egg", "eggs"], name: "Whole Egg (Large, 50g)", kcalPerUnit: 77.5, p: 6.3, c: 0.6, f: 5.3, fiber: 0, unit: "large" },
      { keys: ["oatmeal", "oats"], name: "Cooked Oatmeal (1 cup)", kcalPerUnit: 166, p: 5.9, c: 28.1, f: 3.6, fiber: 4.0, unit: "cup" },
      { keys: ["avocado"], name: "Avocado (1 whole, 150g)", kcalPerUnit: 240, p: 3.0, c: 12.8, f: 22.0, fiber: 10.1, unit: "whole" },
      { keys: ["chicken", "chicken breast"], name: "Grilled Chicken Breast (1 oz)", kcalPerUnit: 46.8, p: 8.8, c: 0, f: 1.0, fiber: 0, unit: "oz" },
      { keys: ["white rice", "rice"], name: "Cooked White Rice (1 cup)", kcalPerUnit: 205, p: 4.3, c: 44.5, f: 0.4, fiber: 0.6, unit: "cup" },
      { keys: ["broccoli"], name: "Steamed Broccoli (1 cup)", kcalPerUnit: 55, p: 3.7, c: 11.2, f: 0.6, fiber: 5.1, unit: "cup" },
      { keys: ["greek yogurt", "yogurt"], name: "Plain Greek Yogurt (1 cup)", kcalPerUnit: 146, p: 24.5, c: 9.0, f: 0.9, fiber: 0, unit: "cup" },
      { keys: ["banana"], name: "Medium Banana (118g)", kcalPerUnit: 105, p: 1.3, c: 27.0, f: 0.4, fiber: 3.1, unit: "medium" },
      { keys: ["almonds", "almond"], name: "Raw Almonds (1 oz)", kcalPerUnit: 164, p: 6.0, c: 6.1, f: 14.2, fiber: 3.5, unit: "oz" },
    ];

    const activeAllergens = new Set(["tree nuts", "peanuts"]);

    function matchWord(word, text) {
      const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?<![a-z0-9])${esc}(?![a-z0-9])`, "i").test(text);
    }

    function renderIngredients() {
      const raw = ingInput.value || "";
      const mayMatch = raw.match(/(?:may\s+contain|manufactured\s+in\s+a\s+facility)[^.]*\.?/i);
      const mayText = mayMatch ? mayMatch[0] : "";
      const mainText = mayMatch ? raw.replace(mayMatch[0], " ") : raw;

      const rows = [];
      const declaredFound = new Set();
      ALLERGENS.forEach((a) => {
        if (a.words.some((w) => matchWord(w, mainText))) {
          declaredFound.add(a.id);
          const isUser = activeAllergens.has(a.id);
          rows.push({
            tone: isUser ? "alert" : "caution",
            badge: isUser ? "Your Allergen" : "Declared",
            title: isUser ? `ALLERGEN ALERT: ${a.label}` : `Declared allergen: ${a.label}`,
            detail: isUser ? "Matches your saved allergen profile in Thrive Plate." : "Detected directly in ingredient statement.",
          });
        }
      });

      ALLERGENS.forEach((a) => {
        if (!declaredFound.has(a.id) && a.words.some((w) => matchWord(w, mayText))) {
          const isUser = activeAllergens.has(a.id);
          rows.push({
            tone: isUser ? "alert" : "caution",
            badge: "May Contain",
            title: `May contain / facility warning: ${a.label}`,
            detail: "Separated from declared ingredients so cross-contact warnings stay crystal clear.",
          });
        }
      });

      ADDITIVES.forEach((ad) => {
        if (ad.words.some((w) => matchWord(w, mainText))) {
          rows.push({ tone: "caution", badge: "Additive", title: ad.name, detail: ad.note });
        }
      });

      if (rows.length === 0) {
        rows.push({
          tone: "positive",
          badge: "Clean Label",
          title: "No flagged additives or matching allergens in text",
          detail: "Single whole-food ingredient list — zero artificial dyes, sweeteners, or preservatives detected.",
        });
      }

      insightsOut.innerHTML = rows.map((r) => `
        <div class="tp-insight-row ${r.tone}">
          <div><strong>${r.title}</strong><span>${r.detail}</span></div>
          <span class="tp-badge-mini">${r.badge}</span>
        </div>
      `).join("");
    }

    function parseQty(clause) {
      const m = clause.match(/^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)/);
      if (!m) return 1;
      const tok = m[1].trim();
      if (tok.includes(" ")) {
        const [whole, frac] = tok.split(/\s+/);
        const [n, d] = frac.split("/").map(Number);
        return Number(whole) + (d ? n / d : 0);
      }
      if (tok.includes("/")) {
        const [n, d] = tok.split("/").map(Number);
        return d ? n / d : 1;
      }
      return Math.min(100, Math.max(0.01, Number(tok)));
    }

    function renderMeal() {
      const clauses = (mealInput.value || "").split(/,|;|\band\b/i).map((s) => s.trim()).filter(Boolean);
      let totKcal = 0, totP = 0, totC = 0, totF = 0;
      const items = [];

      clauses.forEach((clause) => {
        const qty = parseQty(clause);
        const lower = clause.toLowerCase();
        const match = USDA_MINI.find((f) => f.keys.some((k) => lower.includes(k)));
        if (!match) return;
        const kcal = Math.round(match.kcalPerUnit * qty);
        const p = +(match.p * qty).toFixed(1);
        const c = +(match.c * qty).toFixed(1);
        const f = +(match.f * qty).toFixed(1);
        totKcal += kcal; totP += p; totC += c; totF += f;
        items.push({ name: match.name, qty, kcal, p, c, f });
      });

      macrosGrid.innerHTML = `
        <div class="tp-macro-box"><strong>${Math.round(totKcal)}</strong><span>Calories</span></div>
        <div class="tp-macro-box"><strong>${Math.round(totP)}g</strong><span>Protein</span></div>
        <div class="tp-macro-box"><strong>${Math.round(totC)}g</strong><span>Carbs</span></div>
        <div class="tp-macro-box"><strong>${Math.round(totF)}g</strong><span>Fat</span></div>
      `;
      mealItemsOut.innerHTML = items.length
        ? items.map((it) => `
            <div class="tp-meal-row">
              <div><strong>${it.qty}× ${it.name}</strong><small>P ${it.p}g · C ${it.c}g · F ${it.f}g · USDA Offline</small></div>
              <span class="tp-meal-kcal">${it.kcal} kcal</span>
            </div>
          `).join("")
        : `<div class="tp-meal-row"><span>Try typing: "3 large eggs, 1 cup cooked oatmeal, 1/2 avocado"</span></div>`;
    }

    document.querySelectorAll("[data-tp-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tpTab;
        document.querySelectorAll("[data-tp-tab]").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        document.getElementById("tp-pane-ingredients").classList.toggle("active", target === "ingredients");
        document.getElementById("tp-pane-meal").classList.toggle("active", target === "meal");
      });
    });

    document.querySelectorAll("[data-tp-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ingInput.value = PRESETS[btn.dataset.tpPreset] || "";
        document.querySelectorAll("[data-tp-preset]").forEach((b) => b.classList.toggle("active", b === btn));
        renderIngredients();
      });
    });

    document.querySelectorAll("[data-tp-allergen]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.tpAllergen;
        if (activeAllergens.has(key)) activeAllergens.delete(key);
        else activeAllergens.add(key);
        btn.classList.toggle("active", activeAllergens.has(key));
        renderIngredients();
      });
    });

    document.querySelectorAll("[data-tp-meal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mealInput.value = btn.dataset.tpMeal;
        renderMeal();
      });
    });

    ingInput.addEventListener("input", renderIngredients);
    mealInput.addEventListener("input", renderMeal);

    renderIngredients();
    renderMeal();
  }

  // ─── 5. COPY BUTTONS ─────────────────────────────────────────────────────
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
    initPaperkeepDemo();
    initThrivePlateDemo();
    initCopyButtons();
  });
})();
