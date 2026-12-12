/**
 * tryon-renderer.js
 * Merender overlay mesh wajah, peta kontur/highlight, virtual lip tint,
 * cheek blush, dan 5 siluet frame kacamata sesuai landmark wajah.
 */

import { FACE_LANDMARK_IDS } from "./face-engine.js";

export function renderOverlay(ctx, width, height, landmarks, state) {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || !landmarks.length) return;

  const toPx = (pt) => ({
    x: (state.mirrored ? 1 - pt.x : pt.x) * width,
    y: pt.y * height
  });

  // 1. Virtual Blush
  if (state.blushColor && state.blushColor !== "none") {
    drawBlush(ctx, toPx, landmarks, width, state.blushColor, state.shapeId);
  }

  // 2. Virtual Lip Tint
  if (state.lipColor && state.lipColor !== "none") {
    drawLipTint(ctx, toPx, landmarks, state.lipColor);
  }

  // 3. Peta Kontur & Highlight
  if (state.showContourGuide) {
    drawContourGuide(ctx, toPx, landmarks, width, state.shapeId);
  }

  // 4. Virtual Glasses Frame
  if (state.glassesFrame && state.glassesFrame !== "none") {
    drawGlassesFrame(ctx, toPx, landmarks, state.glassesFrame, state.frameColor || "#221e20");
  }

  // 5. Landmark Mesh & Garis Proporsi
  if (state.showMesh) {
    drawMesh(ctx, toPx, landmarks);
  }
}

