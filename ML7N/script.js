// ML7N SYSTEM — interactive modules
const $ = (s) => document.querySelector(s);

// Boot screen: deterministic progress, no fake random system checks.
const loader = $("#loader");
const progress = $("#loader-progress");
const percent = $("#loader-percent");
const loaderText = $("#loader-text");
const loaderLog = $("#loader-log");
const bootSteps = [
  [15, "BOOT SEQUENCE STARTED"],
  [35, "LOADING CORE MODULES..."],
  [55, "INITIALIZING INTERFACE..."],
  [75, "PREPARING SOCIAL MODULE..."],
  [90, "PREPARING AUDIO MODULE..."],
  [100, "ALL SYSTEMS READY."]
];
let bootIndex = 0;
const bootTimer = setInterval(() => {
  const [value, message] = bootSteps[bootIndex++];
  progress.style.width = value + "%";
  percent.textContent = value + "%";
  loaderLog.textContent = message;
  if (value === 100) {
    clearInterval(bootTimer);
    loaderText.textContent = "SYSTEM READY";
    setTimeout(() => loader.classList.add("hidden"), 450);
  }
}, 170);

// Saudi Arabia clock and page-session uptime.
const sessionStart = Date.now();
function updateClock() {
  const now = new Date();
  $("#clock").textContent = now.toLocaleTimeString("en-GB", {
    timeZone: "Asia/Riyadh", hour12: false
  });
  $("#date").textContent = now.toLocaleDateString("en-GB", {
    timeZone: "Asia/Riyadh", day: "2-digit", month: "short", year: "numeric"
  });
}
function updateUptime() {
  const seconds = Math.floor((Date.now() - sessionStart) / 1000);
  const h = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  $("#uptime").textContent = `${h}:${m}:${s}`;
}
updateClock(); updateUptime();
setInterval(updateClock, 1000);
setInterval(updateUptime, 1000);

// Theme preference.
$("#theme-btn").addEventListener("click", () => {
  document.body.classList.toggle("light");
  localStorage.setItem("ml7n-theme",
    document.body.classList.contains("light") ? "light" : "dark");
});
if (localStorage.getItem("ml7n-theme") === "light") {
  document.body.classList.add("light");
}

// Terminal.
const terminalForm = $("#terminal-form");
const terminalInput = $("#terminal-input");
const terminalOutput = $("#terminal-output");
const audio = $("#audio");
let commandHistory = [];
let historyIndex = 0;

function printLine(text, className = "") {
  const line = document.createElement("div");
  line.className = "output-line " + className;
  line.textContent = text;
  terminalOutput.appendChild(line);
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
}
function clearTerminal() { terminalOutput.innerHTML = ""; }

const commands = {
  help() {
    [
      "AVAILABLE COMMANDS:",
      "help       - Show available commands",
      "about      - About ML7N",
      "socials    - Open social links",
      "status     - Show interface status",
      "music      - Open audio player",
      "play       - Play the selected track",
      "pause      - Pause the selected track",
      "time       - Saudi Arabia local time",
      "clear      - Clear terminal",
      "home       - Return to homepage",
      "whoami     - Current visitor",
      "banner     - Display ML7N banner"
    ].forEach((line, i) => printLine(line, i === 0 ? "system-message" : ""));
  },
  about() {
    ["IDENTITY INFORMATION", "Username: ML7N",
     "Type: Digital Identity", "System: Personal Portfolio",
     "Status: Website interface operational"].forEach((x, i) =>
      printLine(x, i === 0 ? "system-message" : ""));
  },
  socials() {
    printLine("Opening social connections...", "system-message");
    $("#socials").scrollIntoView({behavior: "smooth"});
  },
  status() {
    printLine("SYSTEM INFORMATION", "system-message");
    printLine("Website interface: Operational");
    printLine("Session: Active");
    printLine("Audio: " + (audio.paused ? "Paused" : "Playing"));
    printLine("Theme: " + (document.body.classList.contains("light") ? "Light" : "Dark"));
  },
  music() {
    $("#music").scrollIntoView({behavior: "smooth"});
    printLine("Audio player ready. Use play or pause.");
  },
  play() {
    audio.play().then(() => printLine("Playback started.", "system-message"))
      .catch(() => printLine("Could not play audio. Check the audio file.", "muted"));
  },
  pause() { audio.pause(); printLine("Playback paused.", "system-message"); },
  time() {
    printLine("Saudi Arabia: " + new Date().toLocaleTimeString("en-GB", {
      timeZone: "Asia/Riyadh"
    }), "system-message");
  },
  clear: clearTerminal,
  home() {
    window.scrollTo({top: 0, behavior: "smooth"});
    printLine("Returned to homepage.", "system-message");
  },
  whoami() {
    printLine("visitor@ml7n", "system-message");
    printLine("You are visiting the ML7N digital system.");
  },
  banner() {
    ["███╗   ███╗██╗     ███████╗███╗   ██╗",
     "████╗ ████║██║     ╚══███╔╝████╗  ██║",
     "██╔████╔██║██║       ███╔╝ ██╔██╗ ██║",
     "██║╚██╔╝██║██║      ███╔╝  ██║╚██╗██║",
     "██║ ╚═╝ ██║███████╗███████╗██║ ╚████║",
     "ML7N SYSTEM"].forEach(x => printLine(x));
  }
};
terminalForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = terminalInput.value.trim().toLowerCase();
  if (!input) return;
  printLine("visitor@ml7n:~$ " + input, "output-command");
  commandHistory.push(input);
  historyIndex = commandHistory.length;
  if (commands[input]) commands[input]();
  else printLine("Command not found: " + input + ". Type 'help'.", "muted");
  terminalInput.value = "";
});
terminalInput.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    event.preventDefault();
    if (historyIndex > 0) terminalInput.value = commandHistory[--historyIndex];
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    if (historyIndex < commandHistory.length - 1) {
      terminalInput.value = commandHistory[++historyIndex];
    } else {
      historyIndex = commandHistory.length;
      terminalInput.value = "";
    }
  }
});

