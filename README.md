# IRON

Serve this directory with `python3 -m http.server 8765 --bind 127.0.0.1` and open http://127.0.0.1:8765/. GitHub Pages can serve these files unchanged under /iron/. The app uses no third-party runtime or remote data services.

## Storage and review

The original ironData, ironActive and iron_cover_override keys remain in use. Program copies (programCopies) and per-exercise rest seconds (rest, default 60) are optional. Settings exports ironData, including saved programs. The in-progress session and compact layout preference stay on the device. Export before replacing data or changing browser, installation or origin.

## Regression check

With Chrome and Playwright available to Node and the local server running, run `node tests/smoke.cjs` from this checkout. The test uses a temporary profile and the original Git revision to generate legacy data. Set SCREENSHOTS=1 to write review images to /tmp.

On iPhone, verify Home Screen launch, system bars, safe areas, keyboard dismissal, portrait/landscape rotation, interrupted session restore and usable space on both displays. Test with a separate preview origin and a copy of the backup. The manifest requests standalone display. No offline cache or background timer service is installed.
