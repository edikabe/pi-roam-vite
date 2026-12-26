import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, realpathSync, statSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import type { Settings } from "./contract.ts";

import { createDemo } from "./demo.ts";
import { type Detail, english, invalidRequest, type Phase } from "./messages.ts";
import { bindAddress, interfaces, NetworkError } from "./network.ts";

import { previewConfig } from "./preview-bridge.ts";
import { openRelay } from "./relay.ts";

import { profiles } from "./scripts.ts";

class ProjectError extends Error {
	readonly key: Detail;
	constructor(key: Detail) {
		super(english(key));
		this.key = key;
	}
}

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
		// An unavailable optional interface must not prevent a local-only start.
		s.once("error", (error: NodeJS.ErrnoException) =>
			resolve(host !== "127.0.0.1" && (error.code === "EADDRNOTAVAIL" || error.code === "EAFNOSUPPORT")),
		);
		s.listen(port, host, () => s.close(() => resolve(true)));
	});
}
function cli(folder: string) {
	if (!isAbsolute(folder) || !statSync(folder, { throwIfNoEntry: false })?.isDirectory())
		throw new ProjectError("folderMissing");
	const root = realpathSync(folder);
	if (root === dirname(root) || root === realpathSync(homedir())) throw new ProjectError("folderRoot");
	let current = root;
	while (true) {
		const file = join(current, "node_modules/vite/bin/vite.js");
		if (existsSync(file)) return file;
		const parent = dirname(current);
		if (parent === current) throw new ProjectError("viteMissing");
		current = parent;
	}
}
export class Runner {
	private readonly manifest: string | undefined;
	constructor(manifest?: string) {
		this.manifest = manifest;
	}
	child?: ChildProcess;
	private example?: ReturnType<typeof createDemo>;
	private restarting = false;
	get demo() {
		return this.example?.settings;
	}
	private clearDemo() {
		const example = this.example;
		this.example = undefined;
		example?.cleanup();
	}
	startedAt = 0;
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
			throw new ProjectError("viteStopped");
		}
		this.closeRelay = close;
		return url.replace("http://127.0.0.1:", `http://${address}:`);
	}
	async share(settings: Settings, save: () => Promise<void>) {
		if (this.busy || this.closed || this.status.phase !== "running") throw invalidRequest("unavailable");
		const { url } = this.status;
		this.busy = true;
		try {
			this.unshare();
			this.report("running", "", url);
			if (this.example) this.example.settings = settings;
			else await save();
			if (this.closed || !this.child) return;
			const lanUrl = settings.lan ? await this.listen(settings, url) : "";
			this.report("running", "", url, lanUrl);
		} catch {
			if (this.child && !this.closed) this.report("running", "sharingStopped", url);
		} finally {
			this.busy = false;
		}
	}
	busy = false;
	closed = false;
	report(phase: Phase, detail: Detail | "" = "", url = "", lanUrl = "") {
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
		mode: "start" | "stop" | "restart" | "demo",
		saved: Settings,
		ports: number[],
		beforeStart?: () => Promise<void>,
	) {
		if (this.busy || this.closed) throw invalidRequest("busy");
		this.busy = true;
		try {
			if (mode === "restart" || mode === "stop") {
				this.restarting = mode === "restart";
				try {
					await this.halt();
				} finally {
					this.restarting = false;
				}
			}
			if (mode === "stop" || this.child || this.closed) return;
			if (mode === "demo") {
				if (!this.manifest) throw new ProjectError("demoMissing");
				try {
					this.example = createDemo(this.manifest);
				} catch {
					throw new ProjectError("demoMissing");
				}
			}
			const settings = this.demo ?? saved;
			const launch = settings.script
				? (await profiles(settings.folder)).find((p) => p.name === settings.script)?.launch
				: { args: [], path: "" };
			if (!launch) throw new ProjectError("scriptUnavailable");
			if (this.closed) return;
			if (beforeStart) {
				try {
					await beforeStart();
				} catch {
					throw new ProjectError("saveFailed");
				}
				if (this.closed) return;
			}
			const { folder } = settings;
			const host = "127.0.0.1";
			if (!node) throw new ProjectError("nodeMissing");
			const script = this.example?.cli ?? cli(folder);
			this.report("starting");
			const start = settings.port ? ports.indexOf(settings.port) : 0;
			if (start < 0) throw new ProjectError("portUnavailable");
			const lan = settings.lan ? interfaces().find((row) => row.id === settings.binding)?.address : undefined;
			let port = 0;
			// Check each allowed port at most once, reserving it across async probes.
			for (let offset = 0; offset < ports.length; offset++) {
				const n = ports[(start + offset) % ports.length];
				if (reserved.has(n)) continue;
				reserved.add(n);
				if ((await available(host, n)) && (await available("::1", n)) && (!lan || (await available(lan, n)))) {
					port = n;
					break;
				}
				reserved.delete(n);
			}
			if (!port) throw new ProjectError("portUnavailable");
			if (this.closed) {
				reserved.delete(port);
				return;
			}
			const url = `http://${host}:${port}${launch.path}`;
			let failure: Detail = "viteExited";
			let bridge: ReturnType<typeof previewConfig>;
			const p = (() => {
				try {
					bridge = this.manifest ? previewConfig(script, folder, launch.args, this.manifest) : undefined;
					return spawn(
						node,
						[script, ...(bridge?.args ?? launch.args), "--host", host, "--port", String(port), "--strictPort"],
						{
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
						},
					);
				} catch (error) {
					bridge?.cleanup();
					reserved.delete(port);
					throw error;
				}
			})();
			this.child = p;
			this.startedAt = Date.now();
			p.once("exit", () => this.unshare());
			p.once("error", () => {
				failure = "nodeFailed";
			});
			p.once("close", () => {
				bridge?.cleanup();
				this.unshare();
				reserved.delete(port);
				this.child = undefined;
				if (!this.restarting) this.clearDemo();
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
						let lanUrl = "";
						let detail: Detail | "" = "";
						if (settings.lan) {
							try {
								lanUrl = await this.listen(settings, url);
							} catch {
								detail = "sharingFailed";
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
				this.report("error", "timedOut");
			}
		} catch (error) {
			this.report(
				"error",
				error instanceof ProjectError
					? error.key
					: error instanceof NetworkError
						? "interfaceChanged"
						: "startFailed",
			);
		} finally {
			this.busy = false;
			if (!this.child) this.clearDemo();
		}
	}
}