// Audio player. M4A is served as audio/mp4; playback depends on browser codec support.
const playButton = $("#play-btn");
const muteButton = $("#mute-btn");
const volumeSlider = $("#volume");
const musicProgress = $("#music-progress");
const currentTimeLabel = $("#current-time");
const durationLabel = $("#duration");
const musicCard = document.querySelector(".music-card");
const audioStatus = $("#audio-status");

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "00:00";
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0");
}
playButton.addEventListener("click", async () => {
  if (audio.paused) {
    try { await audio.play(); }
    catch {
      audioStatus.textContent = "CHECK AUDIO";
      printLine("Audio could not start. Check assets/stay.m4a and browser support.", "muted");
    }
  } else audio.pause();
});
audio.addEventListener("play", () => {
  playButton.textContent = "Ⅱ";
  playButton.setAttribute("aria-label", "Pause audio");
  musicCard.classList.add("playing");
  audioStatus.textContent = "PLAYING";
});
audio.addEventListener("pause", () => {
  playButton.textContent = "▶";
  playButton.setAttribute("aria-label", "Play audio");
  musicCard.classList.remove("playing");
  audioStatus.textContent = "PAUSED";
});
audio.addEventListener("error", () => { audioStatus.textContent = "AUDIO ERROR"; });
audio.addEventListener("loadedmetadata", () => {
  durationLabel.textContent = formatTime(audio.duration);
});
audio.addEventListener("timeupdate", () => {
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
  musicProgress.value = (audio.currentTime / audio.duration) * 100;
  currentTimeLabel.textContent = formatTime(audio.currentTime);
});
musicProgress.addEventListener("input", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = Number(musicProgress.value) / 100 * audio.duration;
  }
});
volumeSlider.addEventListener("input", () => {
  audio.volume = Number(volumeSlider.value);
  audio.muted = false;
  muteButton.textContent = "◖";
});
audio.volume = 0.5;
muteButton.addEventListener("click", () => {
  audio.muted = !audio.muted;
  muteButton.textContent = audio.muted ? "×" : "◖";
});

// Animated background.
const canvas = $("#background");
const ctx = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pointer = {x: -1000, y: -1000};
let particles = [];
let frame = null;

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(65, Math.floor(innerWidth / 16));
  particles = Array.from({length: count}, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    size: Math.random() * 1.8 + 0.5,
    speed: Math.random() * 0.35 + 0.1
  }));
}
function drawBackground() {
  const width = innerWidth, height = innerHeight;
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(45,115,195,.055)";
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 55) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = 0; y < height; y += 55) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
  particles.forEach(p => {
    if (!reduceMotion) p.y -= p.speed;
    if (p.y < -5) { p.y = height + 5; p.x = Math.random() * width; }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(75,155,255,.55)"; ctx.fill();
  });
  if (pointer.x > 0 && pointer.y > 0) {
    const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 180);
    glow.addColorStop(0, "rgba(40,125,255,.10)");
    glow.addColorStop(1, "rgba(40,125,255,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
  }
  if (!reduceMotion) frame = requestAnimationFrame(drawBackground);
}
window.addEventListener("resize", resizeCanvas);
window.addEventListener("pointermove", event => {
  if (event.pointerType === "mouse") { pointer.x = event.clientX; pointer.y = event.clientY; }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && frame) cancelAnimationFrame(frame);
  else if (!document.hidden && !reduceMotion) drawBackground();
});
resizeCanvas();
drawBackground();

console.log("%c ML7N SYSTEM ONLINE ", "background:#1767ca;color:white;padding:8px;font-weight:bold");
