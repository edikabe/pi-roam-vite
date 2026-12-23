# Vite Dev Server

[Browse all Pi Roam plugins by edikabe](https://edikabe.github.io/pi-roam-plugins/)

Run a local Vite project beside your Pi Roam conversation. Each preview panel (a *Thing* in Pi Roam) remembers its project folder, port and network settings. Start two projects side by side, edit a file to see Vite’s hot updates, or stop one server without interrupting the other.

## Quick start

1. In Pi Roam, open **Plugins → Add plugin** and enter `git:github.com/edikabe/pi-roam-vite`. Reload the Pi page once after installation.
2. Open a session in a **trusted local Vite project** with its dependencies already installed.
3. Ask the agent: **“Create a Vite panel for this session, open it beside the conversation and start the server.”**
4. Check the project name and the **En ligne** indicator. Edit a source file to see the preview update. Click **Arrêter** to stop the server.

Creating a panel without starting it leaves the server idle. Closing the panel keeps the server running; deleting the Thing or unloading the plugin stops the process it manages.

> Vite runs project code on the machine hosting Pi. LAN sharing can expose source files without authentication. Read the [security notes](SECURITY.md) before sharing a server.

**Upgrading from 0.3:** Existing panels keep their folder and port but start in local-only mode. Select an address again to share. Reload the Pi page once to refresh its frame policy.

**Upgrading from 0.2:** The plugin ID changed in 0.3. Before upgrading, note each panel’s folder, port and LAN setting, then stop its server. Install the new plugin and recreate the panels. The new ID does not automatically inherit existing Things. See the [changelog](CHANGELOG.md).

## Configure a project

Stop the server to reveal the settings. Expand the project summary, edit the settings, click **Enregistrer** to save, then **Démarrer Vite** to start. Settings belong to the panel, not the project repository.

| Setting | Default | Options |
| --- | --- | --- |
| Project folder | Session folder at creation time | Absolute path to a local project. Changing the session folder does not move an existing panel. |
| Port | Automatic (`0`) | First available port from `5173` to `5192`, or a fixed port in that range. A busy fixed port produces an error. |
| LAN sharing | Off | Loopback (`127.0.0.1`) or one explicitly selected private IPv4 address. |

### Preview on a phone or tablet

In **Écouter sur**, choose the interface and address reachable from the test device. Save and start Vite. The preview and clickable link use that address and the actual port. When done, stop Vite and save **Local uniquement**.

No interface is preferred. The picker lists non-internal RFC 1918 IPv4 addresses, including virtual interfaces and VPNs. A missing or changed address blocks startup rather than silently switching networks. Use **Actualiser les interfaces** to refresh the list. If the address appeared after Pi loaded, reload the plugin and the Pi page to update the preview policy.

## Compatibility

- Tested on macOS with Pi Roam 1.10.0, Node.js 26.15.1 and Vite 8.4.5. The plugin uses `pi.environments` and **This device**, not an SSH machine. Panel controls are currently in French.
- Install a Node version compatible with your project’s Vite version. The plugin looks for `node` in `~/.local/share/mise/installs/node/latest/bin`, `/opt/homebrew/bin`, `/usr/local/bin` and `/usr/bin`, in that order. The Mac app’s bundled Node can reject native dependencies, so the plugin uses a separate installation.
- The plugin runs `node_modules/vite/bin/vite.js` directly from the selected project, looking in parent directories for monorepos. It does not install dependencies or invoke an npm `dev` script. Projects requiring a custom server, HTTPS or shell-specific environment variables may behave differently.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| The direct link works but the preview is blank after installation | Reload **the Pi page** (`⌘ R` on Mac), not just the iframe. The page needs the updated content security policy. |
| Pi uses HTTPS and Vite uses HTTP | Open the direct link if your browser blocks mixed content. |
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
| `status` | `thing` | Returns `{ config: { folder, port, lan, binding? }, status: { phase, url, detail } }`. |
| `start`, `restart`, `stop` | `thing` | Controls only the process owned by that panel. |

To share a stopped panel, call `networks`, then `configure` with `lan: true` and the selected `binding` ID. Set `lan: false` to clear it.

After a command, check `status.phase`: `idle`, `starting`, `running`, `stopping` or `error`. In automatic mode, `status.url` shows the assigned port.

## Development

See [Contributing](CONTRIBUTING.md) to set up the local SDK and run the tests. See the [changelog](CHANGELOG.md) for release notes.
