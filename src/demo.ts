import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { Settings } from "./contract.ts";

// Serve only this panel's disposable copy, never the plugin checkout or the user's project.
export function createDemo(manifest: string) {
	const vite = createRequire(manifest).resolve("vite/package.json");
	const cli = join(dirname(vite), "bin/vite.js");
	const root = mkdtempSync(join(tmpdir(), "vite-demo-"));
	const folder = join(root, "Alto");
	const cleanup = () => {
		try {
			rmSync(root, { recursive: true, force: true, maxRetries: 2 });
		} catch {
			// A filesystem error during child close must not interrupt the host or hide the server's status.
			process.emitWarning("Could not remove a temporary Alto demo directory.");
		}
	};
	try {
		mkdirSync(folder);
		for (const file of ["index.html", "style.css", "main.js", "package.json"]) {
			copyFileSync(join(dirname(manifest), "example", file), join(folder, file));
		}
		const settings: Settings = { folder, port: 0, lan: false, script: "dev" };
		return { settings, cli, cleanup };
	} catch (error) {
		cleanup();
		throw error;
	}
}
