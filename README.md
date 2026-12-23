# Vite Dev Server

[Browse all Pi Roam plugins by edikabe](https://edikabe.github.io/pi-roam-plugins/)

Choose `dev`, `dev:debug` or another Vite profile from your `package.json` and see the result beside your Pi Roam conversation. Scan a QR code to test the same URL on your phone. Each panel runs independently, so you can compare two profiles side by side with live updates.

## Quick start

1. In Pi Roam, open **Plugins → Add plugin** and enter `git:github.com/edikabe/pi-roam-vite`. Reload the Pi page once after installation.
2. Open a session in a **trusted local Vite project** with its dependencies already installed.
3. Ask the agent: **“Create a Vite panel for this session and open it beside the conversation without starting it.”**
4. If **Lancement** appears, choose a [launch profile](#launch-profiles). Click **Démarrer Vite** and wait for **En ligne**. Edit a source file to see the preview update.
5. Optional: check **Ouvrir sur le réseau** and [scan the QR code](#preview-on-a-phone-or-tablet) from a phone on the same network.

Creating a panel without starting it leaves the server idle. Closing the panel keeps the server running; deleting the Thing or unloading the plugin stops the process it manages.

> Vite runs project code on the machine hosting Pi. LAN sharing can expose source files without authentication. Read the [security notes](SECURITY.md) before sharing a server.

**Upgrading from 0.3:** Existing panels keep their folder and port but start in local-only mode. Select an address again to share. Reload the Pi page once to refresh its frame policy.

**Upgrading from 0.2:** The plugin ID changed in 0.3. Before upgrading, note each panel’s folder, port and LAN setting, then stop its server. Install the new plugin and recreate the panels. The new ID does not automatically inherit existing Things. See the [changelog](CHANGELOG.md).

## Launch profiles

With Vite stopped, **Lancement** lists `dev` and `dev:*` scripts detected in the project’s `package.json`. For example:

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
| **Vite direct** | Vite with no script arguments. Also used when no profiles are found. |

The plugin turns `--open` into the preview URL instead of opening a browser on the server. Your app decides what `debug=1` does. Click **Arrêter** to switch profiles. **Relancer** reuses the saved choice.

**What runs:** the panel reads scripts as Vite launch options, not as shell commands. It starts the project’s Vite CLI directly, without npm lifecycle hooks. It supports direct Vite commands, simple aliases such as `npm run dev -- --open /demo`, and local shortcuts such as `open http://localhost:5173/demo && vite`. The panel controls the host and port, even for `vite --host`. External destinations, arbitrary shell pipelines and unsupported wrappers appear as **non compatible**.

## Configure a project

Stop the server to reveal the settings. Expand the project summary, edit the settings, then click **Démarrer Vite** to save and start in one step. Settings belong to the panel, not the project repository.

| Setting | Default | Options |
| --- | --- | --- |
| Project folder | Session folder at creation time | Absolute path to a local project. Changing the session folder does not move an existing panel. |
| Port | Automatic (`0`) | First available port from `5173` to `5192`, or a fixed port in that range. A busy fixed port produces an error. |
| LAN sharing | Off | Loopback (`127.0.0.1`) plus one private IPv4 address when enabled. |

### Preview on a phone or tablet

Check **Ouvrir sur le réseau** before starting or while running. Vite stays on `127.0.0.1`. On the host, the panel shows both URLs and generates a QR code locally for the network URL only. Uncheck to disconnect network clients immediately without restarting Vite.

Pi pages opened via localhost or loopback embed the local preview. Other hosts display a QR code and **Ouvrir dans le navigateur** instead of embedding an HTTP frame. Open the link on the same network as the server. On the Vite machine using a domain name, you can explicitly select the local preview.

The panel prefers `en0` (typically Wi-Fi on a Mac) or a wireless `wl*` interface, then a single Ethernet interface. If ambiguous, choose an address; VPNs are not selected automatically. The saved interface and IP are checked again at startup. If the saved address changes, uncheck and recheck to select again.

## Compatibility

- Tested on macOS with Pi Roam 1.10.0, Node.js 26.15.1 and Vite 8.4.5. The plugin uses `pi.environments` and **This device**, not an SSH machine. Panel controls are currently in French.
- Install a Node version compatible with your project’s Vite version. The plugin looks for `node` in `~/.local/share/mise/installs/node/latest/bin`, `/opt/homebrew/bin`, `/usr/local/bin` and `/usr/bin`, in that order. The Mac app’s bundled Node can reject native dependencies, so the plugin uses a separate installation.
- The plugin runs `node_modules/vite/bin/vite.js` directly from the selected project, looking in parent directories for monorepos. It does not install dependencies or invoke an npm `dev` script. Projects requiring a custom server, HTTPS or shell-specific environment variables may behave differently.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| The direct link works but the preview is blank after installation | Reload **the Pi page** (`⌘ R` on Mac), not just the iframe. The page needs the updated content security policy. |
| No preview frame on your phone | This is intentional. Use **Ouvrir dans le navigateur** on the same network. |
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

After a command, check `status.phase`: `idle`, `starting`, `running`, `stopping` or `error`. In automatic mode, `status.url` shows the assigned port.

## Development

See [Contributing](CONTRIBUTING.md) to set up the local SDK and run the tests. See the [changelog](CHANGELOG.md) for release notes.
