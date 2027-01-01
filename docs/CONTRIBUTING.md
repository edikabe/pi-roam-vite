# Contributing to Vite Dev Server

English · [Français](CONTRIBUTING.fr.md)

## Internal worktrees

For a checkout under `.worktrees/<mission>/`, install dependencies there and select its application folder in the panel. Verify the served revision. When serving the parent project, exclude its own `.worktrees/` directory from both `server.watch.ignored` monitoring and HTTP access (`server.fs.deny`). Scope patterns to that project: a global deny pattern can block an application running inside a worktree. Git ignores do not restrict Vite.

## Install development tools

Use Node.js 26.15.1 or later and the Pi Roam 1.10.0 SDK. This SDK version was not available on the public npm registry during testing. A plain `npm install` may fail with `E404`.

Set `PI_MODULES` to the absolute path of the `node_modules` directory containing `@earendil-works/pi-roam` and Pi’s web libraries. On macOS, look under `~/Library/Application Support/Pi/runtime/` for the active runtime and use its `pi-roam/node_modules` directory. From the repository root:

```sh
: "${PI_MODULES:?Set PI_MODULES to the Pi Roam distribution node_modules directory}"
npm install --no-save --ignore-scripts \
  "$PI_MODULES/@earendil-works/pi-roam" \
  "$PI_MODULES/@earendil-works/elanor-react" \
  "$PI_MODULES/react" "$PI_MODULES/react-dom" \
  "$PI_MODULES/@types/react" "$PI_MODULES/@types/react-dom"
npm run check
npm test
npm run test:page
```

This setup uses the installed SDK without saving machine-specific paths in the manifest. The local npm lockfile is ignored because it may contain those paths. Do not commit the runtime. Integration tests use loopback ports 45872–45876. Run `npm run format` to apply Biome formatting.

## Check chat links in isolation

Set `CHROMIUM_BIN` to an absolute Chrome or Chromium executable path. The browser test uses a disposable Pi, a scripted answer and a temporary Vite app on one available loopback port (5173–5192). Run it without Prism, then with `VITE_PRISM` set to the absolute path of a trusted Prism checkout compatible with your SDK.

```sh
PI_ROAM_BROWSER_TESTS=1 node --import @earendil-works/pi-roam/v1/testing/register --test --test-timeout=90000 test/preview-links.browser.ts
```

## Test in Pi Roam

Add the absolute path of your clone as a local source under **Plugins**. Do not load another copy of `edikabe.vite` at the same time. Apply the changes and reload the Pi page. Reloading the plugin can stop active servers.

Create panels for two test projects. Check both previews and hot updates. Stop one and verify that the other still responds. Test LAN sharing only on a trusted private network. Stop both servers when done.

## Source map

- `src/plugin.ts`, `plugin.json`, `src/contract.ts`: plugin identity, schemas, methods and roles.
- `src/server.ts`: machine permissions, per-panel storage and allowed frame origins.
- `src/discovery.ts`, `src/discovery-server.ts`, `src/detect-project.ts` and `src/panel-suggestion.tsx`: session access, local detection and the single lightning bolt near Send. Check spacing, keyboard navigation, hover, touch and draft preservation.
- `src/scripts.ts`: discover and interpret Vite launch profiles without a shell.
- `src/network.ts`, `src/relay.ts`, `src/share.ts`: LAN interfaces, forwarding and client preview selection.
- `src/vision.ts`, `src/suggestions.ts` and `src/suggestion-ui.tsx`: test with a faux model, including permission checks, no fallback, stale results and preserving drafts.
- `src/preview-bridge.ts`, `src/capture.ts`, `src/annotations.ts`, `src/selection.tsx` and `src/delivery.tsx`: test selection, marks, cancellation, attaching without sending and submitting once on suggestion click. Never send live test messages to a person’s session.
- `src/dashboard.tsx` and `test/dashboard.test.ts`: active servers, per-panel permissions and stale action checks.
- `src/sidebar/` and `test/sidebar*.test.*`: panel selection, live status on visible session links, permissions and personal visibility. Check pinned rows and the mobile drawer when updating Pi Roam.
- `example/`, `src/demo.ts`: verify Alto, per-panel isolation, cleanup on stop and preservation of settings.
- `src/runner.ts`: CLI discovery, port reservations and process lifecycle.
- `src/ui.tsx`, `src/panel.module.css`: shared components and styles.
- `src/links/` and `src/panel-list.ts`: match a link to a readable live server and pass its destination to one Coding area.
- `src/web.tsx`, `src/preview.tsx` and `src/site-frame.tsx`: preview, settings and blocked-frame diagnostics.
- `src/worker.ts`: agent tools.
- `test/runner.test.ts`: integration and regression tests.

For every interface change, update English and French together. Check both languages in Pi Roam, including errors and accessible labels.
