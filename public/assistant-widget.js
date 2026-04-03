(function () {
  "use strict";

  // ── Config ────────────────────────────────────────────────────────────────
  var API_URL = "https://shiro-assistant.vercel.app/api/chat"; // update after deploy
  var BRAND_COLOR = "#5a6e3a";       // earthy green
  var BRAND_HOVER = "#4a5c30";
  var BUBBLE_SIZE = "56px";

  // ── State ─────────────────────────────────────────────────────────────────
  var messages = [];
  var isOpen = false;
  var isTyping = false;

  // ── Styles ────────────────────────────────────────────────────────────────
  var style = document.createElement("style");
  style.textContent = [
    "#shiro-bubble{position:fixed;bottom:24px;right:24px;width:" + BUBBLE_SIZE + ";height:" + BUBBLE_SIZE + ";border-radius:50%;background:" + BRAND_COLOR + ";color:#fff;border:none;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center;z-index:99999;transition:transform 0.2s,background 0.2s;font-size:24px;}",
    "#shiro-bubble:hover{background:" + BRAND_HOVER + ";transform:scale(1.08);}",
    "#shiro-window{position:fixed;bottom:92px;right:24px;width:340px;height:480px;background:#fff;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,0.18);display:none;flex-direction:column;z-index:99998;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;overflow:hidden;}",
    "#shiro-window.open{display:flex;}",
    "#shiro-header{background:" + BRAND_COLOR + ";color:#fff;padding:16px;display:flex;align-items:center;gap:10px;border-radius:16px 16px 0 0;}",
    "#shiro-header img{width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.4);}",
    "#shiro-header-text{flex:1;}",
    "#shiro-header-name{font-weight:700;font-size:15px;line-height:1;}",
    "#shiro-header-sub{font-size:12px;opacity:0.85;margin-top:3px;}",
    "#shiro-close{background:none;border:none;color:#fff;cursor:pointer;font-size:20px;padding:4px;line-height:1;opacity:0.8;}",
    "#shiro-close:hover{opacity:1;}",
    "#shiro-messages{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#f8f6f2;}",
    ".shiro-msg{max-width:80%;padding:10px 14px;border-radius:16px;font-size:14px;line-height:1.5;word-break:break-word;}",
    ".shiro-msg.bot{background:#fff;color:#333;border-bottom-left-radius:4px;box-shadow:0 1px 4px rgba(0,0,0,0.08);align-self:flex-start;}",
    ".shiro-msg.user{background:" + BRAND_COLOR + ";color:#fff;border-bottom-right-radius:4px;align-self:flex-end;}",
    ".shiro-typing{display:flex;gap:5px;align-items:center;padding:10px 14px;}",
    ".shiro-dot{width:7px;height:7px;background:#aaa;border-radius:50%;animation:shiro-bounce 1.2s infinite;}",
    ".shiro-dot:nth-child(2){animation-delay:0.2s;}",
    ".shiro-dot:nth-child(3){animation-delay:0.4s;}",
    "@keyframes shiro-bounce{0%,80%,100%{transform:translateY(0);}40%{transform:translateY(-6px);}}",
    "#shiro-footer{padding:10px 12px;border-top:1px solid #eee;background:#fff;display:flex;gap:8px;align-items:center;}",
    "#shiro-input{flex:1;border:1.5px solid #ddd;border-radius:20px;padding:9px 14px;font-size:14px;outline:none;resize:none;height:38px;line-height:1.4;font-family:inherit;}",
    "#shiro-input:focus{border-color:" + BRAND_COLOR + ";}",
    "#shiro-send{background:" + BRAND_COLOR + ";color:#fff;border:none;border-radius:50%;width:36px;height:36px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:background 0.2s;}",
    "#shiro-send:hover{background:" + BRAND_HOVER + ";}",
    "#shiro-send svg{pointer-events:none;}",
    "@media(max-width:400px){#shiro-window{width:calc(100vw - 24px);right:12px;bottom:80px;}#shiro-bubble{right:16px;bottom:16px;}}"
  ].join("");
  document.head.appendChild(style);

  // ── HTML ──────────────────────────────────────────────────────────────────
  var bubble = document.createElement("button");
  bubble.id = "shiro-bubble";
  bubble.title = "Chat with Shiro";
  bubble.innerHTML = "&#128150;"; // 💚

  var win = document.createElement("div");
  win.id = "shiro-window";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Shiro Assistant");
  win.innerHTML = [
    '<div id="shiro-header">',
      '<div id="shiro-header-text">',
        '<div id="shiro-header-name">Shiro 🌿</div>',
        '<div id="shiro-header-sub">The Shiro Club • Here to help</div>',
      '</div>',
      '<button id="shiro-close" aria-label="Close chat">&times;</button>',
    '</div>',
    '<div id="shiro-messages" role="log" aria-live="polite"></div>',
    '<div id="shiro-footer">',
      '<input id="shiro-input" type="text" placeholder="Ask me anything..." autocomplete="off" aria-label="Message Shiro" />',
      '<button id="shiro-send" aria-label="Send">',
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">',
          '<line x1="22" y1="2" x2="11" y2="13"></line>',
          '<polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>',
        '</svg>',
      '</button>',
    '</div>'
  ].join("");

  document.body.appendChild(bubble);
  document.body.appendChild(win);

  // ── DOM refs ──────────────────────────────────────────────────────────────
  var msgContainer = document.getElementById("shiro-messages");
  var input = document.getElementById("shiro-input");
  var sendBtn = document.getElementById("shiro-send");
  var closeBtn = document.getElementById("shiro-close");

  // ── Helpers ───────────────────────────────────────────────────────────────
  function appendMessage(role, text) {
    var msg = document.createElement("div");
    msg.className = "shiro-msg " + (role === "user" ? "user" : "bot");
    msg.textContent = text;
    msgContainer.appendChild(msg);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  function showTyping() {
    var el = document.createElement("div");
    el.className = "shiro-msg bot shiro-typing";
    el.id = "shiro-typing-indicator";
    el.innerHTML = '<span class="shiro-dot"></span><span class="shiro-dot"></span><span class="shiro-dot"></span>';
    msgContainer.appendChild(el);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  function hideTyping() {
    var el = document.getElementById("shiro-typing-indicator");
    if (el) el.remove();
  }

  function greet() {
    if (messages.length === 0) {
      var greeting = "Hi! I'm Shiro 🌿 Your guide to sustainable, organic clothing from The Shiro Club. How can I help you today?";
      appendMessage("bot", greeting);
    }
  }

  async function sendMessage() {
    var text = input.value.trim();
    if (!text || isTyping) return;

    input.value = "";
    input.style.height = "38px";
    appendMessage("user", text);
    messages.push({ role: "user", content: text });

    isTyping = true;
    sendBtn.disabled = true;
    showTyping();

    try {
      var response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messages })
      });

      var data = await response.json();
      hideTyping();

      var reply = data.reply || "Sorry, I couldn't connect right now. Please try again!";
      appendMessage("bot", reply);
      messages.push({ role: "assistant", content: reply });
    } catch (err) {
      hideTyping();
      appendMessage("bot", "I'm having trouble connecting. Please check your internet or try again shortly.");
      console.error("[ShiroWidget]", err);
    } finally {
      isTyping = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  // ── Events ────────────────────────────────────────────────────────────────
  bubble.addEventListener("click", function () {
    isOpen = !isOpen;
    win.classList.toggle("open", isOpen);
    bubble.innerHTML = isOpen ? "&#10005;" : "&#128150;";
    if (isOpen) {
      greet();
      input.focus();
    }
  });

  closeBtn.addEventListener("click", function () {
    isOpen = false;
    win.classList.remove("open");
    bubble.innerHTML = "&#128150;";
  });

  sendBtn.addEventListener("click", sendMessage);

  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
})();
