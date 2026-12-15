let activeWorkout = null;
let activeExIdx = 0;
let workoutStartTime = null;
let timerInterval = null;
let restTimerInterval = null;
let restTimeLeft = 0;
let restTotalTime = 90;

function startWorkout(workoutId) {
  if (activeWorkout) return resume();
  const wk =
    (workoutId && getWorkouts().find((w) => w.id === workoutId)) ||
    getNextWorkout();
  if (!wk.exercises.length || wk.exercises.some((e) => !e.sets))
    return alert("Edit the template and add sets first.");
  activeWorkout = {
    id: wk.id,
    name: wk.name,
    exercises: wk.exercises.map((ex) => ({
      ...ex,
      primaryId: ex.id, // original slot id e.g. "squat"
      actualId: ex.id, // what was actually performed (may be swapped)
      actualName: ex.name,
      sets: Array.from({ length: ex.sets }, (_, i) => ({
        setNum: i + 1,
        reps: ex.reps,
        weight: getPrevPerformance(ex.id)?.weight || 0,
        logged: false,
      })),
    })),
  };
  activeExIdx = 0;
  workoutStartTime = Date.now();

  document.getElementById("workout-active").classList.add("open");
  document.getElementById("active-workout-name").textContent = wk.name;
  renderActiveWorkout();
  startTimer();
}

function startTimer() {
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - workoutStartTime) / 1000);
    const m = Math.floor(elapsed / 60),
      s = elapsed % 60;
    document.getElementById("workout-timer").textContent =
      `${m}:${s.toString().padStart(2, "0")}`;
  }, 1000);
}

function saveActive() {
  try {
    localStorage.setItem(
      "ironActive",
      JSON.stringify({ activeWorkout, activeExIdx, workoutStartTime }),
    );
  } catch (e) {
    alert("Could not save or restore this session. Check device storage.");
  }
}
function restoreActive() {
  try {
    const a = JSON.parse(localStorage.getItem("ironActive") || "null");
    if (!a || !a.activeWorkout) return;
    activeWorkout = a.activeWorkout;
    activeExIdx = a.activeExIdx || 0;
    workoutStartTime = a.workoutStartTime || Date.now();
    document.getElementById("workout-active").classList.add("open");
    document.getElementById("active-workout-name").textContent =
      activeWorkout.name;
    renderActiveWorkout();
    startTimer();
  } catch (e) {
    alert("Could not save or restore this session. Check device storage.");
  }
}
function fxNextUnfinished() {
  const exs = activeWorkout.exercises;
  for (let k = 1; k <= exs.length; k++) {
    const i = (activeExIdx + k) % exs.length;
    if (exs[i].sets.some((s) => !s.logged)) return i;
  }
  return -1;
}
function fxLog() {
  const ex = activeWorkout.exercises[activeExIdx];
  const si = ex.sets.findIndex((s) => !s.logged);
  if (si === -1) {
    const n = fxNextUnfinished();
    n === -1 ? showFinishModal() : switchExercise(n);
    return;
  }
  if (ex.sets[si].logged) {
    renderActiveWorkout();
    return;
  }

  logSet(si);
}
function fxLater() {
  const exs = activeWorkout.exercises;
  const [cur] = exs.splice(activeExIdx, 1);
  exs.push(cur);
  if (activeExIdx >= exs.length - 1) activeExIdx = 0;
  const n = exs.findIndex(
    (e, i) => i !== exs.length - 1 && e.sets.some((s) => !s.logged),
  );
  switchExercise(n === -1 ? activeExIdx : n);
}

const IRON_BUILD = "strength-first";

