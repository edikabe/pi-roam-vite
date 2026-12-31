# Vite Dev Server roadmap

## Shipped

- [1.2.0](https://github.com/edikabe/pi-roam-vite/releases/tag/v1.2.0) — Optional Prism islands and splits for live project links.
- [1.1.0](https://github.com/edikabe/pi-roam-vite/releases/tag/v1.1.0) — Try Alto, add captures to a draft and show QR codes on demand.
- [1.0.0](https://github.com/edikabe/pi-roam-vite/releases/tag/v1.0.0) — Annotate previews, get AI suggestions, manage servers from the dashboard and switch between English and French.
- [0.5.1](https://github.com/edikabe/pi-roam-vite/releases/tag/v0.5.1) — Migrate existing panels to preserve settings and support profiles.

Earlier history in the [changelog](CHANGELOG.md): 0.2.0 introduced independent local servers, 0.3.0 the current plugin ID, 0.4.0 explicit network selection and 0.5.0 launch profiles.

## 1.3.0 · Chat shortcut and sidebar status

- [x] Detect Vite in the current local session folder without executing project code.
- [x] Offer to add the panel beside the chat, with no duplicate panel and no automatic start.
- [x] Replace the extra row with a small lightning bolt near Send. Show the label on hover or keyboard focus.
- [x] Check both languages in an isolated Coding session and reopen old and new panels after rolling back to 1.2.0.
- [x] Show a discreet live server indicator on each relevant session in the Coding sidebar, with a personal switch in Vite preferences.
- [x] Verify state changes, permissions, both languages and rollback to 1.2.0.
- [x] Test both features together in an isolated Pi, including the return to `integration` with old and new panels and a saved preference.
- [x] Align the sidebar bolt at the end of the name column, before the time or menu, for short and long titles.
- [x] Keep the composer bolt after adding a panel. Reopen the existing panel without duplicating it or starting a server.
- [x] Show an outlined bolt for a readable panel before starting Vite and after stopping it.
- [x] Remove the composer’s dismiss button and its reserved space on desktop and touch.
- [x] Manual validation: one evenly spaced chat shortcut, aligned sidebar states including stopped panels, and a personal visibility switch.

## In progress

No further changes in progress.

## Planned by version

No further version assigned.

## Unscheduled ideas

None recorded.
