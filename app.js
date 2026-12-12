/**
 * app.js
 * Pengendali utama AuraFace Studio:
 * - Manajemen Kamera & Upload Foto (drag & drop)
 * - Loop deteksi real-time + pemindaian animasi + snapshot presisi 4:5
 * - Render hasil analisis Mekap, Aksesoris, Kebutuhan Kacamata & Virtual Try-On
 */

import {
  FaceEngine,
  analyzeFaceGeometry,
  analyzeSkinAndContrast,
  evaluateFraming
} from "./face-engine.js";
import { buildRecommendations, evaluateVisionNeed } from "./recommendations.js";
import { renderOverlay } from "./tryon-renderer.js";

const engine = new FaceEngine();

const els = {
  tabCamera: document.getElementById("tabCamera"),
  tabUpload: document.getElementById("tabUpload"),
  viewportWrap: document.getElementById("viewportWrap"),
  videoEl: document.getElementById("videoEl"),
  uploadedImg: document.getElementById("uploadedImg"),
  overlayCanvas: document.getElementById("overlayCanvas"),
  captureCanvas: document.getElementById("captureCanvas"),
  viewportPlaceholder: document.getElementById("viewportPlaceholder"),
  uploadDropzone: document.getElementById("uploadDropzone"),
  hudTop: document.getElementById("hudTop"),
  hudBottom: document.getElementById("hudBottom"),
  scanBeam: document.getElementById("scanBeam"),
  engineStatusBadge: document.getElementById("engineStatusBadge"),
  lightingBadge: document.getElementById("lightingBadge"),
  faceGuideText: document.getElementById("faceGuideText"),
  btnStartCamera: document.getElementById("btnStartCamera"),
  fileInput: document.getElementById("fileInput"),
  btnScanNow: document.getElementById("btnScanNow"),
  btnCountdownScan: document.getElementById("btnCountdownScan"),
  btnMirror: document.getElementById("btnMirror"),
  btnToggleMesh: document.getElementById("btnToggleMesh"),
  btnResetAll: document.getElementById("btnResetAll"),
  scanProgressWrap: document.getElementById("scanProgressWrap"),
  scanProgressBar: document.getElementById("scanProgressBar"),
  scanProgressLabel: document.getElementById("scanProgressLabel"),
  cameraErrorBox: document.getElementById("cameraErrorBox"),
  tryonDock: document.getElementById("tryonDock"),
  tryonGlassesChips: document.getElementById("tryonGlassesChips"),
  tryonLipSwatches: document.getElementById("tryonLipSwatches"),
  tryonBlushSwatches: document.getElementById("tryonBlushSwatches"),
  btnClearTryon: document.getElementById("btnClearTryon"),
  btnToggleContourGuide: document.getElementById("btnToggleContourGuide"),
  btnToggleMeshResult: document.getElementById("btnToggleMeshResult"),
  emptyResultsCard: document.getElementById("emptyResultsCard"),
  resultsDashboard: document.getElementById("resultsDashboard"),
  btnPrintSummary: document.getElementById("btnPrintSummary"),
  // Results nodes
  resFaceShapeTitle: document.getElementById("resFaceShapeTitle"),
  resFaceSummary: document.getElementById("resFaceSummary"),
  resSkinOrb: document.getElementById("resSkinOrb"),
  resSkinLabel: document.getElementById("resSkinLabel"),
  resContrastLabel: document.getElementById("resContrastLabel"),
  resMetricsStrip: document.getElementById("resMetricsStrip"),
  mkBaseTitle: document.getElementById("mkBaseTitle"),
  mkBaseDesc: document.getElementById("mkBaseDesc"),
  mkFoundationSwatches: document.getElementById("mkFoundationSwatches"),
  mkSculptTitle: document.getElementById("mkSculptTitle"),
  mkBlushPlacement: document.getElementById("mkBlushPlacement"),
  mkBlushPalette: document.getElementById("mkBlushPalette"),
  mkContourDesc: document.getElementById("mkContourDesc"),
  mkHighlightDesc: document.getElementById("mkHighlightDesc"),
  mkEyeTitle: document.getElementById("mkEyeTitle"),
  mkEyeDesc: document.getElementById("mkEyeDesc"),
  mkBrowDesc: document.getElementById("mkBrowDesc"),
  mkLipTitle: document.getElementById("mkLipTitle"),
  mkLipDesc: document.getElementById("mkLipDesc"),
  mkLipPalette: document.getElementById("mkLipPalette"),
  accMetalTitle: document.getElementById("accMetalTitle"),
  accMetalDesc: document.getElementById("accMetalDesc"),
  accMetalPills: document.getElementById("accMetalPills"),
  accEarringTitle: document.getElementById("accEarringTitle"),
  accEarringDesc: document.getElementById("accEarringDesc"),
  accEarringDo: document.getElementById("accEarringDo"),
  accEarringDont: document.getElementById("accEarringDont"),
  accNeckTitle: document.getElementById("accNeckTitle"),
  accNeckDesc: document.getElementById("accNeckDesc"),
  accHairDesc: document.getElementById("accHairDesc"),
  glFrameTitle: document.getElementById("glFrameTitle"),
  glFrameDesc: document.getElementById("glFrameDesc"),
  glFrameCards: document.getElementById("glFrameCards"),
  glFitDesc: document.getElementById("glFitDesc"),
  glColorDesc: document.getElementById("glColorDesc"),
  qBlur: document.getElementById("qBlur"),
  qAstig: document.getElementById("qAstig"),
  qScreen: document.getElementById("qScreen"),
  qSymptom: document.getElementById("qSymptom"),
  visionVerdictBox: document.getElementById("visionVerdictBox"),
  visionVerdictBadge: document.getElementById("visionVerdictBadge"),
  visionVerdictTitle: document.getElementById("visionVerdictTitle"),
  visionVerdictDesc: document.getElementById("visionVerdictDesc")
};

