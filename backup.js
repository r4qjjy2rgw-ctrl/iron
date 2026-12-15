function logBodyWeight() {
  const val = parseFloat(document.getElementById("weight-input").value);
  if (!val) return;
  appData.bodyWeight.push({ date: localDate(), weight: val });
  saveData(appData);
  document.getElementById("weight-input").value = "";
  renderWeightHistory();
}

function exportData() {
  const data = JSON.stringify(appData, null, 2);
  const date = localDate();
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `iron-backup-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
  const status = document.getElementById("backup-status");
  if (status) {
    status.textContent = `✓ Exported iron-backup-${date}.json`;
    status.style.color = "var(--green)";
  }
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      // Validate it looks like iron data
      if (!imported.sessions || !imported.prs)
        throw new Error("Invalid backup file");
      validateBackup(imported);
      if (
        !confirm(
          "Replace saved data with " +
            imported.sessions.length +
            " sessions? Export your current data first to keep a copy.",
        )
      )
        return;
      saveData(imported);
      appData = loadData();
      const status = document.getElementById("backup-status");
      if (status) {
        status.textContent = `✓ Restored ${imported.sessions.length} sessions`;
        status.style.color = "var(--green)";
      }
      renderWeightHistory();
      renderHome();
    } catch (err) {
      const status = document.getElementById("backup-status");
      if (status) {
        status.textContent = "✗ Invalid backup file";
        status.style.color = "var(--red)";
      }
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function renderWeightHistory() {
  const list = document.getElementById("weight-history-list");
  const entries = [...appData.bodyWeight].reverse().slice(0, 6);
  if (!entries.length) {
    list.innerHTML = "";
    return;
  }
  list.innerHTML = entries
    .map((e) => {
      const d = new Date(e.date + "T12:00:00");
      return `<div class="weight-entry">
      <div class="weight-entry-date">${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
      <div class="weight-entry-val">${e.weight} <span style="font-size:13px;color:var(--text-muted)">lbs</span></div>
    </div>`;
    })
    .join("");
}
function validateBackup(d) {
  if (d.programCopies !== undefined) {
    if (!Array.isArray(d.programCopies)) throw Error("Invalid programs");
    for (const p of d.programCopies) {
      if (
        typeof p.name !== "string" ||
        !Array.isArray(p.workouts) ||
        !p.schedule
      )
        throw Error("Invalid program");
      validateBackup({
        workouts: p.workouts,
        schedule: p.schedule,
        prs: {},
        sessions: [],
      });
    }
  }
  const num = (n) => Number.isFinite(n) && n >= 0;
  const exercise = (e) =>
    typeof e.id === "string" && typeof e.name === "string";
  if (
    (d.bodyWeight !== undefined && !Array.isArray(d.bodyWeight)) ||
    (d.schedule !== undefined &&
      (!d.schedule ||
        typeof d.schedule !== "object" ||
        Array.isArray(d.schedule))) ||
    (d.lastWorkoutIndex !== undefined &&
      !Number.isInteger(d.lastWorkoutIndex)) ||
    typeof d.prs !== "object" ||
    Array.isArray(d.prs) ||
    !Object.values(d.prs).every(num) ||
    !Array.isArray(d.sessions) ||
    !d.sessions.every(
      (s) =>
        typeof s.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(s.date) &&
        Number.isFinite(Date.parse(s.date)) &&
        num(s.volume ?? 0) &&
        num(s.durationMin ?? 0) &&
        Array.isArray(s.exercises) &&
        s.exercises.every(
          (e) =>
            exercise(e) &&
            Array.isArray(e.sets) &&
            e.sets.every(
              (a) => num(a.weight ?? 0) && num(a.reps) && num(a.setNum ?? 0),
            ),
        ),
    ) ||
    (d.workouts &&
      !d.workouts.every(
        (w) =>
          /^[\w-]+$/.test(w.id) &&
          typeof w.name === "string" &&
          w.exercises.every(
            (e) =>
              exercise(e) &&
              Number.isInteger(e.sets) &&
              e.sets >= 0 &&
              e.sets <= 1000 &&
              num(e.reps) &&
              num(e.rest ?? 60),
          ),
      )) ||
    (d.bodyWeight && !d.bodyWeight.every((b) => num(b.weight))) ||
    (d.schedule &&
      Object.entries(d.schedule).some(
        ([k, v]) => !/^[0-6]$/.test(k) || !/^[-\w]+$/.test(v),
      ))
  )
    throw Error("Invalid data");
}