(function initCoverMode() {
  try {
    const p = new URLSearchParams(location.search).get("cover");
    if (p === "1" || p === "0") localStorage.setItem("iron_cover_override", p);
  } catch (e) {}
  const mq = window.matchMedia("(max-width: 360px), (max-height: 520px)");
  const apply = () => {
    let o = null;
    try {
      o = localStorage.getItem("iron_cover_override");
    } catch (e) {}
    const on = o === "1" ? true : o === "0" ? false : mq.matches;
    document.body.classList.toggle("cover-mode", on);
    const cur = o === "1" || o === "0" ? o : "auto";
    document
      .querySelectorAll("#layout-toggle button")
      .forEach((b) => b.classList.toggle("active", b.dataset.v === cur));
    const info = document.getElementById("layout-info");
    if (info)
      info.textContent = `Screen ${window.innerWidth}×${window.innerHeight} · auto-detect: ${mq.matches ? "cover" : "not cover"} · build ${IRON_BUILD}`;
  };
  window.setCoverOverride = (v) => {
    try {
      v === null
        ? localStorage.removeItem("iron_cover_override")
        : localStorage.setItem("iron_cover_override", v);
    } catch (e) {}
    apply();
  };
  apply();
  mq.addEventListener
    ? mq.addEventListener("change", apply)
    : mq.addListener(apply);
  window.addEventListener("resize", apply);
})();

function closeSwapModal() {
  document.getElementById("swap-modal").classList.remove("show");
}

function applyRecommendation(weight) {
  const ex = activeWorkout.exercises[activeExIdx];
  ex.sets.forEach((s) => {
    if (!s.logged) s.weight = weight;
  });
  renderActiveWorkout();
}

function switchExercise(idx) {
  activeExIdx = idx;
  renderActiveWorkout();
  document.getElementById("exercise-area").scrollTop = 0;
}

function updateSetVal(si, field, val) {
  activeWorkout.exercises[activeExIdx].sets[si][field] = Math.max(
    0,
    parseFloat(val) || 0,
  );
  saveActive();
  if (field === "weight") {
    renderPlateCalc(parseFloat(val) || 0, "plate-calc-area");
  }
}

function logSet(si) {
  const set = activeWorkout.exercises[activeExIdx].sets[si];
  if (set.logged) {
    set.logged = false;
    renderActiveWorkout();
    return;
  }
  if (!Number.isInteger(set.reps) || set.reps < 1)
    return alert("Enter a positive number of reps.");
  set.logged = true;
  renderActiveWorkout();
  // Start rest timer
  startRestTimer(activeWorkout.exercises[activeExIdx].rest ?? 60);
}

function addSet() {
  const ex = activeWorkout.exercises[activeExIdx];
  const lastSet = ex.sets[ex.sets.length - 1];
  ex.sets.push({
    setNum: ex.sets.length + 1,
    reps: lastSet.reps,
    weight: lastSet.weight,
    logged: false,
  });
  renderActiveWorkout();
}

// ─── REST TIMER ───
function startRestTimer(seconds) {
  clearInterval(restTimerInterval);
  if (!seconds) return skipRest();
  const end = Date.now() + seconds * 1000;
  restTimeLeft = seconds;
  restTotalTime = seconds;
  updateRestDisplay();
  document.getElementById("rest-timer-overlay").classList.add("show");

  const nextExMsg = getNextSetLabel();
  document.getElementById("next-up-label").textContent = nextExMsg
    ? "Next: " + nextExMsg
    : "";

  restTimerInterval = setInterval(() => {
    restTimeLeft = Math.ceil((end - Date.now()) / 1000);
    if (restTimeLeft <= 0) {
      skipRest();
      return;
    }
    updateRestDisplay();
  }, 1000);
}

function updateRestDisplay() {
  document.getElementById("rest-count").textContent = restTimeLeft;
  const pct = restTimeLeft / restTotalTime;
  const circumference = 628;
  document.getElementById("rest-ring-progress").style.strokeDashoffset =
    circumference * (1 - pct);
}

function skipRest() {
  clearInterval(restTimerInterval);
  document.getElementById("rest-timer-overlay").classList.remove("show");
}

function getNextSetLabel() {
  const ex = activeWorkout.exercises[activeExIdx];
  const nextSet = ex.sets.find((s) => !s.logged);
  if (nextSet)
    return `Set ${nextSet.setNum} of ${esc(ex.actualName || ex.name)}`;
  // next exercise
  if (activeExIdx < activeWorkout.exercises.length - 1) {
    return activeWorkout.exercises[activeExIdx + 1].name;
  }
  return null;
}

