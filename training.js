const LAT_PULLDOWN = {
  id: "pulldown",
  name: "Lat Pulldown",
  sets: 3,
  reps: 10,
  muscle: "Back",
  notes: "Wide grip, pull to upper chest, lean back slightly",
};

const BEGINNER_PROGRAM = {
  name: "Starting Strength 3×5",
  daysPerWeek: 3,
  schedule: [1, 3, 5], // Mon, Wed, Fri (0=Sun)
  workouts: [
    {
      id: "A",
      name: "Workout A",
      exercises: [
        {
          id: "squat",
          name: "Back Squat",
          sets: 3,
          reps: 5,
          muscle: "Legs",
          notes: "Drive knees out, chest up",
        },
        {
          id: "bench",
          name: "Bench Press",
          sets: 3,
          reps: 5,
          muscle: "Chest",
          notes: "Touch chest, full lockout",
        },
        {
          id: "row",
          name: "Dumbbell Row",
          sets: 3,
          reps: 8,
          muscle: "Back",
          notes: "Brace on bench, pull elbow to hip — each side",
        },
        { ...LAT_PULLDOWN },
        {
          id: "curl",
          name: "Dumbbell Curl",
          sets: 3,
          reps: 10,
          muscle: "Biceps",
          notes: "Full range, no swinging — slow on the way down",
        },
      ],
    },
    {
      id: "B",
      name: "Workout B",
      exercises: [
        {
          id: "squat",
          name: "Back Squat",
          sets: 3,
          reps: 5,
          muscle: "Legs",
          notes: "Same as A — squat every session",
        },
        {
          id: "ohp",
          name: "Overhead Press",
          sets: 3,
          reps: 5,
          muscle: "Shoulders",
          notes: "Bar path straight up, squeeze glutes",
        },
        {
          id: "dl",
          name: "Deadlift",
          sets: 1,
          reps: 5,
          muscle: "Back/Legs",
          notes: "Single working set — it's enough",
        },
        { ...LAT_PULLDOWN },
        {
          id: "tric",
          name: "Tricep Pushdown",
          sets: 3,
          reps: 12,
          muscle: "Triceps",
          notes: "Cable or band — elbows pinned to sides, full extension",
        },
      ],
    },
  ],
};