const state = {
  mode: "camera", // 'camera' | 'upload'
  stream: null,
  rafId: null,
  mirrored: true,
  showMeshLive: true,
  isScanning: false,
  hasResult: false,
  liveLandmarks: null,
  liveBlendshapes: null,
  resultLandmarks: null,
  geometry: null,
  skin: null,
  recs: null,
  tryon: {
    glassesFrame: "none",
    lipColor: "none",
    blushColor: "none",
    showContourGuide: false,
    showMesh: false,
    mirrored: false,
    shapeId: "oval"
  }
};

// ------------------ Lifecycle & Event Bindings ------------------

function initApp() {
  syncOverlaySize();
  window.addEventListener("resize", () => {
    syncOverlaySize();
    if (state.hasResult) redrawResultOverlay();
  });

  els.tabCamera.addEventListener("click", () => switchInputMode("camera"));
  els.tabUpload.addEventListener("click", () => switchInputMode("upload"));
  els.btnStartCamera.addEventListener("click", startCamera);
  els.fileInput.addEventListener("change", handleFileSelect);

  // Drag & Drop foto
  ["dragenter", "dragover"].forEach((ev) => {
    els.viewportWrap.addEventListener(ev, (e) => {
      e.preventDefault();
      els.viewportWrap.classList.add("drag-over");
    });
  });
  ["dragleave", "drop"].forEach((ev) => {
    els.viewportWrap.addEventListener(ev, (e) => {
      e.preventDefault();
      els.viewportWrap.classList.remove("drag-over");
    });
  });
  els.viewportWrap.addEventListener("drop", (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      switchInputMode("upload");
      loadImageFile(file);
    }
  });

  els.btnScanNow.addEventListener("click", () => runScanSequence(false));
  els.btnCountdownScan.addEventListener("click", () => runScanSequence(true));

  els.btnMirror.addEventListener("click", () => {
    state.mirrored = !state.mirrored;
    els.videoEl.classList.toggle("mirrored", state.mirrored);
    els.btnMirror.textContent = `Cermin: ${state.mirrored ? "Aktif" : "Mati"}`;
  });

  els.btnToggleMesh.addEventListener("click", () => {
    state.showMeshLive = !state.showMeshLive;
    els.btnToggleMesh.textContent = `Mesh Wajah: ${state.showMeshLive ? "Aktif" : "Mati"}`;
    if (state.hasResult) {
      state.tryon.showMesh = state.showMeshLive;
      els.btnToggleMeshResult.classList.toggle("active", state.tryon.showMesh);
      redrawResultOverlay();
    }
  });

  els.btnResetAll.addEventListener("click", resetSession);

  // Result category tabs
  document.querySelectorAll(".rtab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".rtab").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      document.querySelectorAll(".tab-panel").forEach((p) => (p.hidden = true));
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      document.getElementById(`panel-${btn.dataset.tab}`).hidden = false;
    });
  });

  // Virtual try-on controls
  els.tryonGlassesChips.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-frame]");
    if (!btn) return;
    setActiveGlassesFrame(btn.dataset.frame);
  });

  els.btnToggleContourGuide.addEventListener("click", () => {
    state.tryon.showContourGuide = !state.tryon.showContourGuide;
    els.btnToggleContourGuide.classList.toggle("active", state.tryon.showContourGuide);
    redrawResultOverlay();
  });

  els.btnToggleMeshResult.addEventListener("click", () => {
    state.tryon.showMesh = !state.tryon.showMesh;
    els.btnToggleMeshResult.classList.toggle("active", state.tryon.showMesh);
    redrawResultOverlay();
  });

  els.btnClearTryon.addEventListener("click", () => {
    state.tryon.glassesFrame = "none";
    state.tryon.lipColor = "none";
    state.tryon.blushColor = "none";
    state.tryon.showContourGuide = false;
    state.tryon.showMesh = false;
    els.btnToggleContourGuide.classList.remove("active");
    els.btnToggleMeshResult.classList.remove("active");
    setActiveGlassesFrame("none");
    els.tryonLipSwatches.querySelectorAll(".swatch-btn").forEach((b, i) => b.classList.toggle("active", i === 0));
    els.tryonBlushSwatches.querySelectorAll(".swatch-btn").forEach((b, i) => b.classList.toggle("active", i === 0));
    redrawResultOverlay();
  });

  // Vision screening listeners
  [els.qBlur, els.qAstig, els.qScreen, els.qSymptom].forEach((sel) => {
    sel.addEventListener("change", updateVisionVerdict);
  });

  els.btnPrintSummary.addEventListener("click", () => window.print());
}

