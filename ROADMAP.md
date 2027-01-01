# Vite Dev Server roadmap

## Shipped

- [1.3.0](https://github.com/edikabe/pi-roam-vite/releases/tag/v1.3.0) — Chat shortcut and sidebar status for existing and new Vite panels.
- [1.2.0](https://github.com/edikabe/pi-roam-vite/releases/tag/v1.2.0) — Optional Prism islands and splits for live project links.
- [1.1.0](https://github.com/edikabe/pi-roam-vite/releases/tag/v1.1.0) — Try Alto, add captures to a draft and show QR codes on demand.
- [1.0.0](https://github.com/edikabe/pi-roam-vite/releases/tag/v1.0.0) — Annotate previews, get AI suggestions, manage servers from the dashboard and switch between English and French.
- [0.5.1](https://github.com/edikabe/pi-roam-vite/releases/tag/v0.5.1) — Migrate existing panels to preserve settings and support profiles.

Earlier history in the [changelog](CHANGELOG.md): 0.2.0 introduced independent local servers, 0.3.0 the current plugin ID, 0.4.0 explicit network selection and 0.5.0 launch profiles.

## 1.4.0 · Validated for release

- [x] Open managed chat links in their running panel, preserving the path, query and fragment. Keep ordinary links and explicit browser actions intact.
- [x] Follow the owning session’s folder in real time, show its Git branch and preserve pinned folders. Require confirmation before switching a running server.
- [x] Verify existing panels, rollback, same-port restarts, both languages and behavior with and without Prism.
- [x] Manual validation: chat links and live worktree changes in both directions.

## Planned by version

### 1.5.0 · Tuning link menu

- [ ] Validate the Open in Vite action for managed links, native clicks and the Tuning preference (`feat/link-menu`).

## Unscheduled ideas

None recorded.