// Exercise substitutes — keyed by primary exercise id
const SUBSTITUTES = {
  squat: [
    { id: "squat", name: "Back Squat", notes: "Drive knees out, chest up" },
    {
      id: "legpress",
      name: "Leg Press",
      notes: "Feet shoulder-width, full range — don't lock knees",
    },
    {
      id: "goblet",
      name: "Goblet Squat",
      notes: "Dumbbell at chest, elbows inside knees",
    },
    {
      id: "hacksquat",
      name: "Hack Squat",
      notes: "Machine — same depth cues as barbell squat",
    },
  ],
  bench: [
    { id: "bench", name: "Bench Press", notes: "Touch chest, full lockout" },
    {
      id: "dbbench",
      name: "Dumbbell Press",
      notes: "Neutral or pronated grip, controlled descent",
    },
    {
      id: "machpress",
      name: "Machine Chest Press",
      notes: "Set seat so handles align with mid-chest",
    },
  ],
  row: [
    {
      id: "row",
      name: "Dumbbell Row",
      notes: "Brace on bench, pull elbow to hip — each side",
    },
    {
      id: "cablerow",
      name: "Cable Row",
      notes: "Neutral grip, pull to lower chest, squeeze",
    },
    {
      id: "machrow",
      name: "Machine Row",
      notes: "Chest pad, pull handles to sides",
    },
  ],
  pulldown: [
    {
      id: "pulldown",
      name: "Lat Pulldown",
      notes: "Wide grip, pull to upper chest, lean back slightly",
    },
    {
      id: "pullup",
      name: "Pull-ups",
      notes: "Bodyweight — assisted if needed, full hang at bottom",
    },
    {
      id: "machpd",
      name: "Machine Pulldown",
      notes: "Set seat so arms reach full extension at top",
    },
  ],
  ohp: [
    {
      id: "ohp",
      name: "Overhead Press",
      notes: "Bar path straight up, squeeze glutes",
    },
    {
      id: "dbohp",
      name: "DB Shoulder Press",
      notes: "Dumbbells at ear level, press straight up",
    },
    {
      id: "machohp",
      name: "Machine Shoulder Press",
      notes: "Adjust seat so handles are at shoulder height",
    },
  ],
  dl: [
    { id: "dl", name: "Deadlift", notes: "Single working set — it's enough" },
    {
      id: "rdl",
      name: "Romanian Deadlift",
      notes: "Soft knee, hinge at hips, bar stays close",
    },
    {
      id: "trapbar",
      name: "Trap Bar Deadlift",
      notes: "Neutral grip, stand tall at top",
    },
  ],
  curl: [
    {
      id: "curl",
      name: "Dumbbell Curl",
      notes: "Full range, no swinging — slow on the way down",
    },
    {
      id: "barcurl",
      name: "Barbell Curl",
      notes: "Elbows pinned to sides, squeeze at top",
    },
    {
      id: "hamcurl",
      name: "Hammer Curl",
      notes: "Neutral grip, great for brachialis",
    },
  ],
  tric: [
    {
      id: "tric",
      name: "Tricep Pushdown",
      notes: "Cable or band — elbows pinned to sides, full extension",
    },
    {
      id: "skullcrusher",
      name: "Skull Crusher",
      notes: "Bar to forehead, elbows straight up",
    },
    {
      id: "dbtric",
      name: "DB Tricep Extension",
      notes: "One dumbbell overhead, lower behind head",
    },
  ],
};

// Get the canonical/primary id for any variation id
function getPrimaryId(varId) {
  for (const [primary, subs] of Object.entries(SUBSTITUTES)) {
    if (subs.some((s) => s.id === varId)) return primary;
  }
  return varId;
}

// Get sub definition by id
function getSubDef(primaryId, varId) {
  const subs = SUBSTITUTES[primaryId] || [];
  return subs.find((s) => s.id === varId) || subs[0];
}

