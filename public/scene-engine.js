/* =========================================================================
   TextMotion — Scene Engine
   1) analyzeText(): scans the user's sentence for keywords and picks a
      background scene + a character action.
   2) recordAnimation(): draws that scene on a canvas frame-by-frame using
      requestAnimationFrame, while simultaneously recording the canvas
      output as a real .webm video via the MediaRecorder API.
   ========================================================================= */

// ---------- 1. Text understanding (keyword-based) ----------
const BACKGROUND_KEYWORDS = {
  garden: ["garden", "bagicha", "bageecha", "bagiche", "park", "bagia"],
  beach: ["beach", "samundar", "samandar", "sea", "ocean", "samudra"],
  night: ["night", "raat", "moon", "chand", "stars", "sitare"],
  home: ["home", "ghar", "house"],
  school: ["school", "college", "university"]
};

const ACTION_KEYWORDS = {
  run: ["running", "run", "daud", "bhaag", "bhag rahi", "bhag raha"],
  walk: ["walk", "walking", "ja rahi", "ja raha", "jaungi", "jaunga", "chal rahi", "chal raha"],
  dance: ["dance", "dancing", "naach", "naac"],
  jump: ["jump", "jumping", "kood", "kud"],
  sleep: ["sleep", "sleeping", "so rahi", "so raha", "neend"],
  fly: ["fly", "flying", "ud rahi", "ud raha", "udaan"]
};

export function analyzeText(text) {
  const lower = (text || "").toLowerCase();

  let background = "default";
  for (const [key, words] of Object.entries(BACKGROUND_KEYWORDS)) {
    if (words.some(w => lower.includes(w))) { background = key; break; }
  }

  let action = "idle";
  for (const [key, words] of Object.entries(ACTION_KEYWORDS)) {
    if (words.some(w => lower.includes(w))) { action = key; break; }
  }

  return { background, action };
}

