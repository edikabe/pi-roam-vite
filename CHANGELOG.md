# Changelog

## [0.3.0]

- **Breaking:** the plugin now uses `edikabe.vite`, the Thing kind is `edikabe.vite.server` and agent tools use `edikabe__vite__server__`. Update saved scripts and recreate existing panels under the new plugin ID. Settings are not migrated automatically.
- Publish the README, security notes and contributor guide in English.

## [0.2.0]

- Manage independent projects with one server per panel, automatic port selection and optional LAN access.
- Preview sites beside the conversation and report content security policy blocks.
- Let agents create, configure and control servers and read their status.
- Check device access, reject filesystem and home roots, and keep raw process output out of shared status.
