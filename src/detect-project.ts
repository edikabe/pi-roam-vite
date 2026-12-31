import { constants } from "node:fs";
import { lstat, open } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, normalize } from "node:path";

const configExtensions = ["js", "ts", "mjs", "mts", "cjs", "cts"];
const limit = 1024 * 1024;
const viteCommand = /^\s*(?:(?:npx|npm exec|pnpm(?: exec)?|yarn|bunx)\s+)?(?:\.\/node_modules\/\.bin\/)?vite(?:\s|$)/;

function record(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function declaresVite(pkg: unknown) {
	if (!record(pkg)) return false;
	for (const deps of [pkg.devDependencies, pkg.dependencies, pkg.optionalDependencies]) {
		if (record(deps) && typeof deps.vite === "string" && deps.vite.trim()) return true;
	}
	return (
		record(pkg.scripts) && Object.values(pkg.scripts).some((cmd) => typeof cmd === "string" && viteCommand.test(cmd))
	);
}

// Opening a session must not follow a manifest symlink, block on a pipe or read unbounded data.
async function manifestMatches(folder: string) {
	const file = await open(
		join(folder, "package.json"),
		constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
	);
	try {
		const stat = await file.stat();
		if (!stat.isFile() || !stat.size || stat.size > limit) return false;
		const buffer = Buffer.alloc(stat.size);
		const { bytesRead } = await file.read(buffer);
		return bytesRead === stat.size && declaresVite(JSON.parse(buffer.toString("utf8")));
	} finally {
		await file.close();
	}
}

// Probe only fixed filenames at the session root. Never import config, run scripts or scan node_modules.
export async function isViteProject(folder: string): Promise<boolean> {
	if (!isAbsolute(folder) || normalize(folder) !== folder || dirname(folder) === folder || folder === homedir())
		return false;
	if (await manifestMatches(folder).catch(() => false)) return true;
	const configs = await Promise.all(
		configExtensions.map((ext) =>
			lstat(join(folder, `vite.config.${ext}`)).then(
				(stat) => stat.isFile(),
				() => false,
			),
		),
	);
	return configs.some(Boolean);
}
