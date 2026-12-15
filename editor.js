let tempWorkouts = null;
let activeTplIdx = 0;

function openTemplateModal() {
  // Deep clone current workouts to a working copy
  tempWorkouts = JSON.parse(JSON.stringify(getWorkouts()));
  activeTplIdx = 0;
  renderTemplateModal();
  document.getElementById("template-modal").classList.add("show");
}

function closeTemplateModal() {
  document.getElementById("template-modal").classList.remove("show");
}

function renderTemplateModal() {
  // Tabs
  const tabs = document.getElementById("tpl-tabs");
  tabs.innerHTML =
    tempWorkouts
      .map(
        (w, i) =>
          `<button class="tpl-tab ${i === activeTplIdx ? "active" : ""}" onclick="switchTplTab(${i})">${esc(w.name || w.id)}</button>`,
      )
      .join("") +
    `<button class="tpl-tab tpl-tab-add" onclick="addTemplate()">+ New</button>`;

  const wk = tempWorkouts[activeTplIdx];
  if (!wk) {
    document.getElementById("tpl-editor").innerHTML = "";
    return;
  }

  // Run balance analysis
  const analysis = analyzeWorkout(wk);
  const analysisHtml = analysis.issues
    .map((iss) => {
      const icons = { good: "✓", warn: "!", info: "ⓘ", error: "✗" };
      return `<div class="analysis-box ${iss.type}">
      <div class="analysis-icon">${icons[iss.type] || "ⓘ"}</div>
      <div>${iss.msg}</div>
    </div>`;
    })
    .join("");

  const exHtml = wk.exercises
    .map((ex, ei) => {
      const cat = getExerciseCategory(ex.id);
      const catLabel = cat
        ? `<span style="font-size:10px;color:var(--accent);;letter-spacing:1px;font-weight:700;margin-left:6px">${cat}</span>`
        : "";
      return `
    <div class="tpl-exercise">
      <div class="tpl-ex-header">
        <div style="flex:1">
          <div style="font-size:16px;font-weight:800;">${esc(ex.name) || "(unnamed)"}${catLabel}</div>
        </div>
        <div class="tpl-ex-controls">
          <button aria-label="Move up" class="tpl-ex-btn" onclick="moveExercise(${ei},-1)" ${ei === 0 ? "disabled" : ""}>↑</button>
          <button aria-label="Move down" class="tpl-ex-btn" onclick="moveExercise(${ei},1)" ${ei === wk.exercises.length - 1 ? "disabled" : ""}>↓</button>
          <button aria-label="Delete exercise" class="tpl-ex-btn delete" onclick="deleteExercise(${ei})">×</button>
        </div>
      </div>
      <div class="tpl-ex-row">
<label>Rest (s)<input type="number" inputmode="numeric" value="${ex.rest ?? 60}" oninput="updateExField(${ei},'rest',Number(this.value))"></label>
        <div class="tpl-ex-field">
          <div class="tpl-ex-field-lbl">Sets</div>
          <input aria-label="Sets" class="tpl-ex-num" type="number" inputmode="numeric" value="${ex.sets || 3}" oninput="updateExField(${ei},'sets',parseInt(this.value)||0)">
        </div>
        <div class="tpl-ex-field">
          <div class="tpl-ex-field-lbl">Reps</div>
          <input aria-label="Reps" class="tpl-ex-num" type="number" inputmode="numeric" value="${ex.reps || 5}" oninput="updateExField(${ei},'reps',parseInt(this.value)||0)">
        </div>
      </div>
    </div>
  `;
    })
    .join("");

  document.getElementById("tpl-editor").innerHTML = `
    <input class="tpl-name-input" value="${esc(wk.name)}" placeholder="Workout name" oninput="updateWorkoutField('name',this.value)">
    <div class="actions"><button onclick="duplicate()">Duplicate</button><button onclick="moveWorkout(-1)" ${activeTplIdx ? "" : "disabled"}>← Earlier</button><button onclick="moveWorkout(1)" ${activeTplIdx + 1 < tempWorkouts.length ? "" : "disabled"}>Later →</button></div>
<details><summary>Training balance</summary>${analysisHtml}</details>
    ${exHtml}
    <button class="tpl-add-ex-btn" onclick="openPickerModal()">+ Add Exercise</button>
    ${tempWorkouts.length > 1 ? `<button class="tpl-danger" onclick="deleteTemplate()" style="margin-top:8px">Delete This Workout</button>` : ""}
  `;
}

function switchTplTab(idx) {
  activeTplIdx = idx;
  renderTemplateModal();
}

function updateWorkoutField(field, val) {
  tempWorkouts[activeTplIdx][field] = val;
  // Don't re-render — would lose focus on input
}

