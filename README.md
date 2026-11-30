# ALO Stream Tools

An OBS browser overlay and an internal controller for its clock, countdown,
emblem, and scrolling headlines. Both pages connect directly to OBS through
obs-websocket; there is no application server or database.

## Run locally

Use Node.js 24 or newer and pnpm.

```sh
pnpm install
pnpm dev
```

Open the controller at `http://localhost:5173/` and connect to OBS's WebSocket
server (normally `ws://127.0.0.1:4455`). Enable the server in OBS under
**Tools → WebSocket Server Settings**.

Add `http://localhost:5173/overlay.html` as an OBS browser source. Use a 16:9
source size, normally 1920 × 1080. The controller sends the WebSocket password
to OBS browser sources on connection and every ten seconds so newly loaded
sources can connect too. The overlay's local WebSocket URL assumes it runs on
the same machine as OBS.

To preview the overlay in a regular browser, open `/overlay.html` and use its
connection form. Both pages remember the WebSocket URL and password in their
own browser's local storage. The console helpers `obslogin(url, password)` and
`obslogout()` connect or clear those credentials.

## Build and checks

```sh
pnpm build       # Type-check application, configuration, and tests; build dist/
pnpm preview     # Serve the production build locally
pnpm check       # Formatting, linting, regression tests, and production build
pnpm fmt         # Format the project
pnpm lint:fix    # Fix lint issues where possible
```

The production build contains both `index.html` and `overlay.html`. Serve
`dist/` from a static web server; `pnpm preview` is useful for local validation.

Tests use Node's built-in runner and timer mocks, without a separate test
framework. They cover persistence and connection races, retry cancellation,
timeouts, ticker lifecycle and resizing, timer behavior, and validation of
stored state, credentials, and custom events.
Visual behavior and OBS integration still need a manual check.

## Code layout

- `src/controller/`: Mantine controller components and the OBS browser password bridge.
- `src/overlay/`: Overlay visuals, ticker animation, and browser-source integration.
- `src/lib/obs/`: Connection lifecycle, React provider, and console login helpers.
- `src/lib/state/`: One shared overlay state store per page and its React provider.
- `src/lib/overlay.ts`: Shared state, event protocol, and OBS persistence requests.
- `src/lib/timer.ts`, `ticker.ts`: Timer and rotation models, independent of OBS.
- `tests/`: Regression tests, also type-checked by the build.

OBS global persistent data in `alo-stream-tools.overlay-state` is the shared
source of truth. A successful edit is persisted before it is applied locally
and broadcast to other clients. Edits from one controller are queued so rapid
changes in different sections cannot overwrite each other. Failed reads and
writes are shown in the controller rather than treated as missing data.
Headline and timer-duration drafts are cleared only after a successful save.
Each tab keeps its live connection credentials independent from other tabs.

OBS does not provide an atomic compare-and-swap for this slot. Multiple
controllers can follow updates, but simultaneous edits from different
controllers can still overwrite each other. Prefer one active editor.

Countdowns store an absolute deadline, so elapsed time survives reloads and
reconnects. Keep the clocks of machines running controllers and overlays in
sync. Overlay presence and ticker positions are transient broadcasts, separate
from the saved configuration.

The ticker uses the Web Animations API at 110 pixels per second. It waits for
fonts before measuring headlines and starts the next item when the previous
item's tail enters the bar. Changes to the available bar width adjust live
animations without restarting the current headline. Editing the rotation leaves existing items on
screen; restarting clears them and begins from the first headline.

## Manual OBS check after changes

1. Compare the overlay at 1920 × 1080: emblem, clock, border, headline tags,
   gradients, dots, and font widths should retain their appearance.
2. Watch short and long headlines for at least two rotations. Look for gaps,
   overlaps, stuck items, or changes in scrolling speed. Insert and remove
   headlines while they are playing, empty the list, then add a headline again.
3. Toggle clock-only mode repeatedly, including before a slide finishes. Check
   that the bar slides smoothly and that scrolling resumes when it returns.
4. Exercise timer Set, Start, Pause, Resume, Reset, and completion at zero.
   Compare the controller and overlay digits. Reload while the timer is running.
5. Change several controls quickly, then reload both pages. Check that the
   saved settings and headline order are retained.
6. Restart OBS, reload its browser source, and disconnect/reconnect the
   controller. Check automatic reconnection, presence badges, ticker position
   indicators, and recovery without duplicate headlines or connections.
7. Open a second overlay. Both should receive settings and ticker restarts;
   closing one should remove its presence badge within roughly 30 seconds.
8. Check that the current-headline indicator clears when the ticker is hidden
   or its final headline leaves an empty rotation. Switch between clock and
   timer during scrolling and look for spacing changes.
9. Try cancelling an initial connection attempt. If you have two controllers
   using different OBS servers, changing one tab's credentials should not
   change the other tab's password bridge.
