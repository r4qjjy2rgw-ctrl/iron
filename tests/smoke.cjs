const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(2500);
    let errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e);
    });
    p.on("dialog", (d) => {
      console.log(d.message());
      d.accept(d.type() === "prompt" ? "Strength cycle" : undefined);
    });
    const click = (t) => p.getByText(t, { exact: true }).first().click();
    const url = "http://127.0.0.1:8765/";
    await p.route("**/legacy", (r) =>
      r.fulfill({
        body: require("node:child_process").execFileSync("git", [
          "show",
          "d9b0b70:index.html",
        ]),
        contentType: "text/html",
      }),
    );
    await p.route("https://**", (r) => r.abort());
    await p.goto(url + "legacy");
    await p.evaluate(() => {
      startWorkout("A");
      updateSetVal(0, "weight", 125);
      logSet(0);
      finishWorkout();
      startWorkout("B");
    });
    const saved = await p.evaluate(() => localStorage.ironData);
    await p.goto(url);
    assert.equal(await p.evaluate(() => localStorage.ironData), saved);
    const size = async (name) => {
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [844, 390],
        [1024, 768],
        [1440, 920],
      ]) {
        await p.setViewportSize({ width, height });
        await p.waitForTimeout(100);
        const bad = await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              "body,main,#page,#workout-active,#exercise-area,nav,footer,.modal-sheet",
            ),
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.id || e.tagName),
        );
        assert.deepEqual(bad, [], name + width + bad);
        if (process.env.SCREENSHOTS && (width === 390 || width === 844))
          await p.screenshot({ path: "/tmp/" + name + width + ".png" });
      }
      await p.setViewportSize({ width: 390, height: 844 });
    };
    await size("active");
    await p.fill('[aria-label="Set 1 weight"]', "147.5");
    await p.fill('[aria-label="Set 1 reps"]', "6");
    await p.reload();
    assert.equal(await p.inputValue('[aria-label="Set 1 weight"]'), "147.5");
    await click("Log set 1");
    await click("Skip rest");
    await click("+ Add set");
    await click("Finish");
    await click("Save & Finish");
    await click("Close");
    await size("home");
    await p.click(".hero button");
    await click("Swap");
    await p.click("#swap-options-list button:nth-child(2)");
    await click("Log set 1");
    await click("Finish");
    await click("Save & Finish");
    await click("Close");
    await click("Workouts");
    await click("Edit");
    await click("Duplicate");
    await p.fill(".tpl-name-input", "Heavy day");
    await p.fill(".tpl-ex-row input >> nth=0", "90");
    await size("editor");
    await click("Save");
    await click("Edit schedule");
    await click("Save Schedule");
    await click("Save copy");
    await click("Load");
    const cdp = await p.context().newCDPSession(p);
    const manifest = await cdp.send("Page.getAppManifest");
    assert.equal(JSON.parse(manifest.data).display, "standalone");
    assert.equal(manifest.errors.length, 0);
    await click("History");
    await p.click(".grid button");
    await click("Close");
    await click("Progress");
    await click("4 weeks");
    await click("Est. 1RM");
    await size("progress");
    await p.click('[aria-label="Settings"]');
    const download = p.waitForEvent("download");
    await p.click('[onclick="exportData()"]');
    const file = await (await download).path();
    const data = JSON.parse(require("fs").readFileSync(file));
    assert.equal(data.sessions[1].exercises[0].sets[0].reps, 6);
    assert.equal(data.workouts[2].exercises[0].rest, 90);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.click('[aria-label="Settings"]');
    await p.setInputFiles("input[type=file]", file);
    await p.waitForSelector('#backup-status:text("Restored")');
    await p.reload();
    assert.deepEqual(
      await p.evaluate(() => JSON.parse(localStorage.ironData)),
      data,
    );
    assert.deepEqual(errors, []);
    console.log("passed");
  } finally {
    await b.close();
  }
})();