function syncOverlaySize() {
  const rect = els.viewportWrap.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    els.overlayCanvas.width = Math.round(rect.width);
    els.overlayCanvas.height = Math.round(rect.height);
  }
}

function showError(msg) {
  if (!msg) {
    els.cameraErrorBox.hidden = true;
    els.cameraErrorBox.textContent = "";
  } else {
    els.cameraErrorBox.hidden = false;
    els.cameraErrorBox.textContent = msg;
  }
}

function switchInputMode(mode) {
  state.mode = mode;
  els.tabCamera.classList.toggle("active", mode === "camera");
  els.tabUpload.classList.toggle("active", mode === "upload");
  els.tabCamera.setAttribute("aria-selected", String(mode === "camera"));
  els.tabUpload.setAttribute("aria-selected", String(mode === "upload"));
  showError("");

  if (mode === "upload") {
    stopCamera();
    els.videoEl.hidden = true;
    if (!state.hasResult && els.uploadedImg.hidden) {
      els.viewportPlaceholder.hidden = true;
      els.uploadDropzone.hidden = false;
      els.hudTop.hidden = true;
      els.hudBottom.hidden = true;
      els.btnScanNow.disabled = true;
      els.btnCountdownScan.disabled = true;
    }
  } else {
    els.uploadDropzone.hidden = true;
    if (!state.stream && !state.hasResult) {
      els.uploadedImg.hidden = true;
      els.viewportPlaceholder.hidden = false;
      els.btnScanNow.disabled = true;
      els.btnCountdownScan.disabled = true;
    }
  }
}

// ------------------ Camera & Live Detection ------------------

