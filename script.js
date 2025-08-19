// ---- BASIC STATE
const API_URL = "/.netlify/functions/chat";
const EMAIL_KEY = "valoran_email";
const messages = [];

// ---- DOM HELPERS
const chatEl = document.getElementById("chat");
const inputEl = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const typingEl = document.getElementById("typing-indicator");
const startBtn = document.getElementById("start-btn");
const emailInput = document.getElementById("email-start");

// ---- RENDER
function addBubble(role, text) {
  const b = document.createElement("div");
  b.className = "bubble " + role;
  chatEl.appendChild(b);
  if (role === "assistant") {
    typeOut(b, text);
  } else {
    b.textContent = text;
  }
  chatEl.scrollTop = chatEl.scrollHeight;
}

async function typeOut(el, text, delay=14) {
  el.textContent = "";
  for (let i = 0; i < text.length; i++) {
    el.textContent += text[i];
    await new Promise(r => setTimeout(r, delay));
  }
}

function setTyping(on) {
  typingEl.style.display = on ? "block" : "none";
}

// ---- INTRO
window.addEventListener("DOMContentLoaded", () => {
  addBubble("assistant", "I’m Valoran. Stop lying to yourself. What’s the real problem holding you back?");
  inputEl?.focus();
});

// ---- EMAIL CAPTURE (optional, does not block sending here)
startBtn?.addEventListener("click", () => {
  const v = (emailInput?.value || "").trim();
  if (!/\S+@\S+\.\S+/.test(v)) {
    alert("Enter a valid email.");
    return;
  }
  localStorage.setItem(EMAIL_KEY, v);
  startBtn.textContent = "Saved";
  startBtn.disabled = true;
});

// ---- SEND
sendBtn.addEventListener("click", sendMessage);
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

async function sendMessage() {
  const text = (inputEl.value || "").trim();
  if (!text) return;
  addBubble("user", text);
  inputEl.value = "";

  messages.push({ role: "user", content: text });

  setTyping(true);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages })
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const reply = data?.reply || "I’m here. Say that again in one clear sentence.";
    messages.push({ role: "assistant", content: reply });
    setTyping(false);
    addBubble("assistant", reply);
  } catch (err) {
    console.error(err);
    setTyping(false);
    addBubble("assistant", "Backend not available right now. UI is fine. Check /.netlify/functions/chat and your OPENAI_API_KEY.");
  }
}