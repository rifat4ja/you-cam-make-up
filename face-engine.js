/**
 * face-engine.js
 * Memuat MediaPipe Face Landmarker secara lokal di browser,
 * menghitung rasio geometri wajah, bentuk mata, squint cues,
 * serta menganalisis warna kulit (skin depth, undertone, contrast).
 */

const TASKS_VISION_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
const WASM_ROOT = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

export const FACE_LANDMARK_IDS = {
  foreheadTop: 10,
  chinBottom: 152,
  foreheadLeft: 54,
  foreheadRight: 284,
  cheekLeftOuter: 234,
  cheekRightOuter: 454,
  jawLeft: 172,
  jawRight: 397,
  chinLeft: 149,
  chinRight: 378,
  noseBridgeTop: 168,
  noseBridgeMid: 6,
  noseTip: 1,
  leftEyeOuter: 33,
  leftEyeInner: 133,
  leftEyeTop: 159,
  leftEyeBottom: 145,
  rightEyeOuter: 263,
  rightEyeInner: 362,
  rightEyeTop: 386,
  rightEyeBottom: 374,
  leftBrowMid: 105,
  rightBrowMid: 334,
  leftCheekCenter: 118,
  rightCheekCenter: 347,
  foreheadCenter: 151,
  // Outer lip loop (clockwise)
  outerLip: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146],
  // Inner mouth opening to exclude from lip fill
  innerLip: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95],
  // Face oval contour
  faceOval: [
    10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
    397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
    172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109
  ]
};

export class FaceEngine {
  constructor() {
    this.landmarker = null;
    this.runningMode = "VIDEO";
    this.ready = false;
    this.fallbackMode = false;
  }

  async init(onStatus) {
    if (this.ready) return true;
    try {
      onStatus?.("Mengunduh model Face Landmarker…");
      const vision = await import(/* @vite-ignore */ TASKS_VISION_CDN);
      const { FaceLandmarker, FilesetResolver } = vision;
      const filesetResolver = await FilesetResolver.forVisionTasks(WASM_ROOT);
      this.landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: "GPU"
        },
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
        runningMode: "VIDEO",
        numFaces: 1
      });
      this.runningMode = "VIDEO";
      this.ready = true;
      this.fallbackMode = false;
      onStatus?.("Model AI Siap (478 Landmark)");
      return true;
    } catch (err) {
      console.warn("MediaPipe gagal dimuat, beralih ke mode heuristik:", err);
      this.fallbackMode = true;
      this.ready = true;
      onStatus?.("Mode Offline (Analisis Dasar)");
      return false;
    }
  }

  async ensureMode(mode) {
    if (!this.landmarker || this.runningMode === mode) return;
    await this.landmarker.setOptions({ runningMode: mode });
    this.runningMode = mode;
  }

  async detectVideo(videoEl, timestampMs) {
    if (this.fallbackMode || !this.landmarker) {
      return { landmarks: createFallbackLandmarks(), blendshapes: null, isFallback: true };
    }
    await this.ensureMode("VIDEO");
    const result = this.landmarker.detectForVideo(videoEl, timestampMs);
    if (!result?.faceLandmarks?.length) return null;
    return {
      landmarks: result.faceLandmarks[0],
      blendshapes: result.faceBlendshapes?.[0]?.categories || null,
      isFallback: false
    };
  }

  async detectImage(imageOrCanvas) {
    if (this.fallbackMode || !this.landmarker) {
      return { landmarks: createFallbackLandmarks(), blendshapes: null, isFallback: true };
    }
    await this.ensureMode("IMAGE");
    const result = this.landmarker.detect(imageOrCanvas);
    if (!result?.faceLandmarks?.length) return null;
    return {
      landmarks: result.faceLandmarks[0],
      blendshapes: result.faceBlendshapes?.[0]?.categories || null,
      isFallback: false
    };
  }
}

function dist(a, b, w = 1, h = 1) {
  const dx = (a.x - b.x) * w;
  const dy = (a.y - b.y) * h;
  return Math.hypot(dx, dy);
}

/**
 * Menghitung proporsi anatomi wajah dan mengklasifikasikan bentuk wajah + mata.
 */
