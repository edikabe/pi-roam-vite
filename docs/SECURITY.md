# Security

English · [Français](SECURITY.fr.md)

## Trust model

Use this plugin for **local development with trusted projects**, not public hosting or isolation of untrusted code. Pi Roam plugins run server code on the machine hosting Pi. Review the source before installation and pin a known revision when appropriate.

- **Detection.** Only a person with Send in the session and Use on This device can query the local folder check. The server verifies the session location and returns only a yes/no answer. It checks filenames and reads a regular `package.json` of up to 1 MiB, never loading config or running code. A match does **not** mean the project is trusted.
- **Execution.** Vite, its configuration, plugins and dependencies run with the privileges of the account running Pi. The plugin passes separate arguments without a shell and limits inherited environment variables. This is not a sandbox. Project code can read files accessible to that account, including `.env` files. In a monorepo, also review parent dependencies.
- **Access.** Panel access requires the Editor role by default. Creation and control additionally require local device access: Use for a person or Work for an agent. Authorized readers can see the folder, network setting and URL. Verify these settings before starting a server, especially in shared sessions.
- **Dashboard.** A dashboard does not grant access to other projects. Each refresh checks the caller’s read access at the original panel’s current location. Restart and stop require control and device access, checked again for each instance.
- **Alto.** The demo always starts locally. Sharing the demo does not change the saved settings and ends when you stop it. The temporary copy is not a sandbox. Keep secrets out of it.
- **Network.** Loopback is the default. With LAN sharing enabled, anyone who can reach the HTTP port may access project sources without signing in. Never forward the port to the public internet. Vite listens on loopback; a TCP relay on a single private IPv4 forwards HTTP and WebSocket traffic to the same port. For regular projects, the selected interface and private IPv4 persist after shutdown and are checked at each launch. Binding an IP is not a firewall: routing, VPNs and reverse proxies may still make that address reachable. The plugin does not control extra services or proxies started by the project.
- **AI suggestions.** Enabled by default. Before confirmation, each settled selection or annotation can send the annotated crop, relative mark positions, project name and profile to the chosen provider. Disable suggestions before selecting sensitive content. Review generated text before sending it.
- **Screenshots.** **Add to draft** attaches the image without sending a message. Clicking a suggestion immediately submits the prompt, annotated image and current draft. Check all existing text and attachments first. Annotations highlight content; they are not redactions.
- **Preview.** Pi allows HTTP frames on ports 5173–5192 on loopback and detected private IPv4 addresses. The iframe allows scripts and retains Vite’s origin for modules and hot updates. It does not protect against a malicious project. Avoid using browser profiles containing sensitive data for testing.
- **Logs.** The panel does not forward project stdout or stderr. The site itself may still display sensitive content, including errors in Vite’s overlay.

## Reporting a concern

Use **Security → Report a vulnerability** on GitHub if available. Otherwise, open an issue asking for a private channel without disclosing sensitive details. Do not post tokens, cookies, `.env` files, full logs or personal paths.
