import { analyzeText, recordAnimation } from "./scene-engine.js";

const token = localStorage.getItem("tm_token");
const name = localStorage.getItem("tm_name");

if (!token) {
  window.location.href = "login.html";
}

document.getElementById("userName").textContent = name ? `Hi, ${name}` : "";
document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("tm_token");
  localStorage.removeItem("tm_name");
  window.location.href = "login.html";
});

const chatWrap = document.getElementById("chatWrap");
const emptyHint = document.getElementById("emptyHint");
const textInput = document.getElementById("textInput");
const sendBtn = document.getElementById("sendBtn");
const workCanvas = document.getElementById("workCanvas");

function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${token}`, ...extra };
}

function sceneLabel(background, action) {
  const bg = { garden: "Garden", beach: "Beach", night: "Night", home: "Home", school: "School", default: "Outdoors" }[background] || "Scene";
  const act = { walk: "Walking", run: "Running", dance: "Dancing", jump: "Jumping", sleep: "Sleeping", fly: "Flying", idle: "Standing" }[action] || "";
  return `${bg} \u00B7 ${act}`;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function addUserBubble(text) {
  emptyHint.style.display = "none";
  const row = document.createElement("div");
  row.className = "bubble-row user";
  row.innerHTML = `<div class="bubble user"></div>`;
  row.querySelector(".bubble").textContent = text;
  chatWrap.appendChild(row);
  chatWrap.scrollTop = chatWrap.scrollHeight;
  return row;
}

function addLoadingBubble() {
  const row = document.createElement("div");
  row.className = "bubble-row bot";
  row.innerHTML = `<div class="bubble bot loading"><span class="spinner"></span> Generating your sticker...</div>`;
  chatWrap.appendChild(row);
  chatWrap.scrollTop = chatWrap.scrollHeight;
  return row;
}

function renderBotBubble({ id, videoSrc, background, action }) {
  const row = document.createElement("div");
  row.className = "bubble-row bot";
  row.innerHTML = `
    <div class="bubble bot" data-id="${id}">
      <span class="scene-tag">${sceneLabel(background, action)}</span>
      <video src="${videoSrc}" autoplay loop muted playsinline></video>
      <div class="bot-actions">
        <button class="download-btn">Download</button>
        <button class="danger delete-btn">Delete</button>
      </div>
    </div>
  `;
  row.querySelector(".download-btn").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = videoSrc;
    a.download = `textmotion-${id}.webm`;
    a.click();
  });
  row.querySelector(".delete-btn").addEventListener("click", async () => {
    if (!confirm("Delete this animation?")) return;
    await fetch(`/api/animations/${id}`, { method: "DELETE", headers: authHeaders() });
    row.remove();
    if (chatWrap.children.length === 0) emptyHint.style.display = "block";
  });
  return row;
}

function addUserBubbleEl(text) {
  const row = document.createElement("div");
  row.className = "bubble-row user";
  row.innerHTML = `<div class="bubble user"></div>`;
  row.querySelector(".bubble").textContent = text;
  return row;
}

async function loadHistory() {
  try {
    const res = await fetch("/api/animations", { headers: authHeaders() });
    if (res.status === 401) { window.location.href = "login.html"; return; }
    const items = await res.json();

    if (items.length > 0) emptyHint.style.display = "none";

    items.forEach(item => {
      chatWrap.appendChild(addUserBubbleEl(item.text));
      chatWrap.appendChild(renderBotBubble({
        id: item.id,
        videoSrc: item.videoDataUrl,
        background: item.background,
        action: item.action
      }));
    });
    chatWrap.scrollTop = chatWrap.scrollHeight;
  } catch (err) {
    console.error("Could not load history", err);
  }
}

async function handleSend() {
  const text = textInput.value.trim();
  if (!text) return;

  sendBtn.disabled = true;
  textInput.value = "";
  addUserBubble(text);
  const loadingRow = addLoadingBubble();

  try {
    const sceneConfig = analyzeText(text);
    const blob = await recordAnimation(workCanvas, sceneConfig, 3000);
    const videoDataUrl = await blobToDataUrl(blob);

    const res = await fetch("/api/animations", {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        text,
        background: sceneConfig.background,
        action: sceneConfig.action,
        videoDataUrl
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to save animation (status ${res.status})`);
    }

    const saved = await res.json();
    loadingRow.remove();
    chatWrap.appendChild(renderBotBubble({
      id: saved.id,
      videoSrc: saved.videoDataUrl,
      background: saved.background,
      action: saved.action
    }));
    chatWrap.scrollTop = chatWrap.scrollHeight;
  } catch (err) {
    console.error(err);
    loadingRow.querySelector(".bubble").innerHTML = `Sorry, something went wrong: ${err.message}`;
    loadingRow.querySelector(".bubble").classList.remove("loading");
  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn.addEventListener("click", handleSend);
textInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

loadHistory();