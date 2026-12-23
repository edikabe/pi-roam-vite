# Changelog

## [0.5.1]

- Migrate stored panel settings to schema v3 so existing projects can save launch profiles and start again. Preserve the folder, port and pinned network interface.

## [0.5.0]

- Select a Vite launch profile from `dev` and `dev:*` in `package.json`. Use the `--open` path in the preview, links and QR code instead of launching a browser.
- Save settings on start. Toggle LAN sharing without restarting Vite or losing the local preview.
- Show a network link and QR code instead of an embedded HTTP frame on remote clients.

## [0.4.0]

- Select a private IPv4 explicitly, regardless of interface name. The preview and link use the selected address and bound port.
- Keep existing folders and ports but reset implicit sharing to local-only. There is no wildcard or fallback to another interface.
- Agent tools: `networks` lists choices; `lan: true` requires a `binding` ID.

## [0.3.0]

- **Breaking:** the plugin now uses `edikabe.vite`, the Thing kind is `edikabe.vite.server` and agent tools use `edikabe__vite__server__`. Update saved scripts and recreate existing panels under the new plugin ID. Settings are not migrated automatically.
- Publish the README, security notes and contributor guide in English.

## [0.2.0]

- Manage independent projects with one server per panel, automatic port selection and optional LAN access.
- Preview sites beside the conversation and report content security policy blocks.
- Let agents create, configure and control servers and read their status.
- Check device access, reject filesystem and home roots, and keep raw process output out of shared status.
