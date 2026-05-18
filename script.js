const timeEl = document.getElementById("time");
const statusEl = document.getElementById("status");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");
const soundBtn = document.getElementById("soundBtn");
const modeBtns = document.querySelectorAll(".mode-btn");
const progressRing = document.getElementById("progressRing");

const sessionCountEl = document.getElementById("sessionCount");
const focusCountEl = document.getElementById("focusCount");

const workInput = document.getElementById("workInput");
const shortInput = document.getElementById("shortInput");
const longInput = document.getElementById("longInput");
const saveSettingsBtn = document.getElementById("saveSettings");

const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTask");
const taskList = document.getElementById("taskList");
const taskCount = document.getElementById("taskCount");

const notes = document.getElementById("notes");

let settings = {
  work: 25,
  short: 5,
  long: 15
};

let currentMode = "work";
let timeLeft = settings.work * 60;
let totalTime = timeLeft;
let timer = null;
let running = false;
let sessions = 0;
let focusMinutes = 0;
let soundEnabled = true;
let tasks = JSON.parse(localStorage.getItem("focusforge_tasks") || "[]");

function saveState() {
  localStorage.setItem("focusforge_tasks", JSON.stringify(tasks));
  localStorage.setItem("focusforge_notes", notes.value);
  localStorage.setItem("focusforge_settings", JSON.stringify(settings));
  localStorage.setItem("focusforge_stats", JSON.stringify({ sessions, focusMinutes }));
}

function loadState() {
  const savedSettings = JSON.parse(localStorage.getItem("focusforge_settings") || "null");
  const savedStats = JSON.parse(localStorage.getItem("focusforge_stats") || "null");
  const savedNotes = localStorage.getItem("focusforge_notes");

  if (savedSettings) settings = savedSettings;
  if (savedStats) {
    sessions = savedStats.sessions || 0;
    focusMinutes = savedStats.focusMinutes || 0;
  }
  if (savedNotes !== null) notes.value = savedNotes;

  workInput.value = settings.work;
  shortInput.value = settings.short;
  longInput.value = settings.long;
  sessionCountEl.textContent = sessions;
  focusCountEl.textContent = `${focusMinutes} мин`;
}

function formatTime(seconds) {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function modeTitle(mode) {
  if (mode === "work") return "Режим работы";
  if (mode === "short") return "Короткий перерыв";
  return "Длинный перерыв";
}

function getModeMinutes(mode) {
  return settings[mode];
}

function updateUI() {
  timeEl.textContent = formatTime(timeLeft);
  statusEl.textContent = modeTitle(currentMode);

  const progress = totalTime === 0 ? 0 : ((totalTime - timeLeft) / totalTime) * 360;
  progressRing.style.background = `conic-gradient(#7c5cff ${progress}deg, rgba(255,255,255,0.08) ${progress}deg)`;

  sessionCountEl.textContent = sessions;
  focusCountEl.textContent = `${focusMinutes} мин`;
  taskCount.textContent = `${tasks.length} ${tasks.length === 1 ? "задача" : "задач"}`;

  renderTasks();
  saveState();
}

function applyMode(mode) {
  currentMode = mode;
  totalTime = getModeMinutes(mode) * 60;
  timeLeft = totalTime;
  modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  updateUI();
}

function tick() {
  if (timeLeft > 0) {
    timeLeft--;
    updateUI();
    return;
  }

  pauseTimer();
  if (soundEnabled) beep();

  if (currentMode === "work") {
    sessions++;
    focusMinutes += settings.work;
    updateUI();
    applyMode("short");
  } else if (currentMode === "short") {
    applyMode("work");
  } else {
    applyMode("work");
  }
}

function startTimer() {
  if (running) return;
  running = true;
  timer = setInterval(tick, 1000);
}

function pauseTimer() {
  clearInterval(timer);
  running = false;
}

function resetTimer() {
  pauseTimer();
  totalTime = getModeMinutes(currentMode) * 60;
  timeLeft = totalTime;
  updateUI();
}

function beep() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = 880;
  gain.gain.value = 0.04;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  setTimeout(() => {
    osc.stop();
    ctx.close();
  }, 180);
}

function renderTasks() {
  taskList.innerHTML = "";
  tasks.forEach((task, index) => {
    const li = document.createElement("li");
    li.className = task.done ? "done" : "";
    li.innerHTML = `
      <span>${task.text}</span>
      <div class="task-actions">
        <button class="toggle">${task.done ? "↺" : "✓"}</button>
        <button class="delete">✕</button>
      </div>
    `;

    li.querySelector(".toggle").onclick = () => {
      tasks[index].done = !tasks[index].done;
      updateUI();
    };

    li.querySelector(".delete").onclick = () => {
      tasks.splice(index, 1);
      updateUI();
    };

    taskList.appendChild(li);
  });
}

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;
  tasks.unshift({ text, done: false });
  taskInput.value = "";
  updateUI();
}

saveSettingsBtn.addEventListener("click", () => {
  settings.work = Math.max(1, Number(workInput.value) || 25);
  settings.short = Math.max(1, Number(shortInput.value) || 5);
  settings.long = Math.max(1, Number(longInput.value) || 15);
  applyMode(currentMode);
});

startBtn.addEventListener("click", startTimer);
pauseBtn.addEventListener("click", pauseTimer);
resetBtn.addEventListener("click", resetTimer);

soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = `Звук: ${soundEnabled ? "вкл" : "выкл"}`;
});

modeBtns.forEach((btn) => {
  btn.addEventListener("click", () => applyMode(btn.dataset.mode));
});

addTaskBtn.addEventListener("click", addTask);
taskInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addTask();
});

notes.addEventListener("input", saveState);

loadState();
tasks = JSON.parse(localStorage.getItem("focusforge_tasks") || "[]");
applyMode(currentMode);
renderTasks();
soundBtn.textContent = `Звук: ${soundEnabled ? "вкл" : "выкл"}`;