export function analyzeFaceGeometry(landmarks, blendshapes, width, height) {
  const pt = (id) => landmarks[id];

  const faceLength = dist(pt(FACE_LANDMARK_IDS.foreheadTop), pt(FACE_LANDMARK_IDS.chinBottom), width, height);
  // MediaPipe titik 10 berada di batas atas dahi (dekat garis rambut tengah); koreksi +10% untuk estimasi hairline penuh
  const estimatedFullLength = faceLength * 1.1;

  const foreheadWidth = dist(pt(FACE_LANDMARK_IDS.foreheadLeft), pt(FACE_LANDMARK_IDS.foreheadRight), width, height);
  const cheekboneWidth = dist(pt(FACE_LANDMARK_IDS.cheekLeftOuter), pt(FACE_LANDMARK_IDS.cheekRightOuter), width, height);
  const jawWidth = dist(pt(FACE_LANDMARK_IDS.jawLeft), pt(FACE_LANDMARK_IDS.jawRight), width, height);
  const chinWidth = dist(pt(FACE_LANDMARK_IDS.chinLeft), pt(FACE_LANDMARK_IDS.chinRight), width, height);

  const lengthToWidthRatio = estimatedFullLength / Math.max(cheekboneWidth, 1);
  const foreheadToJawRatio = foreheadWidth / Math.max(jawWidth, 1);
  const cheekToForeheadRatio = cheekboneWidth / Math.max(foreheadWidth, 1);
  const cheekToJawRatio = cheekboneWidth / Math.max(jawWidth, 1);
  const jawTaper = chinWidth / Math.max(jawWidth, 1);

  // Klasifikasi bentuk wajah berbasis rasio proporsi
  let shapeId = "oval";
  if (lengthToWidthRatio >= 1.48 && Math.abs(foreheadWidth - jawWidth) / cheekboneWidth < 0.14) {
    shapeId = "oblong";
  } else if (cheekToForeheadRatio > 1.12 && cheekToJawRatio > 1.18 && jawTaper < 0.56) {
    shapeId = "diamond";
  } else if (foreheadToJawRatio >= 1.15 && jawTaper < 0.58) {
    shapeId = "heart";
  } else if (lengthToWidthRatio <= 1.24) {
    if (jawWidth / cheekboneWidth >= 0.84 && jawTaper >= 0.56) {
      shapeId = "square";
    } else {
      shapeId = "round";
    }
  } else if (jawWidth / cheekboneWidth >= 0.86 && jawTaper >= 0.57) {
    shapeId = "square";
  } else {
    shapeId = "oval";
  }

  // Analisis mata & jarak antar mata
  const leftEyeW = dist(pt(FACE_LANDMARK_IDS.leftEyeOuter), pt(FACE_LANDMARK_IDS.leftEyeInner), width, height);
  const rightEyeW = dist(pt(FACE_LANDMARK_IDS.rightEyeOuter), pt(FACE_LANDMARK_IDS.rightEyeInner), width, height);
  const avgEyeW = (leftEyeW + rightEyeW) / 2;
  const interEyeDist = dist(pt(FACE_LANDMARK_IDS.leftEyeInner), pt(FACE_LANDMARK_IDS.rightEyeInner), width, height);
  const eyeSpacingRatio = interEyeDist / Math.max(avgEyeW, 1);

  let eyeSpacing = "balanced";
  if (eyeSpacingRatio < 0.92) eyeSpacing = "close";
  else if (eyeSpacingRatio > 1.12) eyeSpacing = "wide";

  // Eye aspect ratio (tinggi bukaan mata / lebar mata)
  const leftEyeH = dist(pt(FACE_LANDMARK_IDS.leftEyeTop), pt(FACE_LANDMARK_IDS.leftEyeBottom), width, height);
  const rightEyeH = dist(pt(FACE_LANDMARK_IDS.rightEyeTop), pt(FACE_LANDMARK_IDS.rightEyeBottom), width, height);
  const eyeAspectRatio = ((leftEyeH + rightEyeH) / 2) / Math.max(avgEyeW, 1);

  // Kemiringan sudut luar mata (tilt)
  const leftTilt = (pt(FACE_LANDMARK_IDS.leftEyeInner).y - pt(FACE_LANDMARK_IDS.leftEyeOuter).y) * height;
  const rightTilt = (pt(FACE_LANDMARK_IDS.rightEyeInner).y - pt(FACE_LANDMARK_IDS.rightEyeOuter).y) * height;
  const avgTiltNorm = ((leftTilt + rightTilt) / 2) / Math.max(avgEyeW, 1);

  let eyeShape = "almond";
  if (eyeAspectRatio >= 0.36) {
    eyeShape = "round";
  } else if (avgTiltNorm >= 0.065) {
    eyeShape = "upturned";
  } else if (avgTiltNorm <= -0.045) {
    eyeShape = "downturned";
  } else if (eyeAspectRatio <= 0.25) {
    eyeShape = "hooded";
  }

  // Jarak alis ke kelopak atas
  const browGap =
    (dist(pt(FACE_LANDMARK_IDS.leftBrowMid), pt(FACE_LANDMARK_IDS.leftEyeTop), width, height) +
      dist(pt(FACE_LANDMARK_IDS.rightBrowMid), pt(FACE_LANDMARK_IDS.rightEyeTop), width, height)) /
    (2 * Math.max(avgEyeW, 1));

  // Cek indikasi menyipit (squint) dari blendshapes bila tersedia atau EAR rendah
  let squintScore = 0;
  if (blendshapes) {
    const map = Object.fromEntries(blendshapes.map((b) => [b.categoryName, b.score]));
    squintScore = ((map.eyeSquintLeft || 0) + (map.eyeSquintRight || 0)) / 2;
  } else if (eyeAspectRatio < 0.22) {
    squintScore = 0.35;
  }

  // Lebar batang hidung / interpupillary untuk ukuran frame kacamata
  const leftPupil = landmarks[468] || {
    x: (pt(FACE_LANDMARK_IDS.leftEyeOuter).x + pt(FACE_LANDMARK_IDS.leftEyeInner).x) / 2,
    y: (pt(FACE_LANDMARK_IDS.leftEyeTop).y + pt(FACE_LANDMARK_IDS.leftEyeBottom).y) / 2
  };
  const rightPupil = landmarks[473] || {
    x: (pt(FACE_LANDMARK_IDS.rightEyeOuter).x + pt(FACE_LANDMARK_IDS.rightEyeInner).x) / 2,
    y: (pt(FACE_LANDMARK_IDS.rightEyeTop).y + pt(FACE_LANDMARK_IDS.rightEyeBottom).y) / 2
  };
  const pupillaryToFaceRatio = dist(leftPupil, rightPupil, width, height) / Math.max(cheekboneWidth, 1);

  return {
    shapeId,
    lengthToWidthRatio: Number(lengthToWidthRatio.toFixed(2)),
    foreheadToJawRatio: Number(foreheadToJawRatio.toFixed(2)),
    cheekToJawRatio: Number(cheekToJawRatio.toFixed(2)),
    eyeShape,
    eyeSpacing,
    eyeSpacingRatio: Number(eyeSpacingRatio.toFixed(2)),
    eyeAspectRatio: Number(eyeAspectRatio.toFixed(2)),
    browGapRatio: Number(browGap.toFixed(2)),
    pupillaryToFaceRatio: Number(pupillaryToFaceRatio.toFixed(2)),
    squintDetected: squintScore >= 0.28,
    squintScore: Number(squintScore.toFixed(2))
  };
}