function drawMesh(ctx, toPx, landmarks) {
  ctx.save();
  // Kontur oval wajah
  ctx.beginPath();
  FACE_LANDMARK_IDS.faceOval.forEach((id, i) => {
    const p = toPx(landmarks[id]);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.strokeStyle = "rgba(246, 201, 142, 0.52)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Garis proporsi lebar dahi, tulang pipi, rahang, dan panjang wajah
  const drawMeasure = (aId, bId, color) => {
    const a = toPx(landmarks[aId]);
    const b = toPx(landmarks[bId]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);
    [a, b].forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
  };

  drawMeasure(FACE_LANDMARK_IDS.foreheadTop, FACE_LANDMARK_IDS.chinBottom, "rgba(255,255,255,0.55)");
  drawMeasure(FACE_LANDMARK_IDS.foreheadLeft, FACE_LANDMARK_IDS.foreheadRight, "rgba(246,201,142,0.75)");
  drawMeasure(FACE_LANDMARK_IDS.cheekLeftOuter, FACE_LANDMARK_IDS.cheekRightOuter, "rgba(232,141,126,0.85)");
  drawMeasure(FACE_LANDMARK_IDS.jawLeft, FACE_LANDMARK_IDS.jawRight, "rgba(167,219,205,0.8)");

  // Titik landmark halus
  ctx.fillStyle = "rgba(255, 245, 232, 0.45)";
  for (let i = 0; i < landmarks.length; i += 4) {
    const p = toPx(landmarks[i]);
    ctx.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6);
  }
  ctx.restore();
}

function drawLipTint(ctx, toPx, landmarks, hexColor) {
  ctx.save();
  ctx.beginPath();
  FACE_LANDMARK_IDS.outerLip.forEach((id, idx) => {
    const p = toPx(landmarks[id]);
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();

  // Lubang mulut bagian dalam (even-odd) agar gigi tidak ikut terwarnai
  FACE_LANDMARK_IDS.innerLip.forEach((id, idx) => {
    const p = toPx(landmarks[id]);
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();

  ctx.filter = "blur(1.5px)";
  ctx.globalAlpha = 0.48;
  ctx.fillStyle = hexColor;
  ctx.fill("evenodd");
  ctx.restore();
}

function drawBlush(ctx, toPx, landmarks, width, hexColor, shapeId) {
  const leftCheek = toPx(landmarks[FACE_LANDMARK_IDS.leftCheekCenter]);
  const rightCheek = toPx(landmarks[FACE_LANDMARK_IDS.rightCheekCenter]);
  const faceW = Math.abs(
    toPx(landmarks[FACE_LANDMARK_IDS.cheekRightOuter]).x - toPx(landmarks[FACE_LANDMARK_IDS.cheekLeftOuter]).x
  );
  const radius = Math.max(22, faceW * 0.19);
  const yOffset = shapeId === "round" ? -radius * 0.35 : shapeId === "heart" ? radius * 0.15 : 0;

  ctx.save();
  ctx.globalAlpha = 0.34;
  [leftCheek, rightCheek].forEach((c) => {
    const grad = ctx.createRadialGradient(c.x, c.y + yOffset, radius * 0.1, c.x, c.y + yOffset, radius);
    grad.addColorStop(0, hexColor);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(c.x, c.y + yOffset, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawContourGuide(ctx, toPx, landmarks, width, shapeId) {
  ctx.save();
  const cheekL = toPx(landmarks[FACE_LANDMARK_IDS.cheekLeftOuter]);
  const cheekR = toPx(landmarks[FACE_LANDMARK_IDS.cheekRightOuter]);
  const jawL = toPx(landmarks[FACE_LANDMARK_IDS.jawLeft]);
  const jawR = toPx(landmarks[FACE_LANDMARK_IDS.jawRight]);
  const foreheadL = toPx(landmarks[FACE_LANDMARK_IDS.foreheadLeft]);
  const foreheadR = toPx(landmarks[FACE_LANDMARK_IDS.foreheadRight]);
  const noseTop = toPx(landmarks[FACE_LANDMARK_IDS.noseBridgeMid]);
  const noseTip = toPx(landmarks[FACE_LANDMARK_IDS.noseTip]);
  const chin = toPx(landmarks[FACE_LANDMARK_IDS.chinBottom]);
  const foreheadMid = toPx(landmarks[FACE_LANDMARK_IDS.foreheadCenter]);

  // Zona Kontur (garis cokelat hangat putus-putus)
  ctx.strokeStyle = "rgba(138, 79, 52, 0.85)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.setLineDash([7, 6]);

  // Pipi kiri & kanan
  ctx.beginPath();
  ctx.moveTo(cheekL.x, cheekL.y + 8);
  ctx.lineTo((cheekL.x + jawL.x) / 2 + 12, (cheekL.y + jawL.y) / 2);
  ctx.moveTo(cheekR.x, cheekR.y + 8);
  ctx.lineTo((cheekR.x + jawR.x) / 2 - 12, (cheekR.y + jawR.y) / 2);
  ctx.stroke();

  if (shapeId === "round" || shapeId === "square" || shapeId === "heart") {
    // Pelipis luar
    ctx.beginPath();
    ctx.moveTo(foreheadL.x, foreheadL.y);
    ctx.lineTo(foreheadL.x - 8, foreheadL.y + 24);
    ctx.moveTo(foreheadR.x, foreheadR.y);
    ctx.lineTo(foreheadR.x + 8, foreheadR.y + 24);
    ctx.stroke();
  }

  // Zona Highlight (cahaya emas lembut)
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255, 244, 214, 0.58)";
  [
    { x: foreheadMid.x, y: foreheadMid.y + 4, r: 10 },
    { x: noseTop.x, y: (noseTop.y + noseTip.y) / 2, r: 6 },
    { x: chin.x, y: chin.y - 16, r: 8 }
  ].forEach((h) => {
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawGlassesFrame(ctx, toPx, landmarks, frameType, frameColor) {
  const leftOuter = toPx(landmarks[FACE_LANDMARK_IDS.leftEyeOuter]);
  const leftInner = toPx(landmarks[FACE_LANDMARK_IDS.leftEyeInner]);
  const rightInner = toPx(landmarks[FACE_LANDMARK_IDS.rightEyeInner]);
  const rightOuter = toPx(landmarks[FACE_LANDMARK_IDS.rightEyeOuter]);
  const bridge = toPx(landmarks[FACE_LANDMARK_IDS.noseBridgeTop]);

  // Pastikan kiri secara visual di X lebih kecil
  const lCenter = { x: (leftOuter.x + leftInner.x) / 2, y: (leftOuter.y + leftInner.y) / 2 };
  const rCenter = { x: (rightOuter.x + rightInner.x) / 2, y: (rightOuter.y + rightInner.y) / 2 };
  const eyeLeft = lCenter.x < rCenter.x ? lCenter : rCenter;
  const eyeRight = lCenter.x < rCenter.x ? rCenter : lCenter;

  const ipd = Math.hypot(eyeRight.x - eyeLeft.x, eyeRight.y - eyeLeft.y);
  const angle = Math.atan2(eyeRight.y - eyeLeft.y, eyeRight.x - eyeLeft.x);
  const midX = (eyeLeft.x + eyeRight.x) / 2;
  const midY = (eyeLeft.y + eyeRight.y) / 2;

  const lensW = ipd * 0.72;
  const lensH =
    frameType === "round" ? lensW * 0.88 : frameType === "aviator" ? lensW * 0.84 : frameType === "rectangular" ? lensW * 0.6 : lensW * 0.68;
  const halfGap = ipd * 0.14;

  ctx.save();
  ctx.translate(midX, midY);
  ctx.rotate(angle);

  const drawLensPair = (drawSingleLens, strokeWidth = 3.2, isBrowline = false) => {
    [-1, 1].forEach((side) => {
      const cx = side * (halfGap + lensW / 2);
      ctx.save();
      ctx.beginPath();
      drawSingleLens(cx, 0, lensW, lensH, side);
      ctx.closePath();

      // Lensa transparan tipis + kilau halus
      const lensGrad = ctx.createLinearGradient(cx - lensW / 2, -lensH / 2, cx + lensW / 2, lensH / 2);
      lensGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      lensGrad.addColorStop(0.45, "rgba(220, 236, 245, 0.08)");
      lensGrad.addColorStop(1, "rgba(255, 255, 255, 0.16)");
      ctx.fillStyle = lensGrad;
      ctx.fill();

      ctx.strokeStyle = isBrowline ? "rgba(70,64,66,0.65)" : frameColor;
      ctx.lineWidth = isBrowline ? 1.8 : strokeWidth;
      ctx.stroke();

      if (isBrowline) {
        // Bagian atas tebal khas Browline
        ctx.beginPath();
        ctx.moveTo(cx - lensW * 0.5, -lensH * 0.18);
        ctx.quadraticCurveTo(cx, -lensH * 0.58, cx + lensW * 0.5, -lensH * 0.18);
        ctx.strokeStyle = frameColor;
        ctx.lineWidth = 5.2;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.restore();
    });

    // Bridge hidung
    ctx.beginPath();
    ctx.moveTo(-halfGap, -lensH * 0.1);
    ctx.quadraticCurveTo(0, -lensH * 0.24, halfGap, -lensH * 0.1);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();

    // Gagang samping kecil
    ctx.beginPath();
    ctx.moveTo(-(halfGap + lensW), -lensH * 0.16);
    ctx.lineTo(-(halfGap + lensW + ipd * 0.16), -lensH * 0.2);
    ctx.moveTo(halfGap + lensW, -lensH * 0.16);
    ctx.lineTo(halfGap + lensW + ipd * 0.16, -lensH * 0.2);
    ctx.stroke();
  };

  if (frameType === "round") {
    drawLensPair((cx, cy, w, h) => {
      ctx.ellipse(cx, cy, w * 0.48, h * 0.48, 0, 0, Math.PI * 2);
    }, 2.8);
  } else if (frameType === "rectangular") {
    drawLensPair((cx, cy, w, h) => {
      roundRectPath(ctx, cx - w / 2, cy - h / 2, w, h, 7);
    }, 3.4);
  } else if (frameType === "cateye") {
    drawLensPair((cx, cy, w, h, side) => {
      const outerLift = -h * 0.58;
      const innerTop = -h * 0.36;
      const xIn = cx - side * (w * 0.48);
      const xOut = cx + side * (w * 0.54);
      ctx.moveTo(xIn, innerTop);
      ctx.lineTo(xOut, outerLift);
      ctx.quadraticCurveTo(xOut + side * 4, cy + h * 0.15, cx + side * (w * 0.22), cy + h * 0.46);
      ctx.quadraticCurveTo(cx - side * (w * 0.25), cy + h * 0.5, xIn, cy + h * 0.12);
    }, 3.6);
  } else if (frameType === "browline") {
    drawLensPair(
      (cx, cy, w, h) => {
        roundRectPath(ctx, cx - w / 2, cy - h / 2, w, h, 12);
      },
      2.2,
      true
    );
  } else if (frameType === "aviator") {
    drawLensPair((cx, cy, w, h, side) => {
      const xIn = cx - side * (w * 0.46);
      const xOut = cx + side * (w * 0.5);
      ctx.moveTo(xIn, -h * 0.42);
      ctx.lineTo(xOut, -h * 0.38);
      ctx.bezierCurveTo(
        xOut + side * 6,
        h * 0.35,
        cx + side * (w * 0.18),
        h * 0.56,
        cx - side * (w * 0.08),
        h * 0.48
      );
      ctx.bezierCurveTo(xIn - side * 6, h * 0.34, xIn, -h * 0.1, xIn, -h * 0.42);
    }, 2.4);

    // Double bar khas Aviator
    ctx.beginPath();
    ctx.moveTo(-halfGap - lensW * 0.2, -lensH * 0.41);
    ctx.lineTo(halfGap + lensW * 0.2, -lensH * 0.41);
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Sedikit koreksi agar lintasan bridge tidak bertabrakan dengan lintasan luar
  void bridge;
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
}