// ─── FINISH WORKOUT ───
function showFinishModal() {
  if (
    activeWorkout.exercises.some((e) =>
      sets(e).some((s) => !Number.isInteger(s.reps) || s.reps < 1),
    )
  )
    return alert("Check completed sets for missing reps.");
  const elapsed = Math.floor((Date.now() - workoutStartTime) / 1000 / 60);
  const totalSets = activeWorkout.exercises.reduce(
    (a, ex) => a + ex.sets.filter((s) => s.logged).length,
    0,
  );
  let vol = 0;
  activeWorkout.exercises.forEach((ex) => {
    ex.sets
      .filter((s) => s.logged)
      .forEach((s) => {
        vol += (s.weight || 0) * s.reps;
      });
  });
  document.getElementById("fin-duration").textContent = elapsed || "<1";
  document.getElementById("fin-sets").textContent = totalSets;
  document.getElementById("fin-vol").textContent =
    vol > 999 ? Math.round(vol / 100) / 10 + "k" : vol;

  // Check PRs
  const prFlashes = document.getElementById("pr-flashes");
  prFlashes.innerHTML = "";
  activeWorkout.exercises.forEach((ex) => {
    ex.sets
      .filter((s) => s.logged)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 1)
      .forEach((s) => {
        const key = ex.actualId || ex.id;
        const cur = appData.prs[key] || 0;
        if (s.weight > cur) {
          prFlashes.innerHTML += `<div class="pr-flash">
          <div class="pr-flash-icon">★</div>
          <div><div class="pr-flash-text">New PR — ${esc(ex.actualName || ex.name)}</div><div class="pr-flash-sub">${s.weight} lbs × ${s.reps} reps</div></div>
        </div>`;
        }
      });
  });

  document.getElementById("finish-modal").classList.add("show");
}

function closeFinishModal() {
  document.getElementById("finish-modal").classList.remove("show");
}

function finishWorkout() {
  // Save session
  const durationMin = Math.max(
    1,
    Math.floor((Date.now() - workoutStartTime) / 1000 / 60),
  );
  const prs = { ...appData.prs };
  const session = {
    date: localDate(),
    workoutId: activeWorkout.id,
    workoutName: activeWorkout.name,
    durationMin: durationMin,
    exercises: activeWorkout.exercises,
    volume: 0,
  };
  let vol = 0;
  activeWorkout.exercises.forEach((ex) => {
    ex.sets
      .filter((s) => s.logged)
      .forEach((s) => {
        vol += (s.weight || 0) * s.reps;
      });
    // Update PRs keyed by actualId (variation performed)
    const prKey = ex.actualId || ex.id;
    ex.sets
      .filter((s) => s.logged)
      .forEach((s) => {
        if (s.weight > (prs[prKey] || 0)) prs[prKey] = s.weight;
      });
  });
  session.volume = vol;

  const updated = { ...appData, prs, sessions: [...appData.sessions, session] };
  updated.lastWorkoutIndex = getWorkouts().findIndex(
    (w) => w.id === activeWorkout.id,
  );
  try {
    saveData(updated);
  } catch {
    return alert("Storage full. Free space and retry finishing this workout.");
  }
  appData = updated;
  localStorage.removeItem("ironActive");

  clearInterval(timerInterval);
  closeFinishModal();
  document.getElementById("workout-active").classList.remove("open");
  skipRest();
  activeWorkout = null;
  switchScreen("home");
  showHistoryDetail(appData.sessions.length - 1);
}