// ---------- 2. Background renderers ----------
function drawBackground(ctx, w, h, type, t) {
  ctx.clearRect(0, 0, w, h);

  const skies = {
    garden: ["#bfe8ff", "#eaf9e6"],
    beach: ["#bdeeff", "#ffe9b3"],
    night: ["#03060d", "#0d1a2b"],
    home: ["#dcefff", "#f3f3f3"],
    school: ["#cfe8ff", "#eef2f5"],
    default: ["#cfe9ff", "#eaf6ff"]
  };
  const [skyTop, skyBottom] = skies[type] || skies.default;
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.75);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h * 0.78);

  const groundColors = { garden: "#8fd17a", beach: "#f2d189", home: "#d8cdb8", school: "#c9c9c9", night: "#12212f", default: "#a9d68f" };
  ctx.fillStyle = groundColors[type] || groundColors.default;
  ctx.fillRect(0, h * 0.78, w, h * 0.22);

  if (type === "night") {
    ctx.fillStyle = "#f4f0d8";
    ctx.beginPath(); ctx.arc(w * 0.82, h * 0.18, 26, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 18; i++) {
      const sx = (i * 47 + (t * 5) % 30) % w;
      const sy = (i * 29) % (h * 0.55);
      ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.abs(Math.sin(t + i))})`;
      ctx.fillRect(sx, sy, 2, 2);
    }
  } else {
    ctx.fillStyle = "#ffd85c";
    ctx.beginPath(); ctx.arc(w * 0.85, h * 0.16, 24, 0, Math.PI * 2); ctx.fill();
    for (let c = 0; c < 3; c++) {
      const cx = ((w * 0.2) + c * (w / 2.2) + t * 12) % (w + 80) - 40;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.ellipse(cx, 30 + c * 14, w * 0.07, h * 0.03, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + w * 0.06, 27 + c * 14, w * 0.05, h * 0.025, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (type === "garden" || type === "default") {
    const treeXs = [w * 0.18, w * 0.5, w * 0.85];
    treeXs.forEach(tx => drawTree(ctx, tx, h * 0.78, w));
    for (let i = 0; i < 6; i++) {
      const fx = (w / 7) * (i + 1);
      const fy = h * 0.92 + (i % 2) * 6;
      ctx.fillStyle = ["#ff6b9d", "#ffd166", "#c77dff"][i % 3];
      ctx.beginPath(); ctx.arc(fx, fy, w * 0.017, 0, Math.PI * 2); ctx.fill();
    }
  } else if (type === "beach") {
    ctx.fillStyle = "#3aa6d9";
    ctx.fillRect(0, h * 0.78, w, h * 0.03);
    for (let i = 0; i < 4; i++) {
      const wx = ((i * (w / 3.2)) + t * 40) % (w + 60) - 30;
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(wx, h * 0.8); ctx.quadraticCurveTo(wx + 20, h * 0.77, wx + 40, h * 0.8); ctx.stroke();
    }
  } else if (type === "home") {
    const houseW = w * 0.42, houseH = h * 0.32, hx = w * 0.5, hy = h * 0.46;
    ctx.fillStyle = "#e0847a";
    ctx.fillRect(hx, hy, houseW, houseH);
    ctx.beginPath();
    ctx.moveTo(hx - houseW * 0.12, hy);
    ctx.lineTo(hx + houseW * 0.5, hy - houseH * 0.55);
    ctx.lineTo(hx + houseW * 1.12, hy);
    ctx.closePath();
    ctx.fillStyle = "#7a3b2e"; ctx.fill();
    ctx.fillStyle = "#a3d4f0";
    ctx.fillRect(hx + houseW * 0.14, hy + houseH * 0.28, houseW * 0.22, houseH * 0.32);
    ctx.fillRect(hx + houseW * 0.64, hy + houseH * 0.28, houseW * 0.22, houseH * 0.32);
  } else if (type === "school") {
    const bldW = w * 0.5, bldH = h * 0.35, bx = w * 0.45, by = h * 0.4;
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(bx, by, bldW, bldH);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#a3d4f0";
      ctx.fillRect(bx + bldW * 0.12 + i * bldW * 0.28, by + bldH * 0.3, bldW * 0.18, bldH * 0.3);
    }
  }
}

function drawTree(ctx, x, groundY, w) {
  const s = Math.max(0.6, w / 400);
  ctx.fillStyle = "#7a5230";
  ctx.fillRect(x - 4 * s, groundY - 45 * s, 8 * s, 45 * s);
  ctx.fillStyle = "#4d9e50";
  ctx.beginPath(); ctx.arc(x, groundY - 55 * s, 24 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 16 * s, groundY - 45 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 16 * s, groundY - 45 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
}

// ---------- 3. Character renderer ----------
function drawCharacter(ctx, cx, groundY, action, t) {
  ctx.save();
  ctx.translate(cx, groundY);

  let bodyTilt = 0, bob = 0, armSwing = 0, legSwing = 0;
  const speed = action === "run" ? 10 : 6;

  if (action === "walk" || action === "run") {
    legSwing = Math.sin(t * speed) * (action === "run" ? 32 : 22);
    armSwing = Math.sin(t * speed + Math.PI) * (action === "run" ? 28 : 18);
    bob = Math.abs(Math.sin(t * speed)) * (action === "run" ? 6 : 3);
    bodyTilt = action === "run" ? -8 : 0;
  } else if (action === "dance") {
    bodyTilt = Math.sin(t * 6) * 12;
    armSwing = Math.sin(t * 6) * 40;
    bob = Math.abs(Math.sin(t * 12)) * 8;
  } else if (action === "jump") {
    bob = Math.abs(Math.sin(t * 4)) * 40;
    legSwing = 10;
  } else if (action === "sleep") {
    bodyTilt = 90;
    bob = 30;
  } else if (action === "fly") {
    armSwing = Math.sin(t * 8) * 50;
    bob = Math.sin(t * 3) * 20 - 40;
    bodyTilt = -20;
  } else {
    bob = Math.sin(t * 2) * 2;
  }

  ctx.translate(0, -bob);
  ctx.scale(1.15, 1.15);
  ctx.rotate((bodyTilt * Math.PI) / 180);

  ctx.strokeStyle = "#2b2140";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-10 + legSwing * 0.3, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(10 - legSwing * 0.3, 0); ctx.stroke();

  ctx.strokeStyle = "#ff6b81";
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -70); ctx.stroke();

  ctx.strokeStyle = "#2b2140";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(-16 + armSwing * 0.3, -40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(16 - armSwing * 0.3, -40); ctx.stroke();

  ctx.fillStyle = "#ffd9b3";
  ctx.beginPath(); ctx.arc(0, -82, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 1; ctx.stroke();

  ctx.restore();
}

// ---------- 4. Animate + record ----------
export function recordAnimation(canvas, sceneConfig, durationMs = 3000) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const { background, action } = sceneConfig;

  return new Promise((resolve, reject) => {
    let stream, recorder;
    const candidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    const supported = candidates.find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));

    try {
      stream = canvas.captureStream(30);
      recorder = supported
        ? new MediaRecorder(stream, { mimeType: supported })
        : new MediaRecorder(stream);
    } catch (err) {
      reject(new Error("Your browser does not support video recording (MediaRecorder)."));
      return;
    }

    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
    recorder.onerror = (e) => reject(e.error || new Error("Recording failed"));

    recorder.start();

    let startTs = null;
    const moving = action === "walk" || action === "run" || action === "fly";
    const marginX = 60;

    function frame(ts) {
      if (!startTs) startTs = ts;
      const elapsed = ts - startTs;
      const t = elapsed / 1000;
      const progress = Math.min(1, elapsed / durationMs);

      drawBackground(ctx, w, h, background, t);

      const charX = moving
        ? marginX + progress * (w - marginX * 2)
        : w / 2;
      const groundY = h * 0.78;

      drawCharacter(ctx, charX, groundY, action, t);

      if (elapsed < durationMs) {
        requestAnimationFrame(frame);
      } else {
        recorder.stop();
      }
    }
    requestAnimationFrame(frame);
  });
}