async function startCamera() {
  showError("");
  switchInputMode("camera");
  state.hasResult = false;
  els.tryonDock.hidden = true;
  els.uploadedImg.hidden = true;
  els.viewportPlaceholder.hidden = true;
  els.hudTop.hidden = false;
  els.hudBottom.hidden = false;
  els.engineStatusBadge.textContent = "Menghubungkan Kamera…";

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    });
    state.stream = stream;
    els.videoEl.srcObject = stream;
    els.videoEl.classList.toggle("mirrored", state.mirrored);
    els.videoEl.hidden = false;
    await els.videoEl.play();
    syncOverlaySize();

    await engine.init((status) => {
      els.engineStatusBadge.textContent = status;
    });

    els.btnScanNow.disabled = false;
    els.btnCountdownScan.disabled = false;
    els.btnResetAll.hidden = false;
    startLiveLoop();
  } catch (err) {
    console.error(err);
    els.viewportPlaceholder.hidden = false;
    els.hudTop.hidden = true;
    els.hudBottom.hidden = true;
    showError(
      "Kamera tidak dapat diakses. Pastikan izin kamera di browser diizinkan (atau coba tab 'Upload Foto' untuk menguji dengan foto selfie)."
    );
  }
}

function stopCamera() {
  if (state.rafId) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
  if (state.stream) {
    state.stream.getTracks().forEach((t) => t.stop());
    state.stream = null;
  }
  els.videoEl.srcObject = null;
}

function startLiveLoop() {
  let lastEvalAt = 0;
  const tick = async () => {
    if (!state.stream || els.videoEl.paused || state.hasResult) return;

    if (els.videoEl.readyState >= 2) {
      const vw = els.videoEl.videoWidth;
      const vh = els.videoEl.videoHeight;
      const detection = await engine.detectVideo(els.videoEl, performance.now());
      const ctx = els.overlayCanvas.getContext("2d");

      if (detection) {
        const mapped = mapCoverLandmarks(
          detection.landmarks,
          vw,
          vh,
          els.overlayCanvas.width,
          els.overlayCanvas.height
        );
        state.liveLandmarks = mapped;
        state.liveBlendshapes = detection.blendshapes;

        renderOverlay(ctx, els.overlayCanvas.width, els.overlayCanvas.height, mapped, {
          mirrored: state.mirrored,
          showMesh: state.showMeshLive,
          showContourGuide: false,
          glassesFrame: "none",
          lipColor: "none",
          blushColor: "none"
        });

        const now = performance.now();
        if (now - lastEvalAt > 260) {
          lastEvalAt = now;
          // Gambar frame kecil ke captureCanvas untuk evaluasi cahaya
          const probe = els.captureCanvas;
          probe.width = 240;
          probe.height = 300;
          drawCoverFrame(probe, els.videoEl, vw, vh, false);
          const framing = evaluateFraming(probe, mapped);
          els.lightingBadge.textContent = framing.lightLabel;
          els.faceGuideText.textContent = framing.guideText;
          els.faceGuideText.classList.toggle("ready", framing.ready);
        }
      } else {
        state.liveLandmarks = null;
        ctx.clearRect(0, 0, els.overlayCanvas.width, els.overlayCanvas.height);
        els.lightingBadge.textContent = "Cahaya: —";
        els.faceGuideText.textContent = "Wajah tidak terlihat — hadapkan ke kamera";
        els.faceGuideText.classList.remove("ready");
      }
    }
    state.rafId = requestAnimationFrame(tick);
  };
  state.rafId = requestAnimationFrame(tick);
}

// ------------------ Photo Upload ------------------

function handleFileSelect(e) {
  const file = e.target.files?.[0];
  if (file) {
    switchInputMode("upload");
    loadImageFile(file);
  }
  e.target.value = "";
}