// ─────────────────────────────────────────────────────────────────────────────
// EXERCISE LIBRARY — categorized for the template editor
// Each entry: id, name, category, sets, reps, muscle, notes
// ─────────────────────────────────────────────────────────────────────────────
const EXERCISE_LIBRARY = {
  "Push (Horizontal)": [
    {
      id: "bench",
      name: "Bench Press",
      sets: 3,
      reps: 5,
      muscle: "Chest",
      notes: "Touch chest, full lockout",
    },
    {
      id: "dbbench",
      name: "Dumbbell Press",
      sets: 3,
      reps: 8,
      muscle: "Chest",
      notes: "Neutral or pronated grip, controlled descent",
    },
    {
      id: "incdb",
      name: "Incline DB Press",
      sets: 3,
      reps: 8,
      muscle: "Chest",
      notes: "Bench at 30-45° incline",
    },
    {
      id: "machpress",
      name: "Machine Chest Press",
      sets: 3,
      reps: 10,
      muscle: "Chest",
      notes: "Set seat so handles align with mid-chest",
    },
    {
      id: "pushup",
      name: "Push-ups",
      sets: 3,
      reps: 10,
      muscle: "Chest",
      notes: "Body straight, full range",
    },
  ],
  "Push (Vertical)": [
    {
      id: "ohp",
      name: "Overhead Press",
      sets: 3,
      reps: 5,
      muscle: "Shoulders",
      notes: "Bar path straight up, squeeze glutes",
    },
    {
      id: "dbohp",
      name: "DB Shoulder Press",
      sets: 3,
      reps: 8,
      muscle: "Shoulders",
      notes: "Dumbbells at ear level, press straight up",
    },
    {
      id: "machohp",
      name: "Machine Shoulder Press",
      sets: 3,
      reps: 10,
      muscle: "Shoulders",
      notes: "Seat handles at shoulder height",
    },
    {
      id: "lateral",
      name: "Lateral Raise",
      sets: 3,
      reps: 12,
      muscle: "Shoulders",
      notes: "Light weight, slight elbow bend, raise to parallel",
    },
  ],
  "Pull (Horizontal)": [
    {
      id: "row",
      name: "Dumbbell Row",
      sets: 3,
      reps: 8,
      muscle: "Back",
      notes: "Brace on bench, pull elbow to hip — each side",
    },
    {
      id: "cablerow",
      name: "Cable Row",
      sets: 3,
      reps: 10,
      muscle: "Back",
      notes: "Neutral grip, pull to lower chest, squeeze",
    },
    {
      id: "machrow",
      name: "Machine Row",
      sets: 3,
      reps: 10,
      muscle: "Back",
      notes: "Chest pad, pull handles to sides",
    },
    {
      id: "facepull",
      name: "Face Pull",
      sets: 3,
      reps: 12,
      muscle: "Back",
      notes: "Cable to face level, elbows high",
    },
  ],
  "Pull (Vertical)": [
    { ...LAT_PULLDOWN },
    {
      id: "pullup",
      name: "Pull-ups",
      sets: 3,
      reps: 8,
      muscle: "Back",
      notes: "Bodyweight — assisted if needed, full hang at bottom",
    },
    {
      id: "machpd",
      name: "Machine Pulldown",
      sets: 3,
      reps: 10,
      muscle: "Back",
      notes: "Set seat so arms reach full extension at top",
    },
  ],
  "Squat (Legs)": [
    {
      id: "squat",
      name: "Back Squat",
      sets: 3,
      reps: 5,
      muscle: "Legs",
      notes: "Drive knees out, chest up",
    },
    {
      id: "frontsq",
      name: "Front Squat",
      sets: 3,
      reps: 5,
      muscle: "Legs",
      notes: "Elbows up, upright torso",
    },
    {
      id: "legpress",
      name: "Leg Press",
      sets: 3,
      reps: 8,
      muscle: "Legs",
      notes: "Feet shoulder-width, full range — don't lock knees",
    },
    {
      id: "goblet",
      name: "Goblet Squat",
      sets: 3,
      reps: 8,
      muscle: "Legs",
      notes: "Dumbbell at chest, elbows inside knees",
    },
    {
      id: "hacksquat",
      name: "Hack Squat",
      sets: 3,
      reps: 8,
      muscle: "Legs",
      notes: "Machine — same depth cues as barbell squat",
    },
    {
      id: "bulgsplit",
      name: "Bulgarian Split Squat",
      sets: 3,
      reps: 8,
      muscle: "Legs",
      notes: "Rear foot elevated, drop straight down",
    },
    {
      id: "legext",
      name: "Leg Extension",
      sets: 3,
      reps: 12,
      muscle: "Quads",
      notes: "Slow controlled, squeeze at top",
    },
  ],
  "Hinge (Legs/Back)": [
    {
      id: "dl",
      name: "Deadlift",
      sets: 1,
      reps: 5,
      muscle: "Back/Legs",
      notes: "Single working set — it's enough",
    },
    {
      id: "rdl",
      name: "Romanian Deadlift",
      sets: 3,
      reps: 8,
      muscle: "Hamstrings",
      notes: "Soft knee, hinge at hips, bar stays close",
    },
    {
      id: "trapbar",
      name: "Trap Bar Deadlift",
      sets: 3,
      reps: 5,
      muscle: "Back/Legs",
      notes: "Neutral grip, stand tall at top",
    },
    {
      id: "hipthrust",
      name: "Hip Thrust",
      sets: 3,
      reps: 10,
      muscle: "Glutes",
      notes: "Upper back on bench, drive hips to ceiling",
    },
    {
      id: "legcurl",
      name: "Leg Curl",
      sets: 3,
      reps: 12,
      muscle: "Hamstrings",
      notes: "Slow eccentric, squeeze at top",
    },
  ],
  Arms: [
    {
      id: "curl",
      name: "Dumbbell Curl",
      sets: 3,
      reps: 10,
      muscle: "Biceps",
      notes: "Full range, no swinging — slow on the way down",
    },
    {
      id: "barcurl",
      name: "Barbell Curl",
      sets: 3,
      reps: 10,
      muscle: "Biceps",
      notes: "Elbows pinned to sides, squeeze at top",
    },
    {
      id: "hamcurl",
      name: "Hammer Curl",
      sets: 3,
      reps: 10,
      muscle: "Biceps",
      notes: "Neutral grip, great for brachialis",
    },
    {
      id: "tric",
      name: "Tricep Pushdown",
      sets: 3,
      reps: 12,
      muscle: "Triceps",
      notes: "Elbows pinned to sides, full extension",
    },
    {
      id: "skullcrusher",
      name: "Skull Crusher",
      sets: 3,
      reps: 10,
      muscle: "Triceps",
      notes: "Bar to forehead, elbows straight up",
    },
    {
      id: "dbtric",
      name: "DB Tricep Extension",
      sets: 3,
      reps: 10,
      muscle: "Triceps",
      notes: "One dumbbell overhead, lower behind head",
    },
  ],
  Core: [
    {
      id: "plank",
      name: "Plank",
      sets: 3,
      reps: 1,
      muscle: "Core",
      notes: "Hold 30-60 sec, body straight",
    },
    {
      id: "hangleg",
      name: "Hanging Leg Raise",
      sets: 3,
      reps: 10,
      muscle: "Core",
      notes: "No swinging, controlled raise to 90°",
    },
    {
      id: "cablecrunch",
      name: "Cable Crunch",
      sets: 3,
      reps: 12,
      muscle: "Core",
      notes: "Round spine, squeeze abs at bottom",
    },
  ],
};

