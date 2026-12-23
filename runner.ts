import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, realpathSync, statSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import type { Settings } from "./contract.ts";

import { bindAddress, NetworkError } from "./network.ts";

import { openRelay } from "./relay.ts";

import { profiles } from "./scripts.ts";

class ProjectError extends Error {}

// Use a development Node, not the signed Pi executable (native addon restrictions).
const node = [
	join(homedir(), ".local/share/mise/installs/node/latest/bin/node"),
	"/opt/homebrew/bin/node",
	"/usr/local/bin/node",
	"/usr/bin/node",
].find((p) => existsSync(p));
const reserved = new Set<number>();
async function available(host: string, port: number) {
	return new Promise<boolean>((resolve) => {
		const s = createServer();
		s.once("error", () => resolve(false));
		s.listen(port, host, () => s.close(() => resolve(true)));
	});
}
function cli(folder: string) {
	if (!isAbsolute(folder) || !statSync(folder, { throwIfNoEntry: false })?.isDirectory())
		throw new ProjectError("Choisis un dossier de projet local existant.");
	const root = realpathSync(folder);
	if (root === dirname(root) || root === realpathSync(homedir()))
		throw new ProjectError("Choisis un dossier de projet, pas la racine ou le dossier personnel.");
	let current = root;
	while (true) {
		const file = join(current, "node_modules/vite/bin/vite.js");
		if (existsSync(file)) return file;
		const parent = dirname(current);
		if (parent === current) throw new ProjectError("Vite introuvable. Installe les dépendances du projet.");
		current = parent;
	}
}
export class Runner {
	child?: ChildProcess;
	listeners = new Set<() => void>();
	status = { phase: "idle", url: "", lanUrl: "", detail: "" };
	private closeRelay?: () => void;
	private unshare() {
		this.closeRelay?.();
		this.closeRelay = undefined;
	}
	private async listen(settings: Settings, url: string) {
		const address = bindAddress(settings);
		const port = Number(new URL(url).port);
		const child = this.child;
		const close = await openRelay(address, port);
		if (!child || child !== this.child || this.closed || child.exitCode !== null) {
			close();
			throw new ProjectError("Vite est arrêté.");
		}
		this.closeRelay = close;
		return url.replace("http://127.0.0.1:", `http://${address}:`);
	}
	async share(settings: Settings, save: () => Promise<void>) {
		if (this.busy || this.closed || this.status.phase !== "running") throw new ProjectError("Vite indisponible.");
		const { url } = this.status;
		this.busy = true;
		try {
			this.unshare();
			this.report("running", "", url);
			await save();
			if (this.closed || !this.child) return;
			const lanUrl = settings.lan ? await this.listen(settings, url) : "";
			this.report("running", "", url, lanUrl);
		} catch {
			if (this.child && !this.closed)
				this.report("running", "Partage interrompu. Vérifie le réseau, le port et les réglages enregistrés.", url);
		} finally {
			this.busy = false;
		}
	}
	busy = false;
	closed = false;
	report(phase: string, detail = "", url = "", lanUrl = "") {
		this.status = { phase, url, detail, lanUrl };
		for (const fn of this.listeners) fn();
	}
	async halt() {
		this.unshare();
		const p = this.child;
		if (!p) return;
		this.report("stopping");
		await new Promise<void>((resolve) => {
			const timer = setTimeout(() => p.kill("SIGKILL"), 3000);
			p.once("close", () => {
				this.unshare();
				clearTimeout(timer);
				resolve();
			});
			p.kill("SIGTERM");
		});
	}
	async dispose() {
		this.closed = true;
		await this.halt();
	}
	async run(
		mode: "start" | "stop" | "restart",
		settings: Settings,
		ports: number[],
		beforeStart?: () => Promise<void>,
	) {
		if (this.busy || this.closed) throw new ProjectError("Opération déjà en cours");
		this.busy = true;
		try {
			if (mode !== "start") await this.halt();
			if (mode === "stop" || this.child || this.closed) return;
			const launch = settings.script
				? (await profiles(settings.folder)).find((p) => p.name === settings.script)?.launch
				: { args: [], path: "" };
			if (!launch)
				throw new ProjectError("Script absent ou incompatible. Choisis une commande Vite dans le panneau.");
			if (this.closed) return;
			if (beforeStart) {
				try {
					await beforeStart();
				} catch {
					throw new ProjectError("Impossible d’enregistrer les réglages. Vite reste arrêté.");
				}
				if (this.closed) return;
			}
			const { folder } = settings;
			const host = "127.0.0.1";
			if (!node) throw new ProjectError("Node.js introuvable.");
			const script = cli(folder);
			this.report("starting");
			let port = 0;
			for (const n of settings.port ? [settings.port] : ports) {
				if (!ports.includes(n) || reserved.has(n)) continue;
				reserved.add(n);
				if (await available(host, n)) {
					port = n;
					break;
				}
				reserved.delete(n);
			}
			if (!port) throw new ProjectError("Port indisponible. Choisis un autre port ou le mode automatique.");
			if (this.closed) {
				reserved.delete(port);
				return;
			}
			const url = `http://${host}:${port}${launch.path}`;
			let failure = "Vite interrompu. Consulte la sortie de Vite dans un terminal du projet.";
			const p = (() => {
				try {
					return spawn(node, [script, ...launch.args, "--host", host, "--port", String(port), "--strictPort"], {
						cwd: folder,
						// Project output may contain credentials. Never broadcast it through shared state.
						stdio: "ignore",
						env: {
							HOME: homedir(),
							PATH: `${dirname(node)}:${process.env.PATH ?? "/usr/bin:/bin"}`,
							NODE_ENV: "development",
							BROWSER: "none",
							...(settings.script ? { npm_lifecycle_event: settings.script } : {}),
							NO_COLOR: "1",
						},
					});
				} catch (error) {
					reserved.delete(port);
					throw error;
				}
			})();
			this.child = p;
			p.once("exit", () => this.unshare());
			p.once("error", () => {
				failure = "Impossible de lancer Node.js. Vérifie son installation et ses permissions.";
			});
			p.once("close", () => {
				this.unshare();
				reserved.delete(port);
				this.child = undefined;
				if (this.status.phase === "stopping") this.report("idle");
				else this.report("error", failure);
			});
			for (let i = 0; i < 80 && this.child === p && !this.closed; i++) {
				await delay(150);
				if (this.child !== p) return;
				try {
					const r = await fetch(url, { signal: AbortSignal.timeout(600), redirect: "manual" });
					await r.body?.cancel();
					if (this.child === p && !this.closed) {
						let lanUrl = "",
							detail = "";
						if (settings.lan) {
							try {
								lanUrl = await this.listen(settings, url);
							} catch {
								detail =
									"Partage indisponible. Vite reste accessible en local. Décoche puis recoche pour réessayer.";
							}
						}
						if (this.child === p && !this.closed) this.report("running", detail, url, lanUrl);
						return;
					}
				} catch {
					/* not listening yet */
				}
			}
			if (this.child === p && !this.closed) {
				await this.halt();
				this.report("error", "Délai dépassé");
			}
		} catch (error) {
			this.report(
				"error",
				error instanceof ProjectError || error instanceof NetworkError
					? error.message
					: "Impossible de démarrer le projet. Vérifie le dossier et les permissions.",
			);
		} finally {
			this.busy = false;
		}
	}
}
