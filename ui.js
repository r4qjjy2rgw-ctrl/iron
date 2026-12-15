const el = (id) => document.getElementById(id);
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const label = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const performed = (e) => e.actualId || e.id;
const title = (e) => esc(e.actualName || e.name);
const sets = (e) => e.sets.filter((s) => s.logged);
const fmt = (s) => (s ? s.weight + " lb × " + s.reps : "—");
const button = (text, action, cls = "") =>
  `<button class="${cls}" onclick="${action}">${text}</button>`;
const icons = [
  "M3 10 12 3 21 10V21H15V14H9V21H3Z",
  "M2 12h20M5 7v10M8 4v16M16 4v16M19 7v10",
  "M3 10a9 9 0 1 1 1 7M3 4v6h6M12 7v6l4 2",
  "M4 20v-6M12 20V9M20 20V4",
];
let screenId = "home";
function switchScreen(id) {
  screenId = id;
  document.querySelector("nav").innerHTML = [
    "Today",
    "Workouts",
    "History",
    "Progress",
  ]
    .map((name, i) => {
      const key = i ? name.toLowerCase() : "home";
      return button(
        `<svg viewBox="0 0 24 24"><path d="${icons[i]}"/></svg>${name}`,
        `switchScreen('${key}')`,
        key === id ? "active" : "",
      );
    })
    .join("");
  if (id === "home") viewDate = new Date();
  renderHome();
  el("page").scrollTop = 0;
}
function renderHome() {
  el("page").innerHTML = {
    home: today,
    workouts: library,
    history: historyList,
    progress: progress,
  }[screenId]();
}
function today() {
  const date = localDate(viewDate),
    now = date === localDate(),
    day = viewDate.getDay();
  let wk = getWorkoutById(appData.schedule[day]),
    status = now ? "Scheduled today" : "Scheduled";
  const finished = appData.sessions
    .map((s, i) =>
      s.date === date
        ? button(
            "✓ " + esc(s.workoutName) + " · " + s.durationMin + " min   ›",
            "showHistoryDetail(" + i + ")",
            "line",
          )
        : "",
    )
    .join("");
  if (finished) {
    wk = getNextWorkout();
    status = "Next in rotation";
  }
  if (!wk) {
    status = "Rest day · Next in rotation";
    for (let i = 1; i <= 7; i++) {
      wk = getWorkoutById(appData.schedule[(day + i) % 7]);
      if (wk) {
        status =
          "Rest day · Next " +
          ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][(day + i) % 7];
        break;
      }
    }
  }
  wk = wk || getNextWorkout();
  const prev = appData.sessions.findLastIndex((s) => s.workoutId === wk.id);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(viewDate);
    d.setDate(d.getDate() - day + i);
    const key = localDate(d);
    return button(
      `${"SMTWTFS"[i]}<b>${d.getDate()}</b><span>${appData.sessions.some((s) => s.date === key) ? "✓" : appData.schedule[i] ? "•" : ""}</span>`,
      `selectDay('${key}')`,
      key === date ? "chosen" : key === localDate() ? "accent" : "",
    );
  }).join("");
  return `<div class="split"><div><div class="line"><h1>${now ? "Today" : viewDate.toLocaleDateString("en-US", { weekday: "long" })}</h1><small>${label(date)}</small></div>
<div class="week"><button aria-label="Previous week" onclick="shiftWeek(-1)">‹</button>${week}<button aria-label="Next week" onclick="shiftWeek(1)">›</button></div>${finished}
<div class="hero"><div class="eyebrow">${status}</div><h2>${esc(wk.name)}</h2><p>${esc([...new Set(wk.exercises.map((e) => e.muscle))].join(" · "))}</p>
${button(now ? "Start workout   →" : "Back to today", now ? "startWorkout(getWorkouts()[" + getWorkouts().indexOf(wk) + "].id)" : "goToday()", "btn-primary")}</div></div>
<div><div class="line"><h3>Exercises</h3><small>${wk.exercises.reduce((n, e) => n + e.sets, 0)} sets</small></div>
${wk.exercises.map((e, i) => button(`<em>${String(i + 1).padStart(2, "0")}</em><div>${title(e)}<small>${getPrevPerformance(e.id) ? "Last " + fmt(getPrevPerformance(e.id)) : esc(e.muscle)}</small></div><b>${e.sets} × ${e.reps}</b>`, `liftHistory(getWorkouts()[${getWorkouts().indexOf(wk)}].exercises[${i}])`, "line lift")).join("")}
${prev >= 0 ? button("Last session · " + label(appData.sessions[prev].date) + "   ›", "showHistoryDetail(" + prev + ")", "line accent") : ""}</div></div>`;
}
function duplicate() {
  const copy = structuredClone(tempWorkouts[activeTplIdx]);
  addTemplate();
  tempWorkouts[activeTplIdx] = {
    ...copy,
    id: tempWorkouts[activeTplIdx].id,
    name: copy.name + " copy",
  };
  renderTemplateModal();
}
function moveWorkout(delta) {
  const i = activeTplIdx;
  tempWorkouts.splice(i + delta, 0, ...tempWorkouts.splice(i, 1));
  switchTplTab(i + delta);
}
function library() {
  return `<h1>Workouts</h1><div class="split"><div><h3>Weekly program</h3>
${button("Edit schedule", "openScheduleModal()", "btn-primary")}
${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d, i) => `<div class="line">${d}<small>${esc(getWorkoutById(appData.schedule[i])?.name || "Rest")}</small></div>`).join("")}
<div class="line"><h3>Saved programs</h3>${button("Save copy", "saveProgram()", "accent")}</div>
${(appData.programCopies || []).map((p, i) => `<div class="line"><div>${esc(p.name)}<small>${p.workouts.length} templates</small></div>${button("Load", "loadProgram(" + i + ")")}${button("Delete", "deleteProgram(" + i + ")", "delete")}</div>`).join("") || "<small>Save the current schedule and templates together.</small>"}</div>
<div><div class="line"><h3>Templates</h3>${button("+ New", "openTemplateModal();addTemplate()", "accent")}</div>
${getWorkouts()
  .map(
    (w, i) =>
      `<article><h2>${esc(w.name)}</h2><p>${w.exercises.map(title).join(" · ")}</p><div class="actions">${button("Edit", "openTemplateModal();switchTplTab(" + i + ")")}${button("Start →", "startWorkout(getWorkouts()[" + i + "].id)", "accent")}</div></article>`,
  )
  .join("")}</div></div>`;
}
function detail(html) {
  el("history-modal-content").innerHTML = html;
  el("history-modal").classList.add("show");
}
function historyList() {
  const days = new Map();
  for (const s of appData.sessions) {
    const d = new Date(s.date + "T12:00:00");
    d.setDate(d.getDate() - d.getDay());
    const k = localDate(d);
    days.set(k, (days.get(k) || 0) + 1);
  }
  const week = new Date();
  week.setDate(week.getDate() - week.getDay());
  const count = days.get(localDate(week)) || 0;
  let streak = 0;
  while (days.get(localDate(week)) >= (streak ? 3 : 1)) {
    streak++;
    week.setDate(week.getDate() - 7);
  }
  return `<h1>History</h1><p>${appData.sessions.length} sessions · ${count} this week · ${streak} week streak</p><div class="grid">${
    appData.sessions
      .map((s, i) =>
        button(
          `<div>${esc(s.workoutName)}<small>${label(s.date)} · ${s.durationMin || 0} min · ${s.volume || 0} lb</small></div>›`,
          "showHistoryDetail(" + i + ")",
          "line",
        ),
      )
      .reverse()
      .join("") || "Saved workouts will appear here."
  }</div>`;
}
function showHistoryDetail(i) {
  const s = appData.sessions[i];
  detail(
    `<h2>${esc(s.workoutName)}</h2><p>${label(s.date)} · ${s.durationMin} min · ${s.volume} lb lifted</p>` +
      s.exercises
        .map((e, j) =>
          !sets(e).length
            ? ""
            : button(
                `<div>${title(e)}${e.actualId && e.actualId !== e.id ? " · substituted" : ""}${sets(
                  e,
                )
                  .map(
                    (a) =>
                      "<small>Set " + a.setNum + "　 " + fmt(a) + "</small>",
                  )
                  .join("")}</div>›`,
                `liftHistory(appData.sessions[${i}].exercises[${j}])`,
                "line",
              ),
        )
        .join(""),
  );
}
function closeHistoryModal() {
  el("history-modal").classList.remove("show");
}
function liftHistory(e) {
  detail(
    "<h2>" +
      title(e) +
      "</h2>" +
      (records(performed(e))
        .reverse()
        .map(
          (r) =>
            `<div class="line"><small>${label(r.date)}</small><div>${r.logged.map(fmt).join("<br>")}</div></div>`,
        )
        .join("") || "<p>No completed sets yet.</p>"),
  );
}
function records(id) {
  return appData.sessions
    .flatMap((s) => {
      const logged = s.exercises
        .filter((e) => performed(e) === id)
        .flatMap(sets);
      if (!logged.length) return [];
      const best = logged.reduce((a, b) =>
        a.weight > b.weight || (a.weight === b.weight && a.reps > b.reps)
          ? a
          : b,
      );
      return [
        {
          date: s.date,
          logged,
          best,
          Weight: best.weight,
          Reps: Math.max(...logged.map((a) => a.reps)),
          Volume: logged.reduce((n, a) => n + a.weight * a.reps, 0),
          "Est. 1RM": Math.round(
            Math.max(
              ...logged.map(
                (a) => a.weight * (a.reps === 1 ? 1 : 1 + a.reps / 30),
              ),
            ),
          ),
        },
      ];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
let lift,
  range = 3,
  metric = "Weight",
  choices;
function progress() {
  choices = [
    ...new Map(
      appData.sessions.flatMap((s) =>
        s.exercises
          .filter((e) => sets(e).length)
          .map((e) => [performed(e), title(e)]),
      ),
    ),
  ];
  if (!choices.some(([id]) => id === lift)) lift = choices[0]?.[0];
  if (!lift)
    return (
      "<h1>Progress</h1><p>Log a set to see records and strength trends here.</p>" +
      personalRecords()
    );
  const since = new Date();
  if (range === 2) since.setMonth(since.getMonth() - 6);
  else since.setDate(since.getDate() - [27, 83, 0, 0][range]);
  const rows = records(lift).filter(
    (r) => range === 3 || r.date >= localDate(since),
  );
  const values = rows.map((r) => r[metric]),
    max = Math.max(...values, 1),
    unit = metric === "Reps" ? " reps" : " lb";
  const points = values.map((v, i) => [
    values.length === 1 ? 150 : 10 + (i * 280) / (values.length - 1),
    110 - (v / max) * 98,
  ]);
  return `<h1>Progress</h1><div class="split"><div><select aria-label="Exercise" onchange="lift=choices[this.value][0];renderHome()">${choices.map(([id, name], i) => `<option value="${i}" ${id === lift ? "selected" : ""}>${name}</option>`).join("")}</select>
<div class="actions">${["4 weeks", "12 weeks", "6 months", "All time"].map((t, i) => button(t, "range=" + i + ";renderHome()", i === range ? "active" : "")).join("")}</div>
<div class="actions">${["Weight", "Reps", "Est. 1RM", "Volume"].map((t) => button(t, `metric='${t}';renderHome()`, metric === t ? "active" : "")).join("")}</div>
${
  rows.length
    ? `<article><small>Latest · ${metric}</small><h2>${values.at(-1)}${unit}</h2><svg viewBox="0 0 300 120" role="img" aria-label="Session trend"><path stroke="#414447" d="M0 110H300M0 60H300M0 10H300"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${points.join(" ")}"/>${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="var(--accent)"/>`).join("")}</svg><div class="line"><small>${label(rows[0].date)}</small><small>${label(rows.at(-1).date)}</small></div></article>
<p>${metric === "Est. 1RM" ? "Epley estimate from the strongest set" : metric === "Volume" ? "Sum of weight × reps" : "Highest " + metric.toLowerCase()} per session</p>`
    : "<p>No sessions in this range.</p>"
}</div>
<div><h3>Best sets · ${metric}</h3>${rows
    .reverse()
    .map(
      (r) =>
        `<div class="line"><div>${fmt(r.best)}<small>${label(r.date)}</small></div>${r[metric]}${unit}</div>`,
    )
    .join("")}${personalRecords()}</div></div>`;
}
function personalRecords() {
  return (
    "<h3>All-time records</h3>" +
    Object.entries(appData.prs)
      .map(
        ([id, v]) =>
          `<div class="line">${choices.find((c) => c[0] === id)?.[1] || esc(findExerciseDef(id)?.name || id)}<b>${v} lb</b></div>`,
      )
      .join("") +
    "<h3>Recent session volume</h3>" +
    appData.sessions
      .slice(-8)
      .reverse()
      .map(
        (s) => `<div class="line">${label(s.date)}<b>${s.volume} lb</b></div>`,
      )
      .join("")
  );
}
const viewport = window.visualViewport;
function sizeApp() {
  if (viewport && viewport.scale === 1) {
    document.documentElement.style.setProperty(
      "--height",
      viewport.height + "px",
    );
    document.documentElement.style.setProperty(
      "--top",
      viewport.offsetTop + "px",
    );
  }
}
viewport?.addEventListener("resize", sizeApp);
viewport?.addEventListener("scroll", sizeApp);
sizeApp();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && localDate(realToday) !== localDate()) {
    realToday.setTime(Date.now());
    goToday();
  }
});
switchScreen("home");
restoreActive();
// Keep keyboard navigation inside the top sheet, including nested exercise pickers.
const layers = [
  el("app"),
  el("workout-active"),
  ...document.querySelectorAll(".modal-overlay"),
];
const watchLayers = new MutationObserver(() => {
  const top =
    layers.findLast((layer) => layer.matches(".open,.show")) || el("app");
  for (const layer of layers) layer.inert = layer !== top;
  if (top.matches(".modal-overlay") && !top.contains(document.activeElement)) {
    const sheet = top.firstElementChild;
    sheet.tabIndex = -1;
    sheet.scrollTop = 0;
    sheet.focus({ preventScroll: true });
  }
});
for (const layer of layers)
  watchLayers.observe(layer, { attributes: true, attributeFilter: ["class"] });
el("app").inert = !!activeWorkout;
document.addEventListener("focusin", (event) => {
  if (event.target.matches("input"))
    setTimeout(() => event.target.scrollIntoView({ block: "nearest" }), 350);
});