// Map exercise id → category, for balance analysis
function getExerciseCategory(exId) {
  for (const [cat, exes] of Object.entries(EXERCISE_LIBRARY)) {
    if (exes.some((e) => e.id === exId)) return cat;
  }
  return null;
}

function findExerciseDef(exId) {
  for (const exes of Object.values(EXERCISE_LIBRARY)) {
    const found = exes.find((e) => e.id === exId);
    if (found) return found;
  }
  return null;
}

// Analyze a single workout's balance
function analyzeWorkout(workout) {
  const counts = {};
  workout.exercises.forEach((ex) => {
    const cat = getExerciseCategory(ex.id) || "Other";
    counts[cat] = (counts[cat] || 0) + 1;
  });

  const issues = [];
  const exCount = workout.exercises.length;

  if (exCount === 0)
    return {
      counts,
      issues: [{ type: "error", msg: "No exercises in this workout." }],
    };

  const push =
    (counts["Push (Horizontal)"] || 0) + (counts["Push (Vertical)"] || 0);
  const pull =
    (counts["Pull (Horizontal)"] || 0) + (counts["Pull (Vertical)"] || 0);
  const legs =
    (counts["Squat (Legs)"] || 0) + (counts["Hinge (Legs/Back)"] || 0);

  // No legs at all
  if (legs === 0 && exCount >= 2) {
    issues.push({
      type: "warn",
      msg: "No leg exercises. Consider adding a squat or hinge movement.",
    });
  }
  // Push without pull
  if (push >= 2 && pull === 0) {
    issues.push({
      type: "warn",
      msg: `${push} pushing exercises with no pulling — add a row or pulldown for balance.`,
    });
  }
  // Pull without push
  if (pull >= 2 && push === 0) {
    issues.push({
      type: "warn",
      msg: `${pull} pulling exercises with no pushing — add a press for balance.`,
    });
  }
  // Heavy push:pull imbalance
  if (push > 0 && pull > 0 && Math.abs(push - pull) >= 2) {
    issues.push({
      type: "info",
      msg: `Push:Pull is ${push}:${pull} — works for some sessions, but balance across the week.`,
    });
  }
  // Too many exercises
  if (exCount >= 7) {
    issues.push({
      type: "info",
      msg: `${exCount} exercises is a long session — expect 45+ minutes.`,
    });
  }
  // Only accessories, no compounds
  const compounds =
    (counts["Squat (Legs)"] || 0) +
    (counts["Hinge (Legs/Back)"] || 0) +
    (counts["Push (Horizontal)"] || 0) +
    (counts["Push (Vertical)"] || 0) +
    (counts["Pull (Horizontal)"] || 0) +
    (counts["Pull (Vertical)"] || 0);
  const accessories = (counts["Arms"] || 0) + (counts["Core"] || 0);
  if (compounds === 0 && accessories > 0) {
    issues.push({
      type: "warn",
      msg: "No main compound lifts — add at least one squat, hinge, press, or pull.",
    });
  }
  if (compounds > 0 && accessories > compounds * 2) {
    issues.push({
      type: "info",
      msg: "Heavy on accessories vs. main lifts. Prioritize compounds.",
    });
  }

  if (issues.length === 0) {
    issues.push({
      type: "good",
      msg: "Balanced workout — push, pull, and legs covered.",
    });
  }

  return { counts, issues };
}