function updateExField(exIdx, field, val) {
  tempWorkouts[activeTplIdx].exercises[exIdx][field] = val;
  // Don't re-render — would lose focus
}

function generateExerciseId(name) {
  // Try to match to existing substitute first
  const lower = name.toLowerCase().trim();
  for (const [primary, subs] of Object.entries(SUBSTITUTES)) {
    for (const s of subs) {
      if (s.name.toLowerCase() === lower) return s.id;
    }
  }
  // Otherwise slugify
  return lower.replace(/[^a-z0-9]/g, "").slice(0, 12) || "ex" + Date.now();
}

function openPickerModal() {
  document.getElementById("picker-search").value = "";
  renderPicker("");
  document.getElementById("picker-modal").classList.add("show");
}

function closePickerModal() {
  document.getElementById("picker-modal").classList.remove("show");
}

function renderPicker(searchText) {
  const search = (searchText || "").toLowerCase().trim();
  const list = document.getElementById("picker-list");
  let html = "";

  for (const [category, exercises] of Object.entries(EXERCISE_LIBRARY)) {
    const filtered = exercises.filter(
      (ex) =>
        !search ||
        ex.name.toLowerCase().includes(search) ||
        (ex.muscle || "").toLowerCase().includes(search) ||
        category.toLowerCase().includes(search),
    );
    if (filtered.length === 0) continue;

    html += `<div class="picker-cat-header">${category}</div>`;
    html += filtered
      .map(
        (ex) => `
      <button class="picker-option" onclick="addExerciseFromLibrary('${ex.id}')">
        <div class="picker-opt-name">${ex.name}</div>
        <div class="picker-opt-meta">${ex.sets}×${ex.reps} · ${ex.muscle}</div>
      </button>
    `,
      )
      .join("");
  }

  if (!html) {
    html = `<div style="text-align:center;padding:30px 0;color:var(--text-muted);font-size:14px">No exercises match "${esc(searchText)}"</div>`;
  }
  list.innerHTML = html;
}

function addExerciseFromLibrary(exId) {
  const def = findExerciseDef(exId);
  if (!def) return;
  tempWorkouts[activeTplIdx].exercises.push({
    id: def.id,
    name: def.name,
    sets: def.sets,
    reps: def.reps,
    muscle: def.muscle,
    notes: def.notes,
  });
  closePickerModal();
  renderTemplateModal();
}

// Legacy alias — kept in case anything still calls it
function addExerciseToTemplate() {
  openPickerModal();
}

