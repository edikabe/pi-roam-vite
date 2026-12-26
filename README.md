# Vite Dev Server

[Français](README.fr.md) · [Browse all Pi Roam plugins by edikabe](https://edikabe.github.io/pi-roam-plugins/)

Choose `dev`, `dev:debug` or another Vite profile from your `package.json` and see the result beside your Pi Roam conversation. Scan a QR code to test the same URL on your phone. Manage your running projects from [Vite Dashboard](#vite-dashboard).

[Select and annotate a region](#annotate-and-send-a-preview-region) to ask Pi about a specific object, layout or possible bug. Selecting a suggestion sends the image together with the displayed prompt and your current draft.

**Upgrading to 1.0.0:** Stop active Vite servers before updating and restart them afterwards. Existing panels keep their settings. **AI suggestions** are enabled by default and analyze the crop with the conversation model before confirmation. Disable them before selecting sensitive content.

**Language:** The panel follows your Pi Roam language. It supports English and French and falls back to English. Changing the language does not restart Vite or change the project. Script names, paths, port numbers, addresses and the app itself appear as supplied by the project or host.

## Quick start

1. In Pi Roam, open **Plugins → Add plugin** and enter `git:github.com/edikabe/pi-roam-vite`. Reload the Pi page once after installation.
2. Open a session in a **trusted local Vite project** with its dependencies already installed.
3. Ask the agent: **“Create a Vite panel for this session and open it beside the conversation without starting it.”**
4. Check the project folder, [launch profile](#launch-profiles) and preferred port. Click **Start Vite** and wait for **Running**. Edit a source file to see the preview update.
5. Optional: check **Share on the network** and [scan the QR code](#preview-on-a-phone-or-tablet) from a phone on the same network.

Creating a panel without starting it leaves the server idle. Closing the panel keeps the server running; deleting the Thing or unloading the plugin stops the process it manages.

> Vite runs project code on the machine hosting Pi. LAN sharing can expose source files without authentication. Read the [security notes](SECURITY.md) before sharing a server.

**Upgrading from 0.3:** Existing panels keep their folder and port but start in local-only mode. Select an address again to share. Reload the Pi page once to refresh its frame policy.

**Upgrading from 0.2:** The plugin ID changed in 0.3. Before upgrading, note each panel’s folder, port and LAN setting, then stop its server. Install the new plugin and recreate the panels. The new ID does not automatically inherit existing Things. See the [changelog](CHANGELOG.md).

## Annotate and send a preview region

1. Open the integrated preview beside one conversation in agent mode with attachments enabled. Click **Select area**, then drag a rectangle. The image freezes in place; the app keeps running behind it.
2. Adjust a corner or draw a new selection. Choose **Arrow**, **Circle** or **Rectangle**, then drag inside the selection or tap to place a mark. Use **Undo last mark** to remove a stroke. Press Escape or **Cancel** to discard the capture.
3. **Clicking a suggestion or Send to Pi submits the message immediately.** A suggestion sends the displayed instruction and the annotated PNG. The main button uses your draft, or asks Pi to examine the highlighted region if there is no text. Both actions include the existing draft. Review it before clicking. Pi waits for the image upload before delivering the message.

Restart servers created before this feature. The Vite CLI loads a temporary development configuration outside the project. It delegates to the original configuration and adds a small preview script. On request, the script uses `html2canvas-pro` from the plugin to render the visible page locally. No install or edits in the project. This is not a pixel-perfect screen capture: some CSS, cross-origin resources, embedded frames and WebGL scenes may look different or be missing. Check the frozen preview before confirming.

### AI suggestions

With **AI suggestions** checked (the default), a short pause after drawing or adjusting a rectangle or annotation starts analysis **before confirmation**. The annotated crop (up to 576 px on its longest side), relative mark positions, project folder name and launch profile go to the main conversation’s selected model, with the language and instructions for suggesting edits. No full paths, source files or chat history. Remote requests can incur provider charges. Uncheck the option **before drawing** for a capture without analysis. Cancelling cannot recall an image already sent.

The arrow tip or center of the latest mark identifies the target. Suggestions can include adding, changing or removing a specific object, improving a layout or investigating a possible bug. You can send without waiting. The plugin never switches models. After a model change, redraw the region to use the new one.

## Vite Dashboard

Click **Servers** in a Vite panel or ask “Create a Vite Dashboard and open it beside this chat.” The dashboard refreshes every three seconds while visible. It lists running projects managed by this plugin across sessions where you can read the original panel, not processes launched manually in a terminal.

Each card shows the folder, launch profile, actual port, uptime and sharing state. Open the original panel or follow the preview link. **QR code** is available for shared servers. Restart or stop individual servers with control and device access. **Stop all** asks for confirmation and only targets the listed instances, never a new or restarted process. Closing a dashboard stops nothing.

Agents can create a dashboard with `edikabe__vite__dashboard__make({})`, then call `edikabe__vite__dashboard__list({ thing })`. The result contains `servers` visible to that agent. Use each server’s `thing` with the server tools below. A person and an agent can have different permissions.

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

## Configure a project

Stop the server to reveal the settings. The form shows the project folder, launch profile, port and network sharing together. Edit the settings, then click **Start Vite** to save and start in one step. Settings belong to the panel, not the project repository.

| Setting | Default | Options |
| --- | --- | --- |
| Project folder | Session folder at creation time | Absolute path to a local project. Changing the session folder does not move an existing panel. |
| Preferred port | Automatic (`0`) | Start at `5173` or your preferred port. Skip busy ports, wrapping from `5192` to `5173` once. Each restart tries your preference first. |
| LAN sharing | Off | Loopback (`127.0.0.1`) plus one private IPv4 address when enabled. |

### Preview on a phone or tablet

Check **Share on the network** before starting or while running. Vite stays on `127.0.0.1`. On the host, the panel shows both URLs and generates a QR code locally for the network URL only. Uncheck to disconnect network clients immediately without restarting Vite.

Pi pages opened via localhost or loopback embed the local preview. Other hosts display a QR code and **Open in browser** instead of embedding an HTTP frame. Open the link on the same network as the server. On the Vite machine using a domain name, you can explicitly select the local preview.

The panel prefers `en0` (typically Wi-Fi on a Mac) or a wireless `wl*` interface, then a single Ethernet interface. If ambiguous, choose an address; VPNs are not selected automatically. The saved interface and IP are checked again at startup. If the saved address changes, uncheck and recheck to select again.

## Compatibility

- Tested on macOS with Pi Roam 1.10.0, Node.js 26.15.1 and Vite 8.4.5. The plugin uses `pi.environments` and **This device**, not an SSH machine.
- Install a Node version compatible with your project’s Vite version. The plugin looks for `node` in `~/.local/share/mise/installs/node/latest/bin`, `/opt/homebrew/bin`, `/usr/local/bin` and `/usr/bin`, in that order. The Mac app’s bundled Node can reject native dependencies, so the plugin uses a separate installation.
- The plugin runs `node_modules/vite/bin/vite.js` directly from the selected project, looking in parent directories for monorepos. It does not install dependencies or invoke an npm `dev` script. Projects requiring a custom server, HTTPS or shell-specific environment variables may behave differently.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| The direct link works but the preview is blank after installation | Reload **the Pi page** (`⌘ R` on Mac), not just the iframe. The page needs the updated content security policy. |
| No preview frame on your phone | This is intentional. Use **Open in browser** on the same network. |
| A script is missing or disabled | Check that its name is `dev` or starts with `dev:` and that the command matches a [supported profile](#launch-profiles). Stop Vite to change profiles. |
| Vite not found | Check the folder and install dependencies with the project’s package manager. |
| Server fails to start | Check the port and Node version. Run Vite in the project terminal for details. The panel intentionally does not relay raw process logs. |
| Agent cannot control the server | Check the agent’s session role and **Work** permission on **This device**. |

## Agent tools

Thing kind: `edikabe.vite.server`. In Code Mode, use the `edikabe__vite__server__` prefix. For example, in a local development session:

```js
const panel = await tools.edikabe__vite__server__make({ lan: false, port: 0 });
await tools.pi__things__workspace__open(panel);
await tools.edikabe__vite__server__start(panel);
return await tools.edikabe__vite__server__status(panel);
```

| Tool | Parameters | Result |
| --- | --- | --- |
| `make` | `folder?`, `port?`, `lan?`, `binding?` | Returns `{ thing }` without starting Vite. |
| `configure` | `thing`, `folder?`, `port?`, `lan?`, `binding?` | Changes only the supplied settings of a stopped server. |
| `networks` | `thing` | Lists current private addresses and their exact binding IDs. Requires device access. |
| `status` | `thing` | Returns `{ config: { folder, port, lan, binding?, script? }, status: { phase, url, lanUrl, detail } }`. |
| `start`, `restart`, `stop` | `thing` | Controls only the process owned by that panel. |

New panels started with the agent tools use Vite directly. Choose a profile in the panel to save it for later starts and restarts.

To share a stopped panel, call `networks`, then `configure` with `lan: true` and the selected `binding` ID. Set `lan: false` to clear it.

After a command, check `status.phase`: `idle`, `starting`, `running`, `stopping` or `error`. `status.url` shows the actual port. `config.port` retains the preference even if a different port was assigned.

## Development

See [Contributing](CONTRIBUTING.md) to set up the local SDK and run the tests. See the [changelog](CHANGELOG.md) for release notes.
