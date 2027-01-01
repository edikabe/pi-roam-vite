[← README](../README.md) · [Français](guide.fr.md) · [Agent tools](tools.md)

# Vite Dev Server guide

[Alto](#try-alto) · [Detection](#automatic-detection) · [Chat links](#open-links-from-chat) · [Settings](#configure-a-project) · [Profiles](#launch-profiles) · [Phone](#preview-on-a-phone-or-tablet) · [AI suggestions](#ai-suggestions) · [Sidebar status](#sidebar-status) · [Troubleshooting](#troubleshooting) · [Upgrades](#upgrades)

## Try Alto

1. In a stopped panel, click **Try Alto**. Leave **Project folder** as it is. The demo does not use that folder.
2. Switch to **Night view** or click **Explore the trail** to open the route details.
3. Click **Select area** to [annotate the preview](#annotate-and-send-a-preview-region), or try [sharing with your phone](#preview-on-a-phone-or-tablet).

The plugin runs its own version of Vite on a temporary copy of Alto. It picks a free port and starts with sharing off. **Restart** keeps the files in the copy. **Stop** deletes them and restores your panel settings.

To **keep your edits**, copy the repository’s `example/` folder into your workspace. Run `npm install` in that copy, then open it as a [Vite project](#configure-a-project). Choose `dev` for daylight or `dev:night` for night mode.

![Vite panel showing the Alto demo, area selection and AI suggestions](screenshots/preview-en.png)

## Automatic detection

In the main conversation of a Coding session, look for the **lightning bolt** near **Send**. To add a panel, you need permission to create panels and Use on This device. On a crowded phone toolbar, check **More**. Click the bolt (**Add Vite panel**) to open a stopped panel for the session folder with automatic port selection and sharing off.

Hover over the bolt or focus it with **Tab** to see its label. After you add a panel, the same button reads **Open Vite panel**. Click it to reopen the first accessible panel in the session without creating a duplicate or restarting the server. You can also use **+**.

The plugin checks the local session folder when you open it, change folders or receive an agent reply. It looks for a `vite.config.{js,ts,mjs,mts,cjs,cts}` file, a direct Vite dependency or a script starting with a Vite command in `package.json` (up to 1 MiB). It doesn't execute scripts, load the config or send the manifest to the browser or a model. It doesn't search parent or child folders. In a monorepo, choose the app folder as the session location or open a panel manually.

## Session folder

A panel created with the chat shortcut follows its own session, even if opened from elsewhere. On open, whenever the folder changes and before starting, Vite checks the local session folder and shows its Git branch when available. Choose **Keep this folder** for a subdirectory or a fixed project. Older panels keep their saved folder until you select **Follow session folder**.

If the folder changes while Vite runs, compare both paths. **Keep server** leaves it running. **Stop and switch folder** stops just that instance and leaves the new project stopped. A different project keeps the preferred port, not the old launch profile or network sharing. Check the project before starting again. If the session is remote or no local Vite project is detected, choose a manual folder instead.

## Open links from chat

In Coding, click a link such as `http://localhost:5173/products/42?sort=price#reviews`. If a readable Vite panel in this project is running on that port, Pi opens or focuses it at `/products/42?sort=price#reviews`, even if the panel lives in another session of the project. Outside a project, only this session’s panels count. No new server or panel is created.

**Refresh** reloads the linked page. **Back to start page** returns to the launch profile’s address. The link only changes your preview, not the profile, the network address or anyone else’s preview. Stopping the server clears it. The app must serve the requested path.

This works with or without Prism when you use Pi locally. It matches HTTP links to `127.0.0.1` or `localhost` and the **actual** port. Stopped servers, other ports, network links, downloads, modified clicks and right-clicks keep their usual behavior. The [toolbar and server list](#open-a-project-in-prism) still offer their own preview actions.

## Configure a project

Stop the server to reveal the settings. The form shows the project folder, launch profile, port and network sharing together. Edit the settings, then click **Start Vite** to save and start in one step. Settings belong to the panel, not the project repository.

| Setting | Default | Options |
| --- | --- | --- |
| Project folder | Session folder at creation time | Absolute path to a local project. When following the session, a stopped panel switches folders automatically. |
| Preferred port | Automatic (`0`) | Start at `5173` or your preferred port. Skip busy ports, wrapping from `5192` to `5173` once. Each restart tries your preference first. |
| LAN sharing | Off | Loopback (`127.0.0.1`) plus one private IPv4 address when enabled. |

Closing the panel leaves the server running. Click **Stop** to shut it down. Deleting the panel or unloading the plugin also stops the server.

## Launch profiles

With Vite stopped, **Launch profile** lists `dev` and `dev:*` scripts detected in the project’s `package.json`. For example:

```json
{
  "scripts": {
    "dev": "vite",
    "dev:debug": "vite --open /?debug=1"
  }
}
```

| Choose | What you see |
| --- | --- |
| `npm run dev` | The default app, for example `http://127.0.0.1:5173/`. |
| `npm run dev:debug` | The app at `/?debug=1` in the same panel. The network link and QR code keep `?debug=1` too. |
| **Run Vite directly** | Vite with no script arguments. Also used when no profiles are found. |

The plugin turns `--open` into the preview URL instead of opening a browser on the server. Your app decides what `debug=1` does. Click **Stop** to switch profiles. **Restart** reuses the saved choice.

**What runs:** the panel reads scripts as Vite launch options, not as shell commands. It starts the project’s Vite CLI directly, without npm lifecycle hooks. It supports direct Vite commands, simple aliases such as `npm run dev -- --open /demo`, and local shortcuts such as `open http://localhost:5173/demo && vite`. The panel controls the host and port, even for `vite --host`. External destinations, arbitrary shell pipelines and unsupported wrappers appear as **unsupported**.

## Open a project in Prism

With [Prism](https://github.com/edikabe/pi-roam-prism) 0.3.0 or later and Islands enabled, click the local URL in the preview or server list of a Coding session. A new Vite view opens without starting another server. Right-click the link to split right or below the source pane, or to open the project in your browser. The original panel keeps the controls and annotation tools. Stopping Vite disconnects all its previews.

This works when Pi is open locally in a window at least 1,024 px wide with a mouse or trackpad as the primary pointer. Without Prism, in Focus or on a touch-first device, the link keeps its browser behavior. Network links, QR codes and **Open in browser** never use islands.

## Preview on a phone or tablet

> Vite runs project code on the machine hosting Pi. LAN sharing can expose source files without authentication. Read the [security notes](SECURITY.md) before sharing a server.

Check **Share on the network** before starting or while running. Vite stays on `127.0.0.1`. On the host, click **QR code** next to **Copy link**. The code is generated locally for the network URL only. Selecting an area hides the network controls without interrupting sharing. Uncheck to disconnect network clients immediately without restarting Vite.

Pi pages opened via localhost or loopback embed the local preview. Other hosts display a QR code and **Open in browser** instead of embedding an HTTP frame. Open the link on the same network as the server. On the Vite machine using a domain name, you can explicitly select the local preview.

The panel prefers `en0` (typically Wi-Fi on a Mac) or a wireless `wl*` interface, then a single Ethernet interface. If ambiguous, choose an address; VPNs are not selected automatically. The saved interface and IP are checked again at startup. If the saved address changes, uncheck and recheck to select again.

## Annotate and send a preview region

1. Open the integrated preview beside one conversation in agent mode with attachments enabled. Click **Select area**, then drag a rectangle. The image freezes in place; the app keeps running behind it.
2. Adjust a corner or draw a new selection. Choose **Arrow**, **Circle** or **Rectangle**, then drag inside the selection or tap to place a mark. Use **Undo last mark** to remove a stroke. Press Escape or **Cancel** to discard the capture.
3. To write your own message, click **Add to draft**. This attaches the annotated screenshot without changing your text or sending a message. Add your comment, then send it from the chat.

**Only a click on a suggestion triggers immediate submission.** Review your draft first: Pi sends it with the displayed prompt and annotated PNG once the upload finishes.

The Vite CLI loads a temporary development configuration outside the project. It delegates to the original configuration and adds a small preview script. On request, the script uses `html2canvas-pro` from the plugin to render the visible page locally. No install or edits in the project. This is not a pixel-perfect screen capture: some CSS, cross-origin resources, embedded frames and WebGL scenes may look different or be missing. Check the frozen preview before confirming.

### AI suggestions

With **AI suggestions** checked (the default), a short pause after drawing or adjusting a rectangle or annotation starts analysis **before confirmation**. The annotated crop (up to 576 px on its longest side), relative mark positions, project folder name and launch profile go to the main conversation’s selected model, with the language and instructions for suggesting edits. No full paths, source files or chat history. Remote requests can incur provider charges. Uncheck the option **before drawing** for a capture without analysis. Cancelling cannot recall an image already sent.

The indicator changes from **Preparing selection…** to **AI analysis in progress…** and names the selected model. You can add the screenshot to your draft without waiting for suggestions.

The arrow tip or center of the latest mark identifies the target. Suggestions can include adding, changing or removing a specific object, improving a layout or investigating a possible bug. The plugin never switches models. After a model change, redraw the region to use the new one.

## Sidebar status

As soon as a session has a Vite panel, an **outlined** lightning bolt appears at the right edge of the title column, just before the time or menu. It turns **solid green** while running, **amber** while starting or stopping and **red** on error. After a normal stop, the outline returns. Hover for the status and, while running, the port. If the session has several panels, one bolt shows running servers first. The outline returns only when all servers are stopped.

The indicator follows readable panels, even with their tabs closed. It doesn’t track servers started in a terminal. On Pi Roam 1.10 only owners can list panels across sessions; 1.12 checks each reader’s access.

To hide the bolts, open **your name → Your preferences → Vite** and turn off **Show server status in the sidebar**. This only changes your view. Your servers keep running.

## Vite Dashboard

Click **Servers** in a Vite panel or ask “Create a Vite Dashboard and open it beside this chat.” The dashboard refreshes every three seconds while visible. It lists running projects managed by this plugin across sessions where you can read the original panel, not processes launched manually in a terminal.

Each card shows the folder, launch profile, actual port, uptime and sharing state. Open the original panel or follow the preview link. **QR code** is available for shared servers. Restart or stop individual servers with control and device access. **Stop all** asks for confirmation and only targets the listed instances, never a new or restarted process. Closing a dashboard stops nothing.

## Compatibility

- Tested on macOS with Pi Roam 1.10.0, Node.js 26.15.1 and Vite 8.4.5. The plugin uses `pi.environments` and **This device**, not an SSH machine.
- Install a Node version compatible with your project’s Vite version. The plugin looks for `node` in `~/.local/share/mise/installs/node/latest/bin`, `/opt/homebrew/bin`, `/usr/local/bin` and `/usr/bin`, in that order. The Mac app’s bundled Node can reject native dependencies, so the plugin uses a separate installation.
- The plugin runs `node_modules/vite/bin/vite.js` directly from the selected project, looking in parent directories for monorepos. It does not install dependencies or invoke an npm `dev` script. Projects requiring a custom server, HTTPS or shell-specific environment variables may behave differently.

**Language:** The panel follows your Pi Roam language. It supports English and French and falls back to English. Changing the language does not restart Vite or change the project. Script names, paths, port numbers, addresses and the app itself appear as supplied by the project or host.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| The direct link works but the preview is blank after installation | Reload **the Pi page** (`⌘ R` on Mac), not just the iframe. The page needs the updated content security policy. |
| No preview frame on your phone | This is intentional. Use **Open in browser** on the same network. |
| A script is missing or disabled | Check that its name is `dev` or starts with `dev:` and that the command matches a [supported profile](#launch-profiles). Stop Vite to change profiles. |
| Vite not found | Check the folder and install dependencies with the project’s package manager. |
| Server fails to start | Check the port and Node version. Run Vite in the project terminal for details. The panel intentionally does not relay raw process logs. |
| Agent cannot control the server | Check the agent’s session role and **Work** permission on **This device**. |

## Upgrades

**Upgrading to 1.4.0:** Stop active servers before updating and restart them afterwards. Existing panels keep their folder. Select **Follow session folder** to enable live tracking.

**Upgrading to 1.3.0:** Stop active Vite servers before updating and restart them afterwards. Existing panels keep their settings. The [sidebar indicator](#sidebar-status) is on by default. Hiding it leaves the [chat shortcut](#automatic-detection) available.

**Upgrading to 1.2.0:** Stop active Vite servers before updating and restart them afterwards. Existing projects and settings need no migration. For optional island placement, update Prism to at least 0.3.0, reload Pi and enable Islands.

**Upgrading to 1.1.0:** Stop active Vite servers, update the plugin in Pi Roam, then restart your servers. Existing panels keep their settings. The plugin now includes Vite for Alto. You do not need to install or update anything in your own projects. Use **Add to draft** instead of **Send** to review your screenshot before sending it.

**Upgrading from a version earlier than 1.0.0:** **AI suggestions** are enabled by default and analyze the crop with the conversation model before confirmation. Disable them before selecting sensitive content.

**Upgrading from 0.3:** Existing panels keep their folder and port but start in local-only mode. Select an address again to share. Reload the Pi page once to refresh its frame policy.

**Upgrading from 0.2:** The plugin ID changed in 0.3. Before upgrading, note each panel’s folder, port and LAN setting, then stop its server. Install the new plugin and recreate the panels. The new ID does not automatically inherit existing Things. See the [changelog](../CHANGELOG.md).
