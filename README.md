# Vite Dev Server

[Français](README.fr.md) · [Guide](docs/guide.md) · [More plugins](https://edikabe.github.io/pi-roam-plugins/)

Preview your Vite app beside your Pi Roam chat. **Select an area for Pi to analyze** without leaving the preview.

![Example in the Vite panel: an arrow points to the sun and three suggestions offer to move it, enlarge it or add a glow.](docs/screenshots/analysis-en.png)

**Working in a Git worktree?** The panel can [follow the session folder in real time](docs/guide.md#session-folder) or stay pinned to a project. A running server never switches automatically.

## Analyze an area with Pi

1. Click **Select area** and drag a rectangle over the preview.
2. Mark the exact element with an **arrow**, **circle** or **rectangle**.
3. Click **Add to draft** to attach the screenshot and write your comment. Clicking a **suggestion** immediately sends the prompt, screenshot and current draft to Pi.

> By default, your conversation’s model analyzes the crop **as soon as you select it** to offer [AI suggestions](docs/guide.md#ai-suggestions). Turn them off before selecting sensitive content.

## Quick start

In **Plugins → Add plugin**, paste this address:

```text
git:github.com/edikabe/pi-roam-vite
```

Reload Pi Roam. In a local Vite project, click the lightning bolt ([**Add Vite panel**](docs/guide.md#automatic-detection)) near **Send**. The panel opens with the session folder selected and Vite stopped. Click the same bolt to reopen the panel. You can also ask Pi: “Open a Vite panel beside the chat.”

- **No project?** Click [**Try Alto**](docs/guide.md#try-alto) and then **Select area**. Drag a box around the sun and point to it with an arrow. No folder or `npm install` needed.
- **Your own project?** Choose a trusted local folder with dependencies installed, pick a profile (`dev`, `dev:debug`, etc.) and click **Start Vite**. The preview updates as you edit.

**Got a local link in chat?** Click it to [open that page in the existing Vite panel](docs/guide.md#open-links-from-chat). The server must be running in this project. Prism is optional.

**Using Prism 0.3.0 or later?** Click the local address in the Vite toolbar for a new [live preview in an island](docs/guide.md#open-a-project-in-prism). Right-click to split or open in the browser.

## Vite Dashboard

A [lightning bolt](docs/guide.md#sidebar-status) marks sessions with a Vite panel. It’s outlined when stopped and solid green when running. Hover for the port or hide it in **Your preferences → Vite**.

Open **Servers** to switch projects, restart a server or stop it.

![Two Vite servers with their ports, launch profiles and controls.](docs/screenshots/servers-en.png)

- **Automatic ports.** If your preferred port is busy, the plugin tries the next one.
- **Mobile testing.** Enable **Share on the network**, click **QR code** and scan it on the same Wi-Fi. Use a [trusted network](docs/SECURITY.md): sharing can expose your source code.

## Learn more

[Settings and profiles](docs/guide.md#configure-a-project) · [Troubleshooting](docs/guide.md#troubleshooting) · [Agent tools](docs/tools.md) · [Contributing](docs/CONTRIBUTING.md) · [Releases](CHANGELOG.md) · [Roadmap](https://github.com/edikabe/pi-roam-vite/blob/main/ROADMAP.md)