function loadImageFile(file) {
  showError("");
  stopCamera();
  state.hasResult = false;
  els.tryonDock.hidden = true;
  els.videoEl.hidden = true;
  els.viewportPlaceholder.hidden = true;
  els.uploadDropzone.hidden = true;

  const reader = new FileReader();
  reader.onload = async () => {
    const img = new Image();
    img.onload = async () => {
      // Render crop 4:5 presisi ke captureCanvas lalu tampilkan pada uploadedImg
      const targetW = 720;
      const targetH = 900;
      els.captureCanvas.width = targetW;
      els.captureCanvas.height = targetH;
      drawCoverFrame(els.captureCanvas, img, img.naturalWidth, img.naturalHeight, false);

      els.uploadedImg.src = els.captureCanvas.toDataURL("image/jpeg", 0.94);
      els.uploadedImg.hidden = false;
      els.hudTop.hidden = false;
      els.hudBottom.hidden = false;
      els.btnResetAll.hidden = false;

      await engine.init((status) => {
        els.engineStatusBadge.textContent = status;
      });

      syncOverlaySize();
      await runAnalysisOnCaptureCanvas();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

// ------------------ Scan Sequence ------------------

async function runScanSequence(withCountdown) {
  if (state.isScanning) return;
  showError("");

  if (state.mode === "upload" && !els.uploadedImg.hidden) {
    await runAnalysisOnCaptureCanvas();
    return;
  }
  if (!state.stream || els.videoEl.readyState < 2) {
    showError("Aktifkan kamera terlebih dahulu sebelum memindai.");
    return;
  }

  state.isScanning = true;
  els.btnScanNow.disabled = true;
  els.btnCountdownScan.disabled = true;
  els.scanProgressWrap.hidden = false;

  if (withCountdown) {
    for (let s = 3; s >= 1; s--) {
      els.scanProgressLabel.textContent = `Tahan posisi wajah… ${s}`;
      els.scanProgressBar.style.width = `${(4 - s) * 18}%`;
      await sleep(750);
      if (!state.stream) return;
    }
  }

  els.scanBeam.hidden = false;
  els.scanProgressLabel.textContent = "Memindai 478 titik anatomi & warna kulit…";
  els.scanProgressBar.style.width = "62%";
  await sleep(650);

  // Ambil snapshot 4:5 dari video (sudah dicerminkan jika mode cermin aktif)
  const targetW = 720;
  const targetH = 900;
  els.captureCanvas.width = targetW;
  els.captureCanvas.height = targetH;
  drawCoverFrame(
    els.captureCanvas,
    els.videoEl,
    els.videoEl.videoWidth,
    els.videoEl.videoHeight,
    state.mirrored
  );

  els.scanProgressBar.style.width = "88%";
  els.scanProgressLabel.textContent = "Menyusun rekomendasi mekap, aksesoris & kacamata…";
  await sleep(350);

  // Bekukan frame di viewport agar Virtual Try-On stabil & presisi
  stopCamera();
  els.videoEl.hidden = true;
  els.uploadedImg.src = els.captureCanvas.toDataURL("image/jpeg", 0.94);
  els.uploadedImg.hidden = false;
  els.scanBeam.hidden = true;

  await runAnalysisOnCaptureCanvas();
  state.isScanning = false;
}

async function runAnalysisOnCaptureCanvas() {
  els.scanBeam.hidden = false;
  els.scanProgressWrap.hidden = false;
  els.scanProgressBar.style.width = "70%";
  els.scanProgressLabel.textContent = "Menganalisis proporsi wajah & skin undertone…";

  const detection = await engine.detectImage(els.captureCanvas);
  els.scanBeam.hidden = true;

  if (!detection) {
    els.scanProgressWrap.hidden = true;
    showError("Wajah tidak terdeteksi jelas pada foto. Coba pencahayaan lebih terang atau foto menghadap depan.");
    els.btnScanNow.disabled = state.mode === "upload";
    els.btnCountdownScan.disabled = state.mode === "upload";
    return;
  }

  const w = els.captureCanvas.width;
  const h = els.captureCanvas.height;
  const geometry = analyzeFaceGeometry(detection.landmarks, detection.blendshapes, w, h);
  const skin = analyzeSkinAndContrast(els.captureCanvas, detection.landmarks);
  const recs = buildRecommendations(geometry, skin);

  state.resultLandmarks = detection.landmarks;
  state.geometry = geometry;
  state.skin = skin;
  state.recs = recs;
  state.hasResult = true;

  state.tryon = {
    glassesFrame: "none",
    lipColor: "none",
    blushColor: "none",
    showContourGuide: false,
    showMesh: false,
    mirrored: false,
    shapeId: geometry.shapeId
  };

  els.scanProgressBar.style.width = "100%";
  els.scanProgressLabel.textContent = detection.isFallback
    ? "Selesai (Mode Offline Dasar)"
    : "Analisis Selesai!";
  setTimeout(() => {
    els.scanProgressWrap.hidden = true;
  }, 600);

  els.hudBottom.hidden = true;
  els.lightingBadge.textContent = `ITA ${skin.itaDeg}° · ${recs.shapeName}`;
  els.btnScanNow.disabled = true;
  els.btnCountdownScan.disabled = true;

  renderResultsDashboard(recs, skin, geometry);
  populateTryOnControls(recs);
  redrawResultOverlay();
}

// ------------------ Results Rendering ------------------

function renderResultsDashboard(recs, skin, geometry) {
  els.emptyResultsCard.hidden = true;
  els.resultsDashboard.hidden = false;
  els.tryonDock.hidden = false;

  els.resFaceShapeTitle.textContent = recs.shapeName;
  els.resFaceSummary.textContent = recs.shapeSummary;
  els.resSkinOrb.style.backgroundColor = skin.hex;
  els.resSkinLabel.textContent = recs.skinLabel;
  els.resContrastLabel.textContent = recs.contrastLabel;

  els.resMetricsStrip.innerHTML = recs.metrics
    .map(
      (m) => `
      <div class="metric-chip">
        <span>${escapeHtml(m.label)}</span>
        <strong>${escapeHtml(m.value)}</strong>
      </div>`
    )
    .join("");

  // Tab 1: Makeup
  els.mkBaseTitle.textContent = recs.makeup.baseTitle;
  els.mkBaseDesc.textContent = recs.makeup.baseDesc;
  els.mkFoundationSwatches.innerHTML = renderSwatchPills(recs.makeup.foundationSwatches);

  els.mkSculptTitle.textContent = recs.makeup.sculptTitle;
  els.mkBlushPlacement.textContent = recs.makeup.blushPlacement;
  els.mkBlushPalette.innerHTML = renderSwatchPills(recs.makeup.blushPalette);
  els.mkContourDesc.textContent = recs.makeup.contourDesc;
  els.mkHighlightDesc.textContent = recs.makeup.highlightDesc;

  els.mkEyeTitle.textContent = recs.makeup.eyeTitle;
  els.mkEyeDesc.textContent = recs.makeup.eyeDesc;
  els.mkBrowDesc.textContent = recs.makeup.browDesc;

  els.mkLipTitle.textContent = recs.makeup.lipTitle;
  els.mkLipDesc.textContent = recs.makeup.lipDesc;
  els.mkLipPalette.innerHTML = renderSwatchPills(recs.makeup.lipPalette);

  // Tab 2: Accessories
  els.accMetalTitle.textContent = recs.accessories.metalTitle;
  els.accMetalDesc.textContent = recs.accessories.metalDesc;
  els.accMetalPills.innerHTML = recs.accessories.metalPills
    .map((p) => `<span class="info-pill">${escapeHtml(p)}</span>`)
    .join("");

  els.accEarringTitle.textContent = recs.accessories.earringTitle;
  els.accEarringDesc.textContent = recs.accessories.earringDesc;
  els.accEarringDo.innerHTML = recs.accessories.earringDo.map((d) => `<li>${escapeHtml(d)}</li>`).join("");
  els.accEarringDont.innerHTML = recs.accessories.earringDont.map((d) => `<li>${escapeHtml(d)}</li>`).join("");

  els.accNeckTitle.textContent = recs.accessories.neckTitle;
  els.accNeckDesc.textContent = recs.accessories.neckDesc;
  els.accHairDesc.textContent = recs.accessories.hairDesc;

  // Tab 3: Glasses
  els.glFrameTitle.textContent = recs.glasses.frameTitle;
  els.glFrameDesc.textContent = recs.glasses.frameDesc;
  els.glFitDesc.textContent = recs.glasses.fitDesc;
  els.glColorDesc.textContent = recs.glasses.colorDesc;

  els.glFrameCards.innerHTML = recs.glasses.frames
    .map(
      (f) => `
      <button type="button" class="frame-mini-card" data-try-frame="${f.id}">
        ${getFrameSvg(f.id)}
        <strong>${escapeHtml(f.name)}</strong>
        <span>${escapeHtml(f.why)}</span>
      </button>`
    )
    .join("");

  els.glFrameCards.querySelectorAll("[data-try-frame]").forEach((card) => {
    card.addEventListener("click", () => {
      setActiveGlassesFrame(card.dataset.tryFrame);
      els.tryonDock.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  updateVisionVerdict();
}

function updateVisionVerdict() {
  const verdict = evaluateVisionNeed(state.geometry, {
    blur: els.qBlur.value,
    astig: els.qAstig.value,
    screen: els.qScreen.value,
    symptom: els.qSymptom.value
  });

  els.visionVerdictBox.className = `vision-verdict status-${verdict.level}`;
  els.visionVerdictBadge.textContent = verdict.badge;
  els.visionVerdictTitle.textContent = verdict.title;
  els.visionVerdictDesc.textContent = verdict.desc;
}

function populateTryOnControls(recs) {
  // Lip swatches
  els.tryonLipSwatches.innerHTML = `<button class="swatch-btn active" data-lip="none" title="Asli" type="button">✕</button>`;
  recs.makeup.lipPalette.forEach((item) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch-btn";
    b.dataset.lip = item.hex;
    b.title = item.name;
    b.style.backgroundColor = item.hex;
    els.tryonLipSwatches.appendChild(b);
  });
  els.tryonLipSwatches.onclick = (e) => {
    const btn = e.target.closest("[data-lip]");
    if (!btn) return;
    state.tryon.lipColor = btn.dataset.lip;
    els.tryonLipSwatches.querySelectorAll(".swatch-btn").forEach((b) => b.classList.toggle("active", b === btn));
    redrawResultOverlay();
  };

  // Blush swatches
  els.tryonBlushSwatches.innerHTML = `<button class="swatch-btn active" data-blush="none" title="Asli" type="button">✕</button>`;
  recs.makeup.blushPalette.forEach((item) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch-btn";
    b.dataset.blush = item.hex;
    b.title = item.name;
    b.style.backgroundColor = item.hex;
    els.tryonBlushSwatches.appendChild(b);
  });
  els.tryonBlushSwatches.onclick = (e) => {
    const btn = e.target.closest("[data-blush]");
    if (!btn) return;
    state.tryon.blushColor = btn.dataset.blush;
    els.tryonBlushSwatches.querySelectorAll(".swatch-btn").forEach((b) => b.classList.toggle("active", b === btn));
    redrawResultOverlay();
  };

  setActiveGlassesFrame("none");
  els.btnToggleContourGuide.classList.remove("active");
  els.btnToggleMeshResult.classList.remove("active");
}

function setActiveGlassesFrame(frameId) {
  state.tryon.glassesFrame = frameId;
  els.tryonGlassesChips.querySelectorAll("[data-frame]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.frame === frameId);
  });
  redrawResultOverlay();
}

function redrawResultOverlay() {
  if (!state.resultLandmarks) return;
  syncOverlaySize();
  const ctx = els.overlayCanvas.getContext("2d");
  renderOverlay(ctx, els.overlayCanvas.width, els.overlayCanvas.height, state.resultLandmarks, state.tryon);
}

function resetSession() {
  stopCamera();
  showError("");
  state.hasResult = false;
  state.resultLandmarks = null;
  state.liveLandmarks = null;
  state.geometry = null;
  state.skin = null;
  state.recs = null;

  const ctx = els.overlayCanvas.getContext("2d");
  ctx.clearRect(0, 0, els.overlayCanvas.width, els.overlayCanvas.height);

  els.videoEl.hidden = true;
  els.uploadedImg.hidden = true;
  els.uploadedImg.removeAttribute("src");
  els.scanBeam.hidden = true;
  els.scanProgressWrap.hidden = true;
  els.hudTop.hidden = true;
  els.hudBottom.hidden = true;
  els.tryonDock.hidden = true;
  els.resultsDashboard.hidden = true;
  els.emptyResultsCard.hidden = false;
  els.btnResetAll.hidden = true;
  els.btnScanNow.disabled = true;
  els.btnCountdownScan.disabled = true;

  if (state.mode === "upload") {
    els.uploadDropzone.hidden = false;
    els.viewportPlaceholder.hidden = true;
  } else {
    els.uploadDropzone.hidden = true;
    els.viewportPlaceholder.hidden = false;
  }
}

// ------------------ Helpers ------------------

function mapCoverLandmarks(landmarks, srcW, srcH, dstW, dstH) {
  if (!srcW || !srcH || !dstW || !dstH) return landmarks;
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const renderedW = srcW * scale;
  const renderedH = srcH * scale;
  const offsetX = (dstW - renderedW) / 2;
  const offsetY = (dstH - renderedH) / 2;

  return landmarks.map((pt) => ({
    x: (pt.x * renderedW + offsetX) / dstW,
    y: (pt.y * renderedH + offsetY) / dstH,
    z: pt.z
  }));
}

function drawCoverFrame(canvas, source, srcW, srcH, mirrored) {
  const ctx = canvas.getContext("2d");
  const dstW = canvas.width;
  const dstH = canvas.height;
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const renderedW = srcW * scale;
  const renderedH = srcH * scale;
  const offsetX = (dstW - renderedW) / 2;
  const offsetY = (dstH - renderedH) / 2;

  ctx.save();
  ctx.clearRect(0, 0, dstW, dstH);
  if (mirrored) {
    ctx.translate(dstW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, offsetX, offsetY, renderedW, renderedH);
  ctx.restore();
}

function renderSwatchPills(items) {
  return items
    .map(
      (item) => `
      <div class="palette-item">
        <span class="palette-dot" style="background-color: ${item.hex}"></span>
        <span>${escapeHtml(item.name)}</span>
      </div>`
    )
    .join("");
}

function getFrameSvg(id) {
  const svgs = {
    cateye: `<svg viewBox="0 0 88 36" fill="none"><path d="M6 10L36 13C36 23 28 29 20 29C11 29 7 21 6 10Z" stroke="currentColor" stroke-width="2.4"/><path d="M82 10L52 13C52 23 60 29 68 29C77 29 81 21 82 10Z" stroke="currentColor" stroke-width="2.4"/><path d="M36 14C40 12 48 12 52 14" stroke="currentColor" stroke-width="2.2"/></svg>`,
    round: `<svg viewBox="0 0 88 36" fill="none"><circle cx="23" cy="18" r="12" stroke="currentColor" stroke-width="2.2"/><circle cx="65" cy="18" r="12" stroke="currentColor" stroke-width="2.2"/><path d="M35 17C40 14 48 14 53 17" stroke="currentColor" stroke-width="2.2"/></svg>`,
    rectangular: `<svg viewBox="0 0 88 36" fill="none"><rect x="7" y="9" width="30" height="19" rx="4" stroke="currentColor" stroke-width="2.4"/><rect x="51" y="9" width="30" height="19" rx="4" stroke="currentColor" stroke-width="2.4"/><path d="M37 16H51" stroke="currentColor" stroke-width="2.2"/></svg>`,
    browline: `<svg viewBox="0 0 88 36" fill="none"><rect x="8" y="10" width="29" height="18" rx="7" stroke="currentColor" stroke-width="1.5"/><rect x="51" y="10" width="29" height="18" rx="7" stroke="currentColor" stroke-width="1.5"/><path d="M7 13C14 8 30 8 38 13" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M50 13C58 8 74 8 81 13" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M37 15H51" stroke="currentColor" stroke-width="2"/></svg>`,
    aviator: `<svg viewBox="0 0 88 36" fill="none"><path d="M8 10H38C38 22 31 29 22 29C13 29 8 21 8 10Z" stroke="currentColor" stroke-width="2"/><path d="M50 10H80C80 21 75 29 66 29C57 29 50 22 50 10Z" stroke="currentColor" stroke-width="2"/><path d="M34 10H54M38 15C41 13 47 13 50 15" stroke="currentColor" stroke-width="2"/></svg>`
  };
  return svgs[id] || svgs.rectangular;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

initApp();