/**
 * Mengambil sampel RGB dari area kulit bersih (pipi kiri, pipi kanan, dahi)
 * lalu menghitung ITA° (skin depth), undertone (warm/cool/neutral/olive), dan kontras wajah.
 */
export function analyzeSkinAndContrast(canvas, landmarks) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h).data;

  const sampleRegion = (normPt, radiusPx = 10) => {
    const cx = Math.round(normPt.x * w);
    const cy = Math.round(normPt.y * h);
    const pixels = [];
    for (let dy = -radiusPx; dy <= radiusPx; dy += 2) {
      for (let dx = -radiusPx; dx <= radiusPx; dx += 2) {
        const px = Math.min(w - 1, Math.max(0, cx + dx));
        const py = Math.min(h - 1, Math.max(0, cy + dy));
        const idx = (py * w + px) * 4;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        pixels.push({ r, g, b, lum });
      }
    }
    // Buang 20% paling gelap dan 20% paling terang (bayangan/kilap minyak)
    pixels.sort((a, b) => a.lum - b.lum);
    const start = Math.floor(pixels.length * 0.2);
    const end = Math.max(start + 1, Math.ceil(pixels.length * 0.8));
    const slice = pixels.slice(start, end);
    const avg = slice.reduce(
      (acc, p) => {
        acc.r += p.r;
        acc.g += p.g;
        acc.b += p.b;
        acc.lum += p.lum;
        return acc;
      },
      { r: 0, g: 0, b: 0, lum: 0 }
    );
    const n = slice.length;
    return {
      r: avg.r / n,
      g: avg.g / n,
      b: avg.b / n,
      lum: avg.lum / n
    };
  };

  const radius = Math.max(6, Math.round(Math.min(w, h) * 0.02));
  const leftCheek = sampleRegion(landmarks[FACE_LANDMARK_IDS.leftCheekCenter], radius);
  const rightCheek = sampleRegion(landmarks[FACE_LANDMARK_IDS.rightCheekCenter], radius);
  const forehead = sampleRegion(landmarks[FACE_LANDMARK_IDS.foreheadCenter], radius);

  const skin = {
    r: Math.round((leftCheek.r + rightCheek.r + forehead.r) / 3),
    g: Math.round((leftCheek.g + rightCheek.g + forehead.g) / 3),
    b: Math.round((leftCheek.b + rightCheek.b + forehead.b) / 3)
  };

  // Konversi sRGB -> CIE Lab untuk ITA° dan undertone
  const lab = rgbToLab(skin.r, skin.g, skin.b);
  const itaDeg = (Math.atan2(lab.L - 50, Math.max(1, lab.b)) * 180) / Math.PI;

  let depthId = "medium";
  if (itaDeg > 48) depthId = "fair";
  else if (itaDeg > 30) depthId = "light";
  else if (itaDeg > 12) depthId = "medium";
  else if (itaDeg > -15) depthId = "tan";
  else depthId = "deep";

  // Undertone: rasio kehangatan (b* kuning vs a* merah-pink dan keseimbangan R/G/B)
  const warmthIndex = lab.b - lab.a * 0.55;
  const rgRatio = skin.g / Math.max(1, skin.r);
  let undertoneId = "neutral";
  if (warmthIndex >= 13 && rgRatio >= 0.78 && skin.b < skin.g * 0.86) {
    undertoneId = rgRatio > 0.85 && lab.a < 10 ? "olive" : "warm";
  } else if (warmthIndex <= 6.5 || (lab.a > lab.b * 0.85 && skin.b >= skin.g * 0.84)) {
    undertoneId = "cool";
  } else {
    undertoneId = "neutral";
  }

  // Sampling area alis untuk menghitung tingkat kontras fitur wajah vs kulit
  const leftBrow = sampleRegion(landmarks[FACE_LANDMARK_IDS.leftBrowMid], Math.max(4, Math.round(radius * 0.6)));
  const rightBrow = sampleRegion(landmarks[FACE_LANDMARK_IDS.rightBrowMid], Math.max(4, Math.round(radius * 0.6)));
  const browLum = (leftBrow.lum + rightBrow.lum) / 2;
  const skinLum = (leftCheek.lum + rightCheek.lum + forehead.lum) / 3;
  const contrastDelta = Math.max(0, skinLum - browLum);

  let contrastId = "medium";
  if (contrastDelta >= 68) contrastId = "high";
  else if (contrastDelta <= 34) contrastId = "low";

  const hex = `#${[skin.r, skin.g, skin.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

  return {
    rgb: skin,
    hex,
    depthId,
    undertoneId,
    contrastId,
    itaDeg: Math.round(itaDeg),
    brightness: Math.round(skinLum)
  };
}

/**
 * Evaluasi posisi & pencahayaan kamera sebelum pemindaian.
 */
export function evaluateFraming(canvas, landmarks) {
  if (!landmarks) {
    return { ready: false, lightLabel: "Cahaya: —", guideText: "Wajah belum terdeteksi — posisikan di tengah" };
  }
  const cheekL = landmarks[FACE_LANDMARK_IDS.cheekLeftOuter];
  const cheekR = landmarks[FACE_LANDMARK_IDS.cheekRightOuter];
  const top = landmarks[FACE_LANDMARK_IDS.foreheadTop];
  const chin = landmarks[FACE_LANDMARK_IDS.chinBottom];
  const nose = landmarks[FACE_LANDMARK_IDS.noseTip];

  const faceWidthRatio = Math.abs(cheekR.x - cheekL.x);
  const centerX = (cheekL.x + cheekR.x) / 2;
  const centerY = (top.y + chin.y) / 2;
  const yawBalance = Math.abs((nose.x - cheekL.x) - (cheekR.x - nose.x)) / Math.max(0.01, faceWidthRatio);

  // Cek kecerahan cepat di sekitar hidung/pipi
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const px = Math.min(canvas.width - 1, Math.max(0, Math.round(nose.x * canvas.width)));
  const py = Math.min(canvas.height - 1, Math.max(0, Math.round(nose.y * canvas.height)));
  const sample = ctx.getImageData(Math.max(0, px - 12), Math.max(0, py - 12), 24, 24).data;
  let lumSum = 0;
  for (let i = 0; i < sample.length; i += 4) {
    lumSum += 0.2126 * sample[i] + 0.7152 * sample[i + 1] + 0.0722 * sample[i + 2];
  }
  const avgLum = lumSum / (sample.length / 4);

  let lightLabel = "Cahaya: Baik";
  if (avgLum < 68) lightLabel = "Cahaya: Redup";
  else if (avgLum > 225) lightLabel = "Cahaya: Terlalu Silau";

  if (faceWidthRatio < 0.24) {
    return { ready: false, lightLabel, guideText: "Dekatkan wajah sedikit ke kamera" };
  }
  if (faceWidthRatio > 0.78) {
    return { ready: false, lightLabel, guideText: "Mundurkan wajah sedikit agar seluruh bingkai terlihat" };
  }
  if (Math.abs(centerX - 0.5) > 0.16 || Math.abs(centerY - 0.48) > 0.18) {
    return { ready: false, lightLabel, guideText: "Geser wajah ke bagian tengah bingkai" };
  }
  if (yawBalance > 0.28) {
    return { ready: false, lightLabel, guideText: "Hadapkan wajah lurus ke depan (jangan menoleh)" };
  }
  if (avgLum < 55) {
    return { ready: true, lightLabel, guideText: "Cahaya redup — tambah lampu depan agar warna kulit lebih akurat" };
  }
  return { ready: true, lightLabel, guideText: "Posisi ideal · Siap klik Mulai Scan!" };
}

function rgbToLab(r, g, b) {
  const srgb = [r / 255, g / 255, b / 255].map((c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  const [R, G, B] = srgb;
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = (R * 0.2126 + G * 0.7152 + B * 0.0722) / 1.0;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz)
  };
}

function createFallbackLandmarks() {
  // Peta landmark proporsional darurat jika browser benar-benar offline tanpa akses CDN
  const pts = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  const set = (id, x, y) => {
    pts[id] = { x, y, z: 0 };
  };
  set(10, 0.5, 0.22);
  set(152, 0.5, 0.78);
  set(54, 0.34, 0.3);
  set(284, 0.66, 0.3);
  set(234, 0.29, 0.48);
  set(454, 0.71, 0.48);
  set(172, 0.34, 0.65);
  set(397, 0.66, 0.65);
  set(149, 0.42, 0.74);
  set(378, 0.58, 0.74);
  set(168, 0.5, 0.43);
  set(6, 0.5, 0.48);
  set(1, 0.5, 0.56);
  set(33, 0.36, 0.44);
  set(133, 0.44, 0.445);
  set(159, 0.4, 0.428);
  set(145, 0.4, 0.458);
  set(263, 0.64, 0.44);
  set(362, 0.56, 0.445);
  set(386, 0.6, 0.428);
  set(374, 0.6, 0.458);
  set(105, 0.4, 0.37);
  set(334, 0.6, 0.37);
  set(118, 0.37, 0.55);
  set(347, 0.63, 0.55);
  set(151, 0.5, 0.29);
  set(468, 0.4, 0.442);
  set(473, 0.6, 0.442);
  return pts;
}
