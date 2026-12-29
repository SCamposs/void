# VOID desktop review · 2026-12-12

## Integration on `a6e03a2`

This integration keeps the companion shipped on main. The earlier Projects work lives on a separate branch. Its navigation, project links and backup scenarios are excluded from this change. The original measurements and VM results below refer to the earlier checkout.

Lint, type checking, production build, 201 Vitest cases, 65 Python tests, 19 Library Rust tests and 3 desktop Rust tests passed. The final build has a 471.26 kB entry and a 578.47 kB deferred Orbit chunk. The Vite size warning and Browserslist notice remain. All 61 Playwright cases passed. After correcting the search placeholder encoding, all 15 focused Library, embedded Mind and visual checks passed again.

## Original audit scope

Reviewed on Windows from local base `d71ec16`. The scope includes the desktop shell, Projects, Library, Mind Mini, Typing, Stacker, Orbit, settings and update surfaces. The Python suite covers the separate CLI. All test data was local or synthetic.

## Findings and changes

| Area | Reproduction and impact | Change |
| --- | --- | --- |
| Orbit | Leave Orbit while a microphone request is pending. A late grant could leave a live stream without an owner. Initialization errors could also leak tracks. | Invalidate requests on stop, release late streams and clean up partially initialized audio. Unit tests simulate both paths. |
| Settings | Import a multi-key backup that exceeds quota after the first write. Earlier values were already replaced. | Record old values, undo successful writes in reverse on failure, and report if rollback itself fails. Apply the same protection to reset. |
| Local storage | A shared origin could include standalone Mind keys in export or reset through the broad legacy prefix. | Exclude the standalone namespace from export, import and reset. Keep existing project backup boundaries. |
| Module search | Close Ctrl+K via shortcut or selection and reopen. Old filters remained. Long results also scrolled the search field away. | Extract the palette and shared destinations. Clear on close, trim queries, keep the input visible and support arrows, Tab and Enter. |
| Small windows | The Home header and row spacing crowded the module list. | Reduce vertical space below 681 px and allow an overflowing sidebar to scroll. Keep the existing fonts, mark, focus and motion conventions. |

## Load cost

Production entry JavaScript decreased from 517.56 to 422.14 kB, or 169.49 to 139.90 kB gzip. Typing and Stacker now load on demand. Orbit still produces a 578.43 kB deferred chunk. Vite reports a size warning and an outdated Browserslist database. The comparison measures file sizes only. First-open latency, GPU performance and frame pacing were not benchmarked.

## Verification boundaries

The browser suites exercise project membership and restore recovery, Library references and notes, Mind Mini drafts and offline errors, Typing timers and input, Stacker controls and feedback, Orbit settings, reduced motion and keyboard navigation. Rust tests exercise Library and desktop code. The browser runs use controlled fixtures where native bridges are required. The browser pass excluded microphone permissions, installed WebView sessions, installers, release publication and live updater installation. Storage rollback handles synchronous write failures and cannot guarantee recovery from process termination between writes.

## Checks run

- Production build, TypeScript compilation, lint, 173 Vitest cases and all 24 Playwright scenarios passed.
- The Mind Mini interruption test previously relied on a 300 ms delay. A slow run completed the response before the test left Mini. The fixture now holds the health request until Home is visible and still checks the stopped status, preserved question and absent generation indicator.
- The Python suite passed 65 tests with the source directory on the import path. Rust passed 21 Library tests and 3 desktop tests.


## Windows 11 installed validation

PowerShell Direct ran the unsigned debug NSIS package with production frontend assets on an offline Hyper-V guest. SHA-256 matched across the transfer. WebView2 ran on a non-interactive desktop at 96 DPI. The checks used 1280×800 and 720×560 client areas and a maximized 1024×768 desktop.

Closing the final window left the process alive in this environment. The Windows handler now posts a quit message after shutdown requests with no explicit exit code and no remaining webview window. Explicit restarts retain their existing path. After the fix, the process exited on close, reopened with stored data and exited again. This validates the observed non-interactive case. Interactive desktop behavior at other display scales and signed updates remain untested.

The installed app created a project and a SQLite note, read the note after navigation and relaunch, and received a synthetic stream in Mind Mini. The pass also opened Typing, Stacker, Orbit and Settings. No microphone, live inference or GPU benchmark was involved.

Notes displayed a document loading label. List and reader requests now track loading independently. A browser regression test holds the note request open until the correct status is visible. All five focused Library, project and backup scenarios passed along with three desktop Rust tests.

The final installer pass checked the close button at its center with elementFromPoint and exercised maximize, restore and minimize by pointer coordinates inside WebView2. Win32 confirmed the window states. The close action used DOM activation and the harness checked process exit twice.
