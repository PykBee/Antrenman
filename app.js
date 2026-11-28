(function () {
  "use strict";

  const STORAGE_KEY = "antrenman_takip_v1";
  const PROGRAM_VERSION = 2;

  const DEFAULT_SETTINGS = {
    restSeconds: 90,
    soundEnabled: true,
    vibrationEnabled: true
  };

  function createDefaultProgram() {
    return [
      {
        id: "pazartesi",
        name: "Pazartesi",
        shortName: "Pzt",
        focus: "Göğüs + Biceps + Yan Omuz",
        isOff: false,
        exercises: [
          { id: "pzt-1", name: "Chest Press", target: "3x8" },
          { id: "pzt-2", name: "İnc. Bench Press", target: "3x8" },
          { id: "pzt-3", name: "Chest Fly", target: "3x10" },
          { id: "pzt-4", name: "Biceps Curl", target: "3x10" },
          { id: "pzt-5", name: "Hammer Curl", target: "3x10" },
          { id: "pzt-6", name: "Lateral Raise", target: "3x12-15" }
        ]
      },
      {
        id: "sali",
        name: "Salı",
        shortName: "Sal",
        focus: "Sırt (Makine Odaklı) + Triceps",
        isOff: false,
        exercises: [
          { id: "sal-1", name: "Lat Pulldown", target: "3x8" },
          { id: "sal-2", name: "Chest-Supported Row", target: "3x8" },
          { id: "sal-3", name: "Seated Row", target: "3x8" },
          { id: "sal-4", name: "Triceps Overhead", target: "3x10" },
          { id: "sal-5", name: "Triceps Pushdown", target: "3x10" }
        ]
      },
      {
        id: "carsamba",
        name: "Çarşamba",
        shortName: "Çar",
        focus: "Bacak + Karın",
        isOff: false,
        exercises: [
          { id: "car-1", name: "Squat", target: "4x8" },
          { id: "car-2", name: "Leg Extension", target: "3x12" },
          { id: "car-3", name: "Leg Curl", target: "3x12" },
          { id: "car-4", name: "Calf Raise", target: "3x15" },
          { id: "car-5", name: "Karın Hareketleri", target: "3x15" }
        ]
      },
      {
        id: "persembe",
        name: "Perşembe",
        shortName: "Per",
        focus: "OFF DAY — Dinlenme",
        isOff: true,
        exercises: []
      },
      {
        id: "cuma",
        name: "Cuma",
        shortName: "Cum",
        focus: "Göğüs + Omuz + Triceps",
        isOff: false,
        exercises: [
          { id: "cum-1", name: "Chest Press", target: "3x8" },
          { id: "cum-2", name: "İnc. Bench Press", target: "3x8" },
          { id: "cum-3", name: "Overhead Press", target: "3x8" },
          { id: "cum-4", name: "Lateral Raise", target: "4x12-15" },
          { id: "cum-5", name: "Triceps Pushdown", target: "3x10" }
        ]
      },
      {
        id: "cumartesi",
        name: "Cumartesi",
        shortName: "Cmt",
        focus: "Sırt (Serbest Ağırlık) + Arka Omuz + Biceps",
        isOff: false,
        exercises: [
          { id: "cmt-1", name: "Barfiks", target: "3x8-10" },
          { id: "cmt-2", name: "Barbell Row", target: "3x8" },
          { id: "cmt-3", name: "Seated Row", target: "3x8" },
          { id: "cmt-4", name: "Facepull", target: "3x12-15" },
          { id: "cmt-5", name: "Hammer Curl", target: "3x10" }
        ]
      },
      {
        id: "pazar",
        name: "Pazar",
        shortName: "Paz",
        focus: "OFF DAY — Dinlenme",
        isOff: true,
        exercises: []
      }
    ];
  }

  /* ---------- Yardımcı Fonksiyonlar ---------- */
  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatDateTR(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function normalizeExerciseKey(name) {
    return String(name || "")
      .trim()
      .toLocaleLowerCase("tr-TR")
      .replace(/\s+/g, " ");
  }

  function parseTargetSets(targetStr) {
    const match = String(targetStr || "").match(/^(\d+)\s*[x×]/i);
    return match ? Number(match[1]) : 3;
  }

  function getTodayDayId() {
    const dayMap = [
      "pazar",
      "pazartesi",
      "sali",
      "carsamba",
      "persembe",
      "cuma",
      "cumartesi"
    ];
    return dayMap[new Date().getDay()] || "pazartesi";
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  /* ---------- Depolama (localStorage) ---------- */
  const LEGACY_LOG_KEY_MAP = {
    "chestpress": "chest press",
    "inc. benchpress": "inc. bench press",
    "seatet row": "seated row",
    "triceps overhad": "triceps overhead",
    "overhadpress": "overhead press",
    "+(karın hareketleri)": "karın hareketleri"
  };

  function migrateLogsKeys(logs) {
    const nextLogs = { ...logs };
    Object.keys(LEGACY_LOG_KEY_MAP).forEach((oldKey) => {
      const newKey = LEGACY_LOG_KEY_MAP[oldKey];
      if (Array.isArray(nextLogs[oldKey]) && nextLogs[oldKey].length > 0) {
        const merged = Array.isArray(nextLogs[newKey]) ? [...nextLogs[newKey], ...nextLogs[oldKey]] : [...nextLogs[oldKey]];
        nextLogs[newKey] = merged;
        delete nextLogs[oldKey];
      }
    });
    return nextLogs;
  }

  const Storage = {
    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return this.createInitialState();
        }
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.program)) {
          return this.createInitialState();
        }

        const needsProgramUpgrade = !parsed.programVersion || parsed.programVersion < PROGRAM_VERSION;
        const logs = parsed.logs && typeof parsed.logs === "object"
          ? (needsProgramUpgrade ? migrateLogsKeys(parsed.logs) : parsed.logs)
          : {};

        const loaded = {
          programVersion: PROGRAM_VERSION,
          program: needsProgramUpgrade ? createDefaultProgram() : parsed.program,
          logs,
          bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : [],
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) }
        };

        if (needsProgramUpgrade) {
          this.save(loaded);
        }
        return loaded;
      } catch (err) {
        console.error("Veri okunamadı:", err);
        return this.createInitialState();
      }
    },

    createInitialState() {
      const initial = {
        programVersion: PROGRAM_VERSION,
        program: createDefaultProgram(),
        logs: {},
        bodyWeights: [],
        settings: { ...DEFAULT_SETTINGS }
      };
      this.save(initial);
      return initial;
    },

    save(data) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (err) {
        console.error("Veri kaydedilemedi:", err);
      }
    }
  };

  /* ---------- Ses ve Titreşim ---------- */
  const AudioHaptics = {
    ctx: null,

    unlock() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    },

    tap(settings) {
      if (settings && settings.vibrationEnabled && typeof navigator.vibrate === "function") {
        navigator.vibrate(10);
      }
    },

    notify(settings) {
      if (settings.vibrationEnabled && typeof navigator.vibrate === "function") {
        navigator.vibrate([200, 100, 200, 100, 250]);
      }
      if (settings.soundEnabled) {
        this.playBeep();
      }
    },

    playBeep() {
      try {
        this.unlock();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const notes = [880, 1046.5, 1318.5];
        notes.forEach((freq, idx) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.16);
          gain.gain.setValueAtTime(0.001, now + idx * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.16 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.14);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + idx * 0.16);
          osc.stop(now + idx * 0.16 + 0.15);
        });
      } catch (err) {
        console.warn("Ses çalınamadı:", err);
      }
    }
  };

  /* ---------- Dinlenme Sayacı ---------- */
  const Timer = {
    totalSeconds: 90,
    remainingSeconds: 90,
    running: false,
    finished: false,
    endTimeMs: null,
    intervalId: null,
    onUpdate: null,
    onFinish: null,

    init(defaultSeconds, onUpdate, onFinish) {
      this.totalSeconds = defaultSeconds;
      this.remainingSeconds = defaultSeconds;
      this.onUpdate = onUpdate;
      this.onFinish = onFinish;
      this.emit();
    },

    start(seconds) {
      if (typeof seconds === "number") {
        this.totalSeconds = Math.max(15, seconds);
        this.remainingSeconds = this.totalSeconds;
      } else if (this.remainingSeconds <= 0) {
        this.remainingSeconds = this.totalSeconds;
      }
      this.finished = false;
      this.running = true;
      this.endTimeMs = Date.now() + this.remainingSeconds * 1000;
      this.startInterval();
      this.emit();
    },

    pause() {
      if (!this.running) return;
      this.syncRemaining();
      this.running = false;
      this.endTimeMs = null;
      this.clearInterval();
      this.emit();
    },

    toggle() {
      if (this.running) {
        this.pause();
      } else {
        this.start();
      }
    },

    reset(defaultSeconds) {
      this.clearInterval();
      this.running = false;
      this.finished = false;
      this.endTimeMs = null;
      if (typeof defaultSeconds === "number") {
        this.totalSeconds = defaultSeconds;
      }
      this.remainingSeconds = this.totalSeconds;
      this.emit();
    },

    adjust(delta) {
      if (this.running) {
        this.syncRemaining();
        this.remainingSeconds = Math.max(0, this.remainingSeconds + delta);
        if (this.remainingSeconds > this.totalSeconds) {
          this.totalSeconds = this.remainingSeconds;
        }
        if (this.remainingSeconds === 0) {
          this.complete();
          return;
        }
        this.endTimeMs = Date.now() + this.remainingSeconds * 1000;
      } else {
        this.finished = false;
        this.remainingSeconds = Math.max(5, this.remainingSeconds + delta);
        if (this.remainingSeconds > this.totalSeconds) {
          this.totalSeconds = this.remainingSeconds;
        }
      }
      this.emit();
    },

    syncRemaining() {
      if (!this.endTimeMs) return;
      const diff = Math.ceil((this.endTimeMs - Date.now()) / 1000);
      this.remainingSeconds = Math.max(0, diff);
    },

    startInterval() {
      this.clearInterval();
      this.intervalId = setInterval(() => {
        this.syncRemaining();
        if (this.remainingSeconds <= 0) {
          this.complete();
        } else {
          this.emit();
        }
      }, 250);
    },

    clearInterval() {
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    },

    complete() {
      this.clearInterval();
      this.running = false;
      this.finished = true;
      this.remainingSeconds = 0;
      this.endTimeMs = null;
      this.emit();
      if (this.onFinish) {
        this.onFinish();
      }
    },

    emit() {
      if (this.onUpdate) {
        this.onUpdate({
          totalSeconds: this.totalSeconds,
          remainingSeconds: this.remainingSeconds,
          running: this.running,
          finished: this.finished
        });
      }
    }
  };

  /* ---------- Uygulama Durumu & İş Mantığı ---------- */
  const state = {
    data: Storage.load(),
    appMode: "workout",
    selectedDayId: getTodayDayId(),
    activeExerciseId: null,
    selectedRir: "2",
    chartMetric: "1rm",
    toastTimer: null
  };

  function calcEpley1RM(weight, reps) {
    if (!weight || weight <= 0) return 0;
    if (!reps || reps <= 1) return weight;
    return Math.round(weight * (1 + reps / 30) * 10) / 10;
  }

  function formatShortDateTR(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
  }

  function getExerciseProgressSeries(exerciseName) {
    const logs = getExerciseLogs(exerciseName);
    if (logs.length === 0) return { points: [], allTimeMaxWeight: 0, allTimeMax1RM: 0 };

    const byDate = new Map();
    let allTimeMaxWeight = 0;
    let allTimeMax1RM = 0;

    logs.forEach((entry) => {
      const w = Number(entry.weight) || 0;
      const r = Number(entry.reps) || 0;
      const est1RM = calcEpley1RM(w, r);
      if (w > allTimeMaxWeight) allTimeMaxWeight = w;
      if (est1RM > allTimeMax1RM) allTimeMax1RM = est1RM;

      const prev = byDate.get(entry.date);
      if (!prev) {
        byDate.set(entry.date, { date: entry.date, maxWeight: w, max1RM: est1RM });
      } else {
        prev.maxWeight = Math.max(prev.maxWeight, w);
        prev.max1RM = Math.max(prev.max1RM, est1RM);
      }
    });

    const points = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    return { points, allTimeMaxWeight, allTimeMax1RM };
  }

  function getSelectedDay() {
    return (
      state.data.program.find((d) => d.id === state.selectedDayId) ||
      state.data.program[0]
    );
  }

  function getActiveExercise() {
    const day = getSelectedDay();
    if (!day || !state.activeExerciseId) return null;
    return day.exercises.find((ex) => ex.id === state.activeExerciseId) || null;
  }

  function getExerciseLogs(exerciseName) {
    const key = normalizeExerciseKey(exerciseName);
    return Array.isArray(state.data.logs[key]) ? state.data.logs[key] : [];
  }

  function getTodaySets(exerciseName) {
    const today = getTodayISO();
    return getExerciseLogs(exerciseName).filter((entry) => entry.date === today);
  }

  function getPreviousSession(exerciseName) {
    const today = getTodayISO();
    const pastLogs = getExerciseLogs(exerciseName).filter((entry) => entry.date < today);
    if (pastLogs.length === 0) return null;

    // En son yapılan geçmiş antrenman tarihini bul
    let latestDate = pastLogs[0].date;
    for (const entry of pastLogs) {
      if (entry.date > latestDate) {
        latestDate = entry.date;
      }
    }

    const sets = pastLogs.filter((entry) => entry.date === latestDate);
    return { date: latestDate, sets };
  }

  /* ---------- Double Progression Kuralları ---------- */
  function getProgressionRule(exerciseName) {
    const key = normalizeExerciseKey(exerciseName);

    // Kategori A (6-8 Tekrar, Barfiks 6-10)
    if (key === "squat") {
      return { category: "A", startReps: 6, ceilingReps: 8, increment: 5 };
    }
    if (key === "barfiks") {
      return { category: "A", startReps: 6, ceilingReps: 10, increment: 2.5 };
    }
    const catA = [
      "chest press",
      "inc. bench press",
      "barbell row",
      "lat pulldown",
      "seated row",
      "overhead press",
      "chest-supported row"
    ];
    if (catA.includes(key)) {
      return { category: "A", startReps: 6, ceilingReps: 8, increment: 2.5 };
    }

    // Kategori B (8-12 Tekrar)
    const catB = [
      "chest fly",
      "biceps curl",
      "hammer curl",
      "triceps overhead",
      "triceps pushdown"
    ];
    if (catB.includes(key)) {
      return { category: "B", startReps: 8, ceilingReps: 12, increment: 1.25 };
    }

    // Kategori C (12-15 Tekrar)
    const catCLight = ["lateral raise", "facepull", "karın hareketleri"];
    if (catCLight.includes(key)) {
      return { category: "C", startReps: 12, ceilingReps: 15, increment: 1.25 };
    }
    const catCHeavy = ["leg extension", "leg curl", "calf raise"];
    if (catCHeavy.includes(key)) {
      return { category: "C", startReps: 12, ceilingReps: 15, increment: 2.5 };
    }

    return null;
  }

  function evaluateDoubleProgression(exercise) {
    if (!exercise) return null;
    const rule = getProgressionRule(exercise.name);
    if (!rule) return null;

    const prevSession = getPreviousSession(exercise.name);
    const targetSets = parseTargetSets(exercise.target);
    if (!prevSession || prevSession.sets.length < targetSets) {
      return null;
    }

    const relevantSets = prevSession.sets.slice(0, targetSets);
    const allHitCeiling = relevantSets.every((s) => Number(s.reps) >= rule.ceilingReps);
    if (!allHitCeiling) {
      return null;
    }

    const baseWeight = Math.min(...relevantSets.map((s) => Number(s.weight) || 0));
    const suggestedWeight = Math.round((baseWeight + rule.increment) * 100) / 100;

    return {
      increment: rule.increment,
      suggestedWeight,
      startReps: rule.startReps
    };
  }

  function getPrefillValues(exercise) {
    const exerciseName = typeof exercise === "string" ? exercise : exercise.name;
    const todaySets = getTodaySets(exerciseName);
    const prevSession = getPreviousSession(exerciseName);
    const progression = typeof exercise === "object" ? evaluateDoubleProgression(exercise) : null;

    // Bugün henüz set girilmemişse ve Double Progression tetiklendiyse yeni ağırlık + başlangıç tekrarı getir
    if (todaySets.length === 0 && progression) {
      const refRir = prevSession && prevSession.sets[0] ? String(prevSession.sets[0].rir) : "2";
      return {
        weight: progression.suggestedWeight,
        reps: progression.startReps,
        rir: refRir,
        sourceLabel: `Double Progression (+${progression.increment} kg) uygulandı`,
        progression
      };
    }

    // Bugün set girildiyse ve Double Progression aktifse bugünkü son setten devam et
    if (todaySets.length > 0) {
      const lastToday = todaySets[todaySets.length - 1];
      return {
        weight: lastToday.weight,
        reps: lastToday.reps,
        rir: String(lastToday.rir),
        sourceLabel: "Bugünkü son setten dolduruldu",
        progression
      };
    }

    // Önceki antrenmandaki aynı sıra numaralı seti veya son setini getir
    if (prevSession && prevSession.sets.length > 0) {
      const idx = Math.min(todaySets.length, prevSession.sets.length - 1);
      const refSet = prevSession.sets[idx];
      return {
        weight: refSet.weight,
        reps: refSet.reps,
        rir: String(refSet.rir),
        sourceLabel: `Önceki antrenmandan (${idx + 1}. set) dolduruldu`,
        progression: null
      };
    }

    return {
      weight: "",
      reps: "",
      rir: "2",
      sourceLabel: "İlk kayıt",
      progression: null
    };
  }

  /* ---------- DOM Elemanları ---------- */
  const el = {
    headerDate: document.getElementById("header-date"),
    tabModeWorkout: document.getElementById("tab-mode-workout"),
    tabModeWeight: document.getElementById("tab-mode-weight"),
    dayTabs: document.getElementById("day-tabs"),
    dayView: document.getElementById("day-view"),
    exerciseView: document.getElementById("exercise-view"),
    weightView: document.getElementById("weight-view"),
    dayNameLabel: document.getElementById("day-name-label"),
    dayFocusLabel: document.getElementById("day-focus-label"),
    exerciseList: document.getElementById("exercise-list"),
    btnAddExercise: document.getElementById("btn-add-exercise"),
    btnBackToDay: document.getElementById("btn-back-to-day"),
    backDayText: document.getElementById("back-day-text"),
    btnEditCurrentExercise: document.getElementById("btn-edit-current-exercise"),
    activeExerciseName: document.getElementById("active-exercise-name"),
    activeSetDots: document.getElementById("active-set-dots"),
    activeExerciseTarget: document.getElementById("active-exercise-target"),
    overloadDate: document.getElementById("overload-date"),
    overloadContent: document.getElementById("overload-content"),
    setForm: document.getElementById("set-form"),
    currentSetLabel: document.getElementById("current-set-label"),
    prefillHint: document.getElementById("prefill-hint"),
    inputWeight: document.getElementById("input-weight"),
    inputReps: document.getElementById("input-reps"),
    rirSelector: document.getElementById("rir-selector"),
    btnSaveSet: document.getElementById("btn-save-set"),
    todaySetsList: document.getElementById("today-sets-list"),
    prMaxWeight: document.getElementById("pr-max-weight"),
    prEst1rm: document.getElementById("pr-est-1rm"),
    exerciseChart: document.getElementById("exercise-chart"),
    exerciseChartEmpty: document.getElementById("exercise-chart-empty"),
    chartToggleBtns: document.querySelectorAll(".chart-toggle-btn"),
    weightLatestBadge: document.getElementById("weight-latest-badge"),
    weightDiffBadge: document.getElementById("weight-diff-badge"),
    weightForm: document.getElementById("weight-form"),
    weightDateInput: document.getElementById("weight-date-input"),
    weightValueInput: document.getElementById("weight-value-input"),
    weightChart: document.getElementById("weight-chart"),
    weightChartEmpty: document.getElementById("weight-chart-empty"),
    weightList: document.getElementById("weight-list"),
    timerBar: document.getElementById("rest-timer-bar"),
    timerFill: document.getElementById("timer-progress-fill"),
    timerStatusText: document.getElementById("timer-status-text"),
    timerDisplay: document.getElementById("timer-display"),
    btnTimerMinus: document.getElementById("btn-timer-minus"),
    btnTimerToggle: document.getElementById("btn-timer-toggle"),
    btnTimerReset: document.getElementById("btn-timer-reset"),
    btnTimerPlus: document.getElementById("btn-timer-plus"),
    modalExercise: document.getElementById("modal-exercise"),
    modalExerciseTitle: document.getElementById("modal-exercise-title"),
    exerciseForm: document.getElementById("exercise-form"),
    editExerciseId: document.getElementById("edit-exercise-id"),
    exerciseNameInput: document.getElementById("exercise-name-input"),
    exerciseTargetInput: document.getElementById("exercise-target-input"),
    btnDeleteExercise: document.getElementById("btn-delete-exercise"),
    btnOpenSettings: document.getElementById("btn-open-settings"),
    modalSettings: document.getElementById("modal-settings"),
    settingRestSeconds: document.getElementById("setting-rest-seconds"),
    btnSettingRestMinus: document.getElementById("btn-setting-rest-minus"),
    btnSettingRestPlus: document.getElementById("btn-setting-rest-plus"),
    settingSound: document.getElementById("setting-sound"),
    settingVibration: document.getElementById("setting-vibration"),
    btnExportJson: document.getElementById("btn-export-json"),
    btnImportJson: document.getElementById("btn-import-json"),
    importFileInput: document.getElementById("import-file-input"),
    btnResetProgram: document.getElementById("btn-reset-program"),
    toast: document.getElementById("toast")
  };

  /* ---------- Render Fonksiyonları ---------- */
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove("hidden");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2400);
  }

  function renderHeader() {
    const today = new Date();
    el.headerDate.textContent = today.toLocaleDateString("tr-TR", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });
  }

  function renderDayTabs() {
    el.dayTabs.innerHTML = "";
    const todayId = getTodayDayId();

    state.data.program.forEach((day) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day-tab";
      if (day.id === state.selectedDayId) btn.classList.add("active");
      if (day.isOff) btn.classList.add("is-off");
      btn.dataset.dayId = day.id;
      btn.textContent = day.id === todayId ? `${day.shortName} • Bugün` : day.shortName;
      el.dayTabs.appendChild(btn);
    });
  }

  function buildSetDotsHTML(doneCount, totalCount) {
    const count = Math.max(1, totalCount);
    let html = "";
    for (let i = 0; i < count; i++) {
      html += `<span class="set-dot${i < doneCount ? " filled" : ""}" aria-hidden="true"></span>`;
    }
    return html;
  }

  function renderDayView() {
    const day = getSelectedDay();
    el.dayNameLabel.textContent = day.name;
    el.dayFocusLabel.textContent = day.focus;
    el.exerciseList.innerHTML = "";

    if (day.isOff && day.exercises.length === 0) {
      const card = document.createElement("div");
      card.className = "rest-day-card";
      card.innerHTML = `
        <div class="rest-day-icon" aria-hidden="true">✦</div>
        <h3>Dinlenme ve Toparlanma Günü</h3>
        <p>Kasların büyüdüğü ve sinir sisteminin yenilendiği gün. Bugün ağır yük yok — kaliteli uyku, yeterli protein ve hafif yürüyüşle toparlan.</p>
        <div class="rest-day-tips">
          <span class="rest-tip-pill">7–9 Saat Uyku</span>
          <span class="rest-tip-pill">Bol Su</span>
          <span class="rest-tip-pill">Hafif Esneme</span>
        </div>
      `;
      el.exerciseList.appendChild(card);
      return;
    }

    if (day.exercises.length === 0) {
      const empty = document.createElement("div");
      empty.className = "rest-day-card";
      empty.innerHTML = `
        <h3>Henüz Hareket Yok</h3>
        <p>Bu güne hareket eklemek için "+ Hareket Ekle" butonuna dokun.</p>
      `;
      el.exerciseList.appendChild(empty);
      return;
    }

    day.exercises.forEach((ex) => {
      const todaySets = getTodaySets(ex.name);
      const prevSession = getPreviousSession(ex.name);
      const targetCount = parseTargetSets(ex.target);
      const isDone = todaySets.length >= targetCount;
      const progression = evaluateDoubleProgression(ex);

      const card = document.createElement("button");
      card.type = "button";
      card.className = `exercise-card${isDone ? " completed" : ""}`;
      card.dataset.exerciseId = ex.id;

      let prevSummary = "İlk kayıt bekleniyor";
      if (prevSession && prevSession.sets.length > 0) {
        const bestOrLast = prevSession.sets[0];
        prevSummary = `Son: ${bestOrLast.weight} kg × ${bestOrLast.reps} (RIR ${bestOrLast.rir})`;
      }

      const progressionBadge = progression
        ? `<span class="progression-badge">▲ Ağırlık Artır (+${progression.increment} kg)</span>`
        : "";

      card.innerHTML = `
        <div class="exercise-card-main">
          <h3 class="exercise-card-title"></h3>
          <div class="exercise-card-meta">
            <span>Hedef: <strong></strong></span>
            <span>•</span>
            <span class="prev-summary"></span>
          </div>
          <div class="set-dots" aria-label="${todaySets.length} / ${targetCount} set">${buildSetDotsHTML(todaySets.length, targetCount)}</div>
          ${progressionBadge}
        </div>
        <div class="exercise-card-right">
          <span class="set-progress-pill${isDone ? " done" : ""}">${todaySets.length}/${targetCount}</span>
        </div>
      `;

      card.querySelector(".exercise-card-title").textContent = ex.name;
      card.querySelector(".exercise-card-meta strong").textContent = ex.target;
      card.querySelector(".prev-summary").textContent = prevSummary;

      el.exerciseList.appendChild(card);
    });
  }

  function renderOverloadCard(exerciseName) {
    const prevSession = getPreviousSession(exerciseName);
    const todaySets = getTodaySets(exerciseName);

    if (!prevSession || prevSession.sets.length === 0) {
      el.overloadDate.textContent = "";
      el.overloadContent.innerHTML = `<p class="overload-empty">Bu hareket için henüz geçmiş antrenman kaydı yok. İlk setini kaydet!</p>`;
      return;
    }

    el.overloadDate.textContent = formatDateTR(prevSession.date);

    const refIdx = Math.min(todaySets.length, prevSession.sets.length - 1);
    const refSet = prevSession.sets[refIdx];

    const statsHtml = `
      <div class="overload-stats">
        <div class="overload-stat">
          <span class="overload-stat-value">${refSet.weight} kg</span>
          <span class="overload-stat-label">Ağırlık (${refIdx + 1}. Set)</span>
        </div>
        <div class="overload-stat">
          <span class="overload-stat-value">${refSet.reps}</span>
          <span class="overload-stat-label">Tekrar</span>
        </div>
        <div class="overload-stat">
          <span class="overload-stat-value">${refSet.rir}</span>
          <span class="overload-stat-label">RIR</span>
        </div>
      </div>
    `;

    const pills = prevSession.sets
      .map((s, i) => `<span class="history-pill">${i + 1}. Set: ${s.weight}kg × ${s.reps} (RIR ${s.rir})</span>`)
      .join("");

    const activeEx = getActiveExercise();
    const progression = activeEx ? evaluateDoubleProgression(activeEx) : null;
    const progHtml = progression
      ? `<div><span class="progression-badge">▲ Ağırlık Artır (+${progression.increment} kg)</span></div>`
      : "";

    el.overloadContent.innerHTML = `${statsHtml}${progHtml}<div class="overload-history-pills">${pills}</div>`;
  }

  function renderRirButtons() {
    el.rirSelector.querySelectorAll(".rir-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.rir === state.selectedRir);
    });
  }

  function renderTodaySets(exerciseName) {
    const todaySets = getTodaySets(exerciseName);
    el.todaySetsList.innerHTML = "";

    if (todaySets.length === 0) {
      el.todaySetsList.innerHTML = `<p class="overload-empty">Bugün henüz set kaydedilmedi.</p>`;
      return;
    }

    todaySets.forEach((entry, idx) => {
      const row = document.createElement("div");
      row.className = "logged-set-item";
      row.innerHTML = `
        <div class="logged-set-info">
          <span class="logged-set-num">${idx + 1}. Set</span>
          <span class="logged-set-detail">${entry.weight} kg × ${entry.reps} tekrar</span>
          <span class="logged-set-rir">RIR ${entry.rir}</span>
        </div>
        <button type="button" class="btn-delete-set" data-log-id="${entry.id}" aria-label="Seti sil">Sil</button>
      `;
      el.todaySetsList.appendChild(row);
    });
  }

  function renderExerciseView() {
    const day = getSelectedDay();
    const exercise = getActiveExercise();
    if (!exercise) {
      state.activeExerciseId = null;
      renderApp();
      return;
    }

    el.backDayText.textContent = day.name;
    el.activeExerciseName.textContent = exercise.name;
    el.activeExerciseTarget.textContent = exercise.target;

    const todaySets = getTodaySets(exercise.name);
    const targetCount = parseTargetSets(exercise.target);
    el.activeSetDots.innerHTML = buildSetDotsHTML(todaySets.length, targetCount);

    renderOverloadCard(exercise.name);

    el.currentSetLabel.textContent = `${todaySets.length + 1}. Set`;

    const prefill = getPrefillValues(exercise);
    el.inputWeight.value = prefill.weight;
    el.inputReps.value = prefill.reps;
    state.selectedRir = prefill.rir || "2";
    el.prefillHint.textContent = prefill.sourceLabel;

    renderRirButtons();
    renderTodaySets(exercise.name);
    renderExerciseProgress(exercise.name);
  }

  function drawLineChart(canvas, points, options) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(260, Math.floor(rect.width));
    const height = Math.max(170, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    if (!points || points.length === 0) return;

    const padLeft = 44;
    const padRight = 20;
    const padTop = 24;
    const padBottom = 30;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const values = points.map((p) => p.value);
    let minVal = Math.min(...values);
    let maxVal = Math.max(...values);

    if (minVal === maxVal) {
      minVal = Math.max(0, minVal - 5);
      maxVal = maxVal + 5;
    } else {
      const span = maxVal - minVal;
      minVal = Math.max(0, minVal - span * 0.15);
      maxVal = maxVal + span * 0.15;
    }

    const getX = (idx) => {
      if (points.length === 1) return padLeft + plotW / 2;
      return padLeft + (idx / (points.length - 1)) * plotW;
    };

    const getY = (val) => {
      const ratio = (val - minVal) / (maxVal - minVal || 1);
      return padTop + plotH - ratio * plotH;
    };

    // Yatay kılavuz çizgileri
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1;
    ctx.font = "600 11px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    const gridSteps = 3;
    for (let i = 0; i <= gridSteps; i++) {
      const y = padTop + (i / gridSteps) * plotH;
      const val = maxVal - (i / gridSteps) * (maxVal - minVal);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(1).replace(/\.0$/, ""), padLeft - 6, y);
    }

    const coords = points.map((p, i) => ({
      x: getX(i),
      y: getY(p.value),
      label: p.label,
      value: p.value
    }));

    const lineColor = options.lineColor || "#22c55e";
    const fillColorTop = options.fillColorTop || "rgba(34, 197, 94, 0.28)";
    const fillColorBottom = "rgba(34, 197, 94, 0.0)";

    // Alan dolgusu
    if (coords.length > 1) {
      const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
      grad.addColorStop(0, fillColorTop);
      grad.addColorStop(1, fillColorBottom);
      ctx.beginPath();
      ctx.moveTo(coords[0].x, padTop + plotH);
      coords.forEach((c) => ctx.lineTo(c.x, c.y));
      ctx.lineTo(coords[coords.length - 1].x, padTop + plotH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Çizgi
      ctx.beginPath();
      coords.forEach((c, idx) => {
        if (idx === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Noktalar ve değer etiketleri
    const maxLabels = 5;
    const step = Math.max(1, Math.ceil(coords.length / maxLabels));

    coords.forEach((c, idx) => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#0b0f14";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = lineColor;
      ctx.stroke();

      const showLabel = idx === 0 || idx === coords.length - 1 || idx % step === 0;
      if (showLabel) {
        ctx.font = "700 11px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(`${c.value}`, c.x, c.y - 7);

        ctx.font = "600 10px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillStyle = "#94a3b8";
        ctx.textBaseline = "top";
        ctx.fillText(c.label, c.x, padTop + plotH + 8);
      }
    });
  }

  function renderExerciseProgress(exerciseName) {
    const { points, allTimeMaxWeight, allTimeMax1RM } = getExerciseProgressSeries(exerciseName);

    el.prMaxWeight.textContent = allTimeMaxWeight > 0 ? `${allTimeMaxWeight} kg` : "-";
    el.prEst1rm.textContent = allTimeMax1RM > 0 ? `${allTimeMax1RM} kg` : "-";

    el.chartToggleBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.metric === state.chartMetric);
    });

    if (points.length === 0) {
      el.exerciseChartEmpty.classList.remove("hidden");
      drawLineChart(el.exerciseChart, [], {});
      return;
    }

    el.exerciseChartEmpty.classList.add("hidden");
    const chartPoints = points.map((p) => ({
      label: formatShortDateTR(p.date),
      value: state.chartMetric === "1rm" ? p.max1RM : p.maxWeight
    }));

    drawLineChart(el.exerciseChart, chartPoints, {
      lineColor: state.chartMetric === "1rm" ? "#22c55e" : "#38bdf8",
      fillColorTop: state.chartMetric === "1rm" ? "rgba(34, 197, 94, 0.28)" : "rgba(56, 189, 248, 0.25)"
    });
  }

  function renderWeightView() {
    if (!el.weightDateInput.value) {
      el.weightDateInput.value = getTodayISO();
    }

    const entries = [...(state.data.bodyWeights || [])].sort((a, b) => a.date.localeCompare(b.date));
    const latest = entries.length > 0 ? entries[entries.length - 1] : null;
    const prev = entries.length > 1 ? entries[entries.length - 2] : null;

    el.weightLatestBadge.textContent = latest ? `${latest.weight} kg` : "- kg";
    if (latest && !el.weightValueInput.value) {
      el.weightValueInput.value = latest.weight;
    }

    if (latest && prev) {
      const diff = Math.round((latest.weight - prev.weight) * 10) / 10;
      const sign = diff > 0 ? "+" : "";
      el.weightDiffBadge.textContent = `Son değişim: ${sign}${diff} kg`;
    } else {
      el.weightDiffBadge.textContent = "";
    }

    if (entries.length === 0) {
      el.weightChartEmpty.classList.remove("hidden");
      drawLineChart(el.weightChart, [], {});
    } else {
      el.weightChartEmpty.classList.add("hidden");
      const chartPoints = entries.map((item) => ({
        label: formatShortDateTR(item.date),
        value: Number(item.weight)
      }));
      drawLineChart(el.weightChart, chartPoints, {
        lineColor: "#38bdf8",
        fillColorTop: "rgba(56, 189, 248, 0.28)"
      });
    }

    el.weightList.innerHTML = "";
    if (entries.length === 0) {
      el.weightList.innerHTML = `<p class="overload-empty">Henüz vücut ağırlığı kaydı yok.</p>`;
      return;
    }

    const descEntries = [...entries].reverse();
    descEntries.forEach((item, idx) => {
      const older = descEntries[idx + 1];
      let diffBadge = "";
      if (older) {
        const diff = Math.round((item.weight - older.weight) * 10) / 10;
        const cls = diff < 0 ? "down" : diff > 0 ? "up" : "";
        const sign = diff > 0 ? "+" : "";
        diffBadge = `<span class="weight-diff-badge ${cls}">${sign}${diff} kg</span>`;
      }

      const row = document.createElement("div");
      row.className = "logged-set-item";
      row.innerHTML = `
        <div class="logged-set-info">
          <span class="logged-set-num">${formatDateTR(item.date)}</span>
          <span class="logged-set-detail">${item.weight} kg</span>
          ${diffBadge}
        </div>
        <button type="button" class="btn-delete-set" data-weight-id="${item.id}" aria-label="Kilo kaydını sil">Sil</button>
      `;
      el.weightList.appendChild(row);
    });
  }

  function renderApp() {
    el.tabModeWorkout.classList.toggle("active", state.appMode === "workout");
    el.tabModeWorkout.setAttribute("aria-selected", String(state.appMode === "workout"));
    el.tabModeWeight.classList.toggle("active", state.appMode === "weight");
    el.tabModeWeight.setAttribute("aria-selected", String(state.appMode === "weight"));

    if (state.appMode === "weight") {
      el.dayTabs.classList.add("hidden");
      el.dayView.classList.add("hidden");
      el.exerciseView.classList.add("hidden");
      el.weightView.classList.remove("hidden");
      requestAnimationFrame(() => renderWeightView());
      return;
    }

    el.dayTabs.classList.remove("hidden");
    el.weightView.classList.add("hidden");
    renderDayTabs();

    if (state.activeExerciseId) {
      el.dayView.classList.add("hidden");
      el.exerciseView.classList.remove("hidden");
      requestAnimationFrame(() => renderExerciseView());
    } else {
      el.exerciseView.classList.add("hidden");
      el.dayView.classList.remove("hidden");
      renderDayView();
    }
  }

  function renderTimerUI(timerState) {
    const mins = String(Math.floor(timerState.remainingSeconds / 60)).padStart(2, "0");
    const secs = String(timerState.remainingSeconds % 60).padStart(2, "0");
    el.timerDisplay.textContent = `${mins}:${secs}`;

    const pct = timerState.totalSeconds > 0
      ? Math.max(0, Math.min(100, (timerState.remainingSeconds / timerState.totalSeconds) * 100))
      : 0;
    el.timerFill.style.width = `${pct}%`;

    el.timerBar.classList.toggle("running", timerState.running);
    el.timerBar.classList.toggle("finished", timerState.finished);

    if (timerState.finished) {
      el.timerStatusText.textContent = "Süre Doldu! Sete Geç";
      el.btnTimerToggle.textContent = "Başlat";
    } else if (timerState.running) {
      el.timerStatusText.textContent = "Dinleniliyor...";
      el.btnTimerToggle.textContent = "Durdur";
    } else {
      el.timerStatusText.textContent = "Dinlenme Sayacı";
      el.btnTimerToggle.textContent = "Başlat";
    }
  }

  /* ---------- Modallar ---------- */
  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  function openExerciseModal(exercise) {
    if (exercise) {
      el.modalExerciseTitle.textContent = "Hareketi Düzenle";
      el.editExerciseId.value = exercise.id;
      el.exerciseNameInput.value = exercise.name;
      el.exerciseTargetInput.value = exercise.target;
      el.btnDeleteExercise.classList.remove("hidden");
    } else {
      el.modalExerciseTitle.textContent = "Yeni Hareket Ekle";
      el.editExerciseId.value = "";
      el.exerciseNameInput.value = "";
      el.exerciseTargetInput.value = "3x10";
      el.btnDeleteExercise.classList.add("hidden");
    }
    openModal(el.modalExercise);
    el.exerciseNameInput.focus();
  }

  function openSettingsModal() {
    el.settingRestSeconds.value = state.data.settings.restSeconds;
    el.settingSound.checked = Boolean(state.data.settings.soundEnabled);
    el.settingVibration.checked = Boolean(state.data.settings.vibrationEnabled);
    openModal(el.modalSettings);
  }

  /* ---------- Olay Dinleyicileri ---------- */
  function bindEvents() {
    // Mod değişimi (Antrenman / Vücut Ağırlığı)
    el.tabModeWorkout.addEventListener("click", () => {
      AudioHaptics.tap(state.data.settings);
      state.appMode = "workout";
      renderApp();
    });

    el.tabModeWeight.addEventListener("click", () => {
      AudioHaptics.tap(state.data.settings);
      state.appMode = "weight";
      renderApp();
    });

    // Gün sekmesi seçimi
    el.dayTabs.addEventListener("click", (e) => {
      const tab = e.target.closest(".day-tab");
      if (!tab) return;
      AudioHaptics.tap(state.data.settings);
      state.selectedDayId = tab.dataset.dayId;
      state.activeExerciseId = null;
      renderApp();
    });

    // Hareket seçimi
    el.exerciseList.addEventListener("click", (e) => {
      const card = e.target.closest(".exercise-card");
      if (!card) return;
      AudioHaptics.unlock();
      state.activeExerciseId = card.dataset.exerciseId;
      renderApp();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Güne dön
    el.btnBackToDay.addEventListener("click", () => {
      state.activeExerciseId = null;
      renderApp();
    });

    // Yeni hareket ekle / düzenle
    el.btnAddExercise.addEventListener("click", () => openExerciseModal(null));
    el.btnEditCurrentExercise.addEventListener("click", () => {
      const ex = getActiveExercise();
      if (ex) openExerciseModal(ex);
    });

    el.exerciseForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = el.exerciseNameInput.value.trim();
      const target = el.exerciseTargetInput.value.trim() || "3x10";
      const editId = el.editExerciseId.value;
      if (!name) return;

      const day = getSelectedDay();
      if (editId) {
        const targetEx = day.exercises.find((item) => item.id === editId);
        if (targetEx) {
          targetEx.name = name;
          targetEx.target = target;
        }
        showToast("Hareket güncellendi");
      } else {
        day.exercises.push({
          id: uid("ex"),
          name,
          target
        });
        showToast("Hareket eklendi");
      }

      Storage.save(state.data);
      closeModal(el.modalExercise);
      renderApp();
    });

    el.btnDeleteExercise.addEventListener("click", () => {
      const editId = el.editExerciseId.value;
      if (!editId) return;
      const day = getSelectedDay();
      day.exercises = day.exercises.filter((item) => item.id !== editId);
      if (state.activeExerciseId === editId) {
        state.activeExerciseId = null;
      }
      Storage.save(state.data);
      closeModal(el.modalExercise);
      renderApp();
      showToast("Hareket silindi");
    });

    // Stepper (+ / -) butonları
    el.setForm.addEventListener("click", (e) => {
      const stepBtn = e.target.closest(".stepper-btn");
      if (stepBtn) {
        AudioHaptics.tap(state.data.settings);
        const input = document.getElementById(stepBtn.dataset.target);
        const step = Number(stepBtn.dataset.step);
        const current = Number(input.value) || 0;
        const next = Math.max(0, Math.round((current + step) * 100) / 100);
        input.value = next;
        return;
      }

      const rirBtn = e.target.closest(".rir-btn");
      if (rirBtn) {
        AudioHaptics.tap(state.data.settings);
        state.selectedRir = rirBtn.dataset.rir;
        renderRirButtons();
      }
    });

    // Gelişim grafiği metrik geçişi (1RM / Ağırlık)
    el.chartToggleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioHaptics.tap(state.data.settings);
        state.chartMetric = btn.dataset.metric;
        const ex = getActiveExercise();
        if (ex) renderExerciseProgress(ex.name);
      });
    });

    // Vücut ağırlığı stepper + kaydet + sil
    el.weightForm.addEventListener("click", (e) => {
      const stepBtn = e.target.closest(".stepper-btn");
      if (!stepBtn) return;
      AudioHaptics.tap(state.data.settings);
      const input = document.getElementById(stepBtn.dataset.target);
      const step = Number(stepBtn.dataset.step);
      const current = Number(input.value) || 70;
      const next = Math.max(20, Math.min(300, Math.round((current + step) * 10) / 10));
      input.value = next;
    });

    el.weightForm.addEventListener("submit", (e) => {
      e.preventDefault();
      AudioHaptics.tap(state.data.settings);
      const date = el.weightDateInput.value || getTodayISO();
      const weight = Number(el.weightValueInput.value);

      if (Number.isNaN(weight) || weight < 20 || weight > 300) {
        showToast("Lütfen geçerli bir kilo gir (20-300 kg)");
        el.weightValueInput.focus();
        return;
      }

      if (!Array.isArray(state.data.bodyWeights)) {
        state.data.bodyWeights = [];
      }

      // Aynı tarihte kayıt varsa güncelle, yoksa yeni ekle
      const existing = state.data.bodyWeights.find((w) => w.date === date);
      if (existing) {
        existing.weight = Math.round(weight * 10) / 10;
        existing.timestamp = Date.now();
        showToast("Kilo kaydı güncellendi");
      } else {
        state.data.bodyWeights.push({
          id: uid("bw"),
          date,
          weight: Math.round(weight * 10) / 10,
          timestamp: Date.now()
        });
        showToast("Kilo kaydedildi");
      }

      Storage.save(state.data);
      renderWeightView();
    });

    el.weightList.addEventListener("click", (e) => {
      const delBtn = e.target.closest("[data-weight-id]");
      if (!delBtn) return;
      AudioHaptics.tap(state.data.settings);
      const id = delBtn.dataset.weightId;
      state.data.bodyWeights = (state.data.bodyWeights || []).filter((item) => item.id !== id);
      Storage.save(state.data);
      renderWeightView();
      showToast("Kilo kaydı silindi");
    });

    // Seti Kaydet
    el.setForm.addEventListener("submit", (e) => {
      e.preventDefault();
      AudioHaptics.unlock();
      const exercise = getActiveExercise();
      if (!exercise) return;

      const weight = Number(el.inputWeight.value);
      const reps = Number(el.inputReps.value);

      if (Number.isNaN(weight) || weight < 0 || el.inputWeight.value.trim() === "") {
        showToast("Lütfen geçerli bir ağırlık gir");
        el.inputWeight.focus();
        return;
      }
      if (Number.isNaN(reps) || reps <= 0) {
        showToast("Lütfen geçerli bir tekrar sayısı gir");
        el.inputReps.focus();
        return;
      }

      const key = normalizeExerciseKey(exercise.name);
      if (!Array.isArray(state.data.logs[key])) {
        state.data.logs[key] = [];
      }

      state.data.logs[key].push({
        id: uid("set"),
        date: getTodayISO(),
        weight,
        reps,
        rir: state.selectedRir,
        timestamp: Date.now()
      });

      Storage.save(state.data);
      el.btnSaveSet.classList.remove("btn-save-pulse");
      void el.btnSaveSet.offsetWidth;
      el.btnSaveSet.classList.add("btn-save-pulse");

      renderExerciseView();
      Timer.start(state.data.settings.restSeconds);
      showToast("Set kaydedildi • Dinlenme başladı");
    });

    // Bugünkü seti sil
    el.todaySetsList.addEventListener("click", (e) => {
      const delBtn = e.target.closest(".btn-delete-set");
      if (!delBtn) return;
      const exercise = getActiveExercise();
      if (!exercise) return;

      const key = normalizeExerciseKey(exercise.name);
      const logId = delBtn.dataset.logId;
      if (!Array.isArray(state.data.logs[key])) return;

      state.data.logs[key] = state.data.logs[key].filter((item) => item.id !== logId);
      Storage.save(state.data);
      renderExerciseView();
      showToast("Set silindi");
    });

    // Dinlenme Sayacı Kontrolleri
    el.btnTimerMinus.addEventListener("click", () => {
      AudioHaptics.unlock();
      Timer.adjust(-15);
    });
    el.btnTimerPlus.addEventListener("click", () => {
      AudioHaptics.unlock();
      Timer.adjust(15);
    });
    el.btnTimerToggle.addEventListener("click", () => {
      AudioHaptics.unlock();
      Timer.toggle();
    });
    el.btnTimerReset.addEventListener("click", () => {
      Timer.reset(state.data.settings.restSeconds);
    });

    // Modal Kapatma
    document.addEventListener("click", (e) => {
      const closeTarget = e.target.closest("[data-close-modal]");
      if (!closeTarget) return;
      const modal = document.getElementById(closeTarget.dataset.closeModal);
      if (modal) closeModal(modal);
    });

    // Ayarlar
    el.btnOpenSettings.addEventListener("click", openSettingsModal);

    function updateRestSetting(val) {
      const clamped = Math.max(15, Math.min(600, Number(val) || 90));
      state.data.settings.restSeconds = clamped;
      el.settingRestSeconds.value = clamped;
      Storage.save(state.data);
      if (!Timer.running) {
        Timer.reset(clamped);
      }
    }

    el.btnSettingRestMinus.addEventListener("click", () => {
      updateRestSetting(state.data.settings.restSeconds - 15);
    });
    el.btnSettingRestPlus.addEventListener("click", () => {
      updateRestSetting(state.data.settings.restSeconds + 15);
    });
    el.settingRestSeconds.addEventListener("change", (e) => {
      updateRestSetting(e.target.value);
    });

    el.settingSound.addEventListener("change", (e) => {
      state.data.settings.soundEnabled = e.target.checked;
      Storage.save(state.data);
    });
    el.settingVibration.addEventListener("change", (e) => {
      state.data.settings.vibrationEnabled = e.target.checked;
      Storage.save(state.data);
    });

    // JSON Dışa Aktar
    el.btnExportJson.addEventListener("click", () => {
      const payload = JSON.stringify(state.data, null, 2);
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `antrenman-yedek-${getTodayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Yedek indirildi");
    });

    // JSON İçe Aktar
    el.btnImportJson.addEventListener("click", () => {
      el.importFileInput.value = "";
      el.importFileInput.click();
    });

    el.importFileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(String(reader.result));
          if (!imported || !Array.isArray(imported.program) || typeof imported.logs !== "object") {
            throw new Error("Geçersiz dosya formatı");
          }
          state.data = {
            program: imported.program,
            logs: imported.logs,
            bodyWeights: Array.isArray(imported.bodyWeights) ? imported.bodyWeights : [],
            settings: { ...DEFAULT_SETTINGS, ...(imported.settings || {}) }
          };
          Storage.save(state.data);
          state.activeExerciseId = null;
          Timer.reset(state.data.settings.restSeconds);
          closeModal(el.modalSettings);
          renderApp();
          showToast("Veriler başarıyla yüklendi");
        } catch (err) {
          showToast("Hata: Geçersiz JSON yedek dosyası");
        }
      };
      reader.readAsText(file);
    });

    // Varsayılan Programa Sıfırla
    el.btnResetProgram.addEventListener("click", () => {
      const confirmed = window.confirm(
        "Programın varsayılan haline dönecek. Geçmiş set kayıtların silinsin mi? (İptal dersen işlem yapılmaz)"
      );
      if (!confirmed) return;

      state.data = Storage.createInitialState();
      state.selectedDayId = getTodayDayId();
      state.activeExerciseId = null;
      Timer.reset(state.data.settings.restSeconds);
      closeModal(el.modalSettings);
      renderApp();
      showToast("Varsayılan programa sıfırlandı");
    });

    // Pencere boyutu değişince grafikleri yeniden çiz
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.appMode === "weight") {
          renderWeightView();
        } else if (state.activeExerciseId) {
          const ex = getActiveExercise();
          if (ex) renderExerciseProgress(ex.name);
        }
      }, 150);
    });
  }

  /* ---------- PWA İkon & Service Worker ---------- */
  function generateAppleTouchIcon() {
    try {
      const size = 180;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#0b0f14";
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, size - 20, size - 20);

      // Dambıl vektör çizimi
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(34, 69, 14, 42);
      ctx.fillRect(68, 83, 44, 14);
      ctx.fillRect(132, 69, 14, 42);

      ctx.fillStyle = "#22c55e";
      ctx.fillRect(52, 58, 16, 64);
      ctx.fillRect(112, 58, 16, 64);

      const link = document.getElementById("apple-touch-icon-link");
      if (link) {
        link.href = canvas.toDataURL("image/png");
      }
    } catch (err) {
      console.warn("Apple touch icon oluşturulamadı:", err);
    }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js").catch((err) => {
          console.warn("Service worker kaydı başarısız:", err);
        });
      });
    }
  }

  /* ---------- Başlatma ---------- */
  function init() {
    generateAppleTouchIcon();
    registerServiceWorker();
    renderHeader();
    Timer.init(
      state.data.settings.restSeconds,
      renderTimerUI,
      () => {
        AudioHaptics.notify(state.data.settings);
        showToast("Dinlenme süresi doldu!");
      }
    );
    bindEvents();
    renderApp();
  }

  init();
})();