function moveExercise(idx, dir) {
  const arr = tempWorkouts[activeTplIdx].exercises;
  const newIdx = idx + dir;
  if (newIdx < 0 || newIdx >= arr.length) return;
  [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
  renderTemplateModal();
}

function deleteExercise(idx) {
  if (!confirm("Delete this exercise from the template?")) return;
  tempWorkouts[activeTplIdx].exercises.splice(idx, 1);
  renderTemplateModal();
}

function addTemplate() {
  // Find next available letter ID
  const usedIds = tempWorkouts.map((w) => w.id);
  const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const newId = letters.find((l) => !usedIds.includes(l)) || "W" + Date.now();
  tempWorkouts.push({
    id: newId,
    name: "Workout " + newId,
    exercises: [],
  });
  activeTplIdx = tempWorkouts.length - 1;
  renderTemplateModal();
}

function deleteTemplate() {
  if (tempWorkouts.length <= 1) {
    alert("You need at least one workout template.");
    return;
  }
  if (!confirm("Delete this entire workout template?")) return;
  tempWorkouts.splice(activeTplIdx, 1);
  activeTplIdx = Math.min(activeTplIdx, tempWorkouts.length - 1);
  renderTemplateModal();
}

function saveTemplates() {
  // Regenerate IDs from names for new exercises so substitutes/PRs match up
  tempWorkouts.forEach((w) => {
    w.exercises.forEach((ex) => {
      if (ex.id && ex.id.startsWith("new")) {
        ex.id = generateExerciseId(ex.name);
      }
    });
  });

  if (
    tempWorkouts.some(
      (w) =>
        !w.name.trim() ||
        !w.exercises.length ||
        w.exercises.some(
          (e) =>
            !(
              e.sets >= 1 &&
              e.sets <= 100 &&
              e.reps > 0 &&
              (e.rest ?? 60) >= 0
            ),
        ),
    )
  )
    return alert(
      "Each workout needs a name and exercises with 1–100 sets, positive reps and nonnegative rest.",
    );
  const last = getWorkouts()[appData.lastWorkoutIndex]?.id;
  appData.lastWorkoutIndex = tempWorkouts.findIndex((w) => w.id === last);
  appData.workouts = tempWorkouts;

  // Clean up schedule entries pointing to deleted workouts
  const validIds = new Set(tempWorkouts.map((w) => w.id));
  Object.keys(appData.schedule || {}).forEach((dow) => {
    if (!validIds.has(appData.schedule[dow])) delete appData.schedule[dow];
  });

  saveData(appData);
  closeTemplateModal();
  renderHome();
}

function resetTemplates() {
  if (
    !confirm(
      "Reset schedule and all templates to the default Starting Strength program? Your session history will not be affected.",
    )
  )
    return;
  appData.workouts = null;
  appData.schedule = { 1: "A", 3: "B", 5: "A" };
  appData.lastWorkoutIndex = -1;
  saveData(appData);
  closeTemplateModal();
  renderHome();
}

// ════════════════════════════════════════════════
// SCHEDULE
// ════════════════════════════════════════════════
let tempSchedule = {};

function openScheduleModal() {
  tempSchedule = JSON.parse(JSON.stringify(appData.schedule || {}));
  renderScheduleModal();
  document.getElementById("schedule-modal").classList.add("show");
}

function closeScheduleModal() {
  document.getElementById("schedule-modal").classList.remove("show");
}

function renderScheduleModal() {
  const dayNames = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const grid = document.getElementById("sched-day-grid");
  grid.innerHTML = dayNames
    .map((name, i) => {
      const on = tempSchedule[i] !== undefined;
      return `<button class="sched-day ${on ? "on" : ""}" onclick="toggleSchedDay(${i})">
      <div class="sd-name">${name}</div>
      <div class="sd-wk">${on ? tempSchedule[i] || "A" : "–"}</div>
    </button>`;
    })
    .join("");

  const assignList = document.getElementById("workout-assign-list");
  const activeDays = Object.keys(tempSchedule).map(Number).sort();
  if (!activeDays.length) {
    assignList.innerHTML = `<div style="color:var(--text-muted);font-size:13px">Tap days above to add them.</div>`;
    return;
  }
  const dayNamesLong = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  assignList.innerHTML = activeDays
    .map((dow) => {
      const opts = getWorkouts()
        .map(
          (w) =>
            `<option value="${w.id}" ${tempSchedule[dow] === w.id ? "selected" : ""}>${esc(w.name)}</option>`,
        )
        .join("");
      return `<div class="assign-row">
      <div class="assign-day-name">${dayNamesLong[dow]}</div>
      <select aria-label="${dayNamesLong[dow]}" class="assign-select" onchange="assignWorkout(${dow}, this.value)">${opts}</select>
    </div>`;
    })
    .join("");
}

function toggleSchedDay(dow) {
  if (tempSchedule[dow] !== undefined) {
    delete tempSchedule[dow];
  } else {
    // auto-assign next workout in sequence
    const assigned = Object.values(tempSchedule);
    const lastIdx = assigned.length
      ? getWorkouts().findIndex((w) => w.id === assigned[assigned.length - 1])
      : -1;
    const nextIdx = (lastIdx + 1) % getWorkouts().length;
    tempSchedule[dow] = getWorkouts()[nextIdx].id;
  }
  renderScheduleModal();
}

function assignWorkout(dow, workoutId) {
  tempSchedule[dow] = workoutId;
}

function saveSchedule() {
  appData.schedule = tempSchedule;
  saveData(appData);
  closeScheduleModal();
  renderHome();
}

// ════════════════════════════════════════════════
// HOME
// ════════════════════════════════════════════════
const realToday = new Date();
realToday.setHours(0, 0, 0, 0);
let viewDate = new Date(realToday); // currently viewed date

function shiftWeek(dir) {
  viewDate.setDate(viewDate.getDate() + dir * 7);
  renderHome();
}

function selectDay(dateStr) {
  viewDate = new Date(dateStr + "T12:00:00");
  renderHome();
}

function goToday() {
  viewDate = new Date(realToday);
  renderHome();
}

// Optional snapshots leave the active template and schedule keys usable by older builds.
function saveProgram() {
  const name = prompt("Name this program")?.trim();
  if (!name) return;
  const copy = structuredClone({
    name,
    workouts: getWorkouts(),
    schedule: appData.schedule,
  });
  appData.programCopies = [...(appData.programCopies || []), copy];
  saveData(appData);
  renderHome();
}
function loadProgram(i) {
  if (
    !confirm(
      "Replace current templates and schedule? Save a copy first to keep any changes.",
    )
  )
    return;
  const { workouts, schedule } = structuredClone(appData.programCopies[i]);
  Object.assign(appData, { workouts, schedule, lastWorkoutIndex: -1 });
  saveData(appData);
  renderHome();
}
function deleteProgram(i) {
  if (
    !confirm("Delete this saved copy? Current templates and history will stay.")
  )
    return;
  appData.programCopies.splice(i, 1);
  saveData(appData);
  renderHome();
}