function loadData() {
  const defaults = {
    sessions: [],
    prs: {},
    bodyWeight: [],
    lastWorkoutIndex: -1,
    schedule: { 1: "A", 3: "B", 5: "A" }, // dow -> workout id
    workouts: null, // null means use BEGINNER_PROGRAM defaults
  };
  const saved = JSON.parse(localStorage.getItem("ironData") || "null");
  if (!saved) return defaults;
  if (!saved.schedule) saved.schedule = defaults.schedule;
  if (saved.workouts === undefined) saved.workouts = null;
  return { ...defaults, ...saved };
}

// Source of truth for current workout templates
function getWorkouts() {
  return appData.workouts && appData.workouts.length
    ? appData.workouts
    : BEGINNER_PROGRAM.workouts;
}

function getWorkoutById(id) {
  return getWorkouts().find((w) => w.id === id);
}
function localDate(d = new Date()) {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function saveData(d) {
  localStorage.setItem("ironData", JSON.stringify(d));
}

let appData = loadData();
function getNextWorkout() {
  const wks = getWorkouts();
  const idx = (appData.lastWorkoutIndex + 1) % wks.length;
  return wks[idx];
}

function getPrevPerformance(varId) {
  // Match by exact variation id (e.g. legpress, not squat)
  for (let i = appData.sessions.length - 1; i >= 0; i--) {
    const s = appData.sessions[i];
    const ex =
      s.exercises &&
      s.exercises.find(
        (e) => e.actualId === varId || (!e.actualId && e.id === varId),
      );
    if (ex && ex.sets && ex.sets.length > 0) {
      const logged = ex.sets.filter((st) => st.logged);
      if (logged.length > 0) return logged[logged.length - 1];
    }
  }
  return null;
}

// ════════════════════════════════════════════════
// WEIGHT RECOMMENDATION
// ════════════════════════════════════════════════

// Accessory lifts — carry forward same weight, no auto-increment
const ACCESSORY_IDS = new Set([
  "curl",
  "barcurl",
  "hamcurl",
  "tric",
  "skullcrusher",
  "dbtric",
]);

function getPrevFullSession(varId) {
  // Return the full exercise record from the last session that logged this variation
  for (let i = appData.sessions.length - 1; i >= 0; i--) {
    const s = appData.sessions[i];
    const ex =
      s.exercises &&
      s.exercises.find(
        (e) => e.actualId === varId || (!e.actualId && e.id === varId),
      );
    if (ex && ex.sets && ex.sets.filter((st) => st.logged).length > 0)
      return ex;
  }
  return null;
}

function getRecommendedWeight(ex) {
  const varId = ex.actualId || ex.id;
  const primaryId = ex.primaryId || ex.id;
  const prevEx = getPrevFullSession(varId);
  if (!prevEx) return null; // no history

  const loggedSets = prevEx.sets.filter((s) => s.logged);
  if (!loggedSets.length) return null;

  // For accessories, just carry forward — no increment
  if (ACCESSORY_IDS.has(primaryId)) {
    return {
      weight: loggedSets[loggedSets.length - 1].weight,
      delta: 0,
      reason: "Same as last session",
    };
  }

  // Check if all sets hit the target reps
  const targetReps = ex.reps;
  const allComplete = loggedSets.every((s) => s.reps >= targetReps);
  const increment = primaryId === "dl" ? 10 : 5;

  const lastWeight = loggedSets[loggedSets.length - 1].weight;

  if (allComplete) {
    return {
      weight: lastWeight + increment,
      delta: +increment,
      reason: `Hit all reps last time — add ${increment}lb`,
    };
  } else {
    return {
      weight: lastWeight,
      delta: 0,
      reason: "Missed reps last session — repeat weight",
    };
  }
}

// ── PLATE CALCULATOR ──────────────────────────────────────────────────────────
const BAR_WEIGHT = 45;
const PLATE_SIZES = [45, 35, 25, 10, 5, 2.5];
const PLATE_CLASSES = {
  45: "p45",
  35: "p35",
  25: "p25",
  10: "p10",
  5: "p5",
  2.5: "p2",
};

function calcPlates(totalWeight) {
  // Returns array of plate weights needed per side
  let remaining = (totalWeight - BAR_WEIGHT) / 2;
  if (remaining < 0) return null; // below bar weight
  const plates = [];
  for (const p of PLATE_SIZES) {
    while (remaining >= p - 0.01) {
      plates.push(p);
      remaining -= p;
      remaining = Math.round(remaining * 100) / 100;
    }
  }
  return plates;
}

function renderPlateCalc(weight, containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (weight <= 0) {
    el.innerHTML = "";
    return;
  }

  // Only show for barbell exercises (not dumbbell/machine/legpress)
  const ex = activeWorkout.exercises[activeExIdx];
  const varId = ex.actualId || ex.id;
  const dbMachineIds = new Set([
    "row",
    "legpress",
    "goblet",
    "hacksquat",
    "dbbench",
    "machpress",
    "cablerow",
    "machrow",
    "dbohp",
    "machohp",
    "curl",
    "barcurl",
    "hamcurl",
    "tric",
    "skullcrusher",
    "dbtric",
    "rdl",
  ]);
  if (dbMachineIds.has(varId)) {
    el.innerHTML = "";
    return;
  }

  const plates = calcPlates(weight);
  if (!plates) {
    el.innerHTML = `<div class="plate-note">Below bar weight (${BAR_WEIGHT}lb)</div>`;
    return;
  }

  const chips = plates
    .map((p) => `<div class="plate-chip ${PLATE_CLASSES[p] || ""}">${p}</div>`)
    .join("");

  const totalCheck = BAR_WEIGHT + plates.reduce((a, p) => a + p, 0) * 2;

  el.innerHTML = `
    <div class="plate-calc-wrap">
      <div class="plate-calc-header" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none'">
        <div class="plate-calc-title">Plate Setup · ${weight}lb total</div>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><polyline points="6,9 12,15 18,9"/></svg>
      </div>
      <div class="plate-calc-body">
        <div class="plate-note" style="margin-bottom:6px">Each side of bar:</div>
        <div class="plate-row">${chips || '<div class="plate-note">Just the bar</div>'}</div>
        <div class="plate-note">Bar (${BAR_WEIGHT}lb) + ${plates.reduce((a, p) => a + p, 0) * 2}lb plates = ${totalCheck}lb total</div>
      </div>
    </div>`;
}
