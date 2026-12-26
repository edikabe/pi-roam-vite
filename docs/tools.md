[← README](../README.md) · [Français](tools.fr.md) · [Guide](guide.md)

# Agent tools

## Control a server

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

While Alto is running, `config` describes the temporary copy. `restart` keeps that copy; `stop` deletes it and restores the saved settings.

## List running servers

Thing kind: `edikabe.vite.dashboard`. The list includes only servers the agent can access. The agent’s permissions may differ from yours.

```js
const dashboard = await tools.edikabe__vite__dashboard__make({});
return await tools.edikabe__vite__dashboard__list(dashboard);
```

Use the `thing` field of each entry in `servers` with the [server tools](#control-a-server).