// ════════════════════════════════════════════════
// HISTORY
// ════════════════════════════════════════════════
function minimize() {
  el("workout-active").classList.remove("open");
  el("resume").hidden = false;
}
function resume() {
  el("resume").hidden = true;
  el("workout-active").classList.add("open");
  renderActiveWorkout();
}
let swaps;
function openSwapModal() {
  const ex = activeWorkout.exercises[activeExIdx];
  if (sets(ex).length)
    return alert(
      "Undo completed sets before changing this lift to keep its history accurate.",
    );
  swaps = [
    ...new Map(
      [
        ...(SUBSTITUTES[ex.primaryId || ex.id] || []),
        ...Object.values(EXERCISE_LIBRARY).flat(),
      ].map((e) => [e.id, e]),
    ).values(),
  ];
  el("swap-options-list").innerHTML = swaps
    .map((s, i) =>
      button(
        s.name + " · " + fmt(getPrevPerformance(s.id)),
        "selectSwap(" + i + ")",
        s.id === performed(ex) ? "active" : "",
      ),
    )
    .join("");
  el("swap-modal").classList.add("show");
}
function selectSwap(i) {
  const ex = activeWorkout.exercises[activeExIdx],
    s = swaps[i];
  Object.assign(ex, {
    actualId: s.id,
    actualName: s.name,
    actualNotes: s.notes,
  });
  closeSwapModal();
  applyRecommendation(getPrevPerformance(s.id)?.weight || 0);
}
function adjust(field, n) {
  const ex = activeWorkout.exercises[activeExIdx],
    s = ex.sets.find((s) => !s.logged);
  if (field === "weight") applyRecommendation(Math.max(0, s.weight + n));
  else {
    s.reps = Math.max(1, s.reps + n);
    renderActiveWorkout();
  }
}
function renderActiveWorkout() {
  saveActive();
  const list = activeWorkout.exercises,
    ex = list[activeExIdx],
    all = list.flatMap((e) => e.sets),
    next = ex.sets.findIndex((s) => !s.logged),
    rec = getRecommendedWeight(ex);
  el("active-workout-progress").textContent =
    all.filter((s) => s.logged).length + " / " + all.length + " sets";
  el("exercise-nav").innerHTML = list
    .map((e, i) =>
      button(
        (e.sets.every((s) => s.logged) ? "✓ " : "") + title(e),
        "switchExercise(" + i + ")",
        i === activeExIdx ? "active" : "",
      ),
    )
    .join("");
  el("exercise-nav")
    .querySelector(".active")
    .scrollIntoView({ block: "nearest", inline: "nearest" });
  el("log").textContent =
    next >= 0
      ? "Log set " + (next + 1)
      : fxNextUnfinished() < 0
        ? "Finish workout"
        : "Next exercise →";
  el("exercise-area").innerHTML =
    `<div class="split"><div><div class="eyebrow">Exercise ${activeExIdx + 1} / ${list.length} · ${ex.sets.length} × ${ex.reps}</div><h2>${title(ex)}</h2>
<div class="line"><small>Last · ${fmt(getPrevPerformance(performed(ex)))}</small>${button("History", "liftHistory(activeWorkout.exercises[activeExIdx])", "accent")}${button("Swap", "openSwapModal()")}</div>
${rec ? button("Use " + rec.weight + " lb · " + rec.reason, "applyRecommendation(" + rec.weight + ")", "accent") : ""}
</div><div><div class="set labels"><span>Set</span><span>Lb</span><span>Reps</span><span>Done</span></div>
${ex.sets.map((s, i) => `<div class="set ${s.logged ? "logged" : i === next ? "current" : ""}"><b>${i + 1}</b>${["weight", "reps"].map((f) => `<input aria-label="Set ${i + 1} ${f}" type="number" step="any" min="0" inputmode="${f === "weight" ? "decimal" : "numeric"}" value="${s[f]}" onfocus="this.select()" oninput="updateSetVal(${i},'${f}',this.value)">`).join("")}<button aria-label="Complete set ${i + 1}" aria-pressed="${s.logged}" onclick="logSet(${i})">✓</button></div>`).join("")}
${next >= 0 ? `<div class="actions steps">${["weight", "reps"].flatMap((f) => [-1, 1].map((n) => button((n === 1 ? "+" : "−") + (f === "weight" ? "5 lb" : "1 rep"), `adjust('${f}',${n * (f === "weight" ? 5 : 1)})`))).join("")}</div>` : ""}
<div class="actions">${button("+ Add set", "addSet()")}${button("Rest · " + (ex.rest ?? 60) + "s", "startRestTimer(" + (ex.rest ?? 60) + ")")}</div>
<p>${esc(ex.actualNotes || ex.notes)}</p><div id="plate-calc-area"></div></div></div>`;
  renderPlateCalc(
    ex.sets[next]?.weight || ex.sets.at(-1)?.weight || 0,
    "plate-calc-area",
  );
}
