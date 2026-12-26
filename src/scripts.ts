import { readFile, stat } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

// Read npm conventions as data, never evaluate shell expressions or run lifecycle hooks.
function words(command: string) {
	const tokens: string[] = [];
	const pattern = /\s*((?:[^\s"'`$;&|<>\\]+|"[^"`$\\]*"|'[^']*')+)/gy;
	const input = command.trim();
	while (pattern.lastIndex < input.length) {
		const match = pattern.exec(input);
		if (!match) return null;
		tokens.push(match[1].replace(/"([^"]*)"|'([^']*)'/g, (_, a, b) => a ?? b));
	}
	return tokens;
}
function route(value: string) {
	const base = "http://127.0.0.1";
	if (value.includes("\\") || value.startsWith("//")) return null;
	try {
		const u = new URL(value, base);
		if (
			!["http:", "https:"].includes(u.protocol) ||
			!["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) ||
			u.username ||
			u.password
		)
			return null;
		return u.pathname + u.search + u.hash;
	} catch {
		return null;
	}
}
function profile(
	name: string,
	scripts: Record<string, unknown>,
	seen = new Set<string>(),
): { args: string[]; path: string } | null {
	const command = scripts[name];
	if (typeof command !== "string" || seen.has(name) || seen.size >= 8) return null;
	seen.add(name);
	if (command.length > 8192 || /[\r\n]/.test(command)) return null;
	// A standalone macOS open command is just another preview destination.
	const opener =
		command.match(/^\s*open\s+(\S+)\s*&&\s*(.+)$/) ?? command.match(/^(.+?)\s+(?:&&|&)\s+open\s+(\S+)\s*$/);
	let destination = "";
	let viteCommand = command;
	if (opener) {
		const first = command.trimStart().startsWith("open ");
		const target = words(opener[first ? 1 : 2]);
		if (target?.length !== 1) return null;
		const parsed = route(target[0]);
		if (!parsed) return null;
		destination = parsed;
		viteCommand = opener[first ? 2 : 1];
	}
	const tokens = words(viteCommand);
	if (!tokens) return null;
	let path = "";
	const args: string[] = [];
	const executable = tokens.shift();
	if (executable === "npm" && tokens.shift() === "run") {
		const target = tokens.shift();
		if (!target || !/^dev(?:$|:.+)/.test(target)) return null;
		const alias = profile(target, scripts, seen);
		if (!alias) return null;
		path = alias.path;
		args.push(...alias.args);
		if (tokens.length && tokens.shift() !== "--") return null;
	} else if (!["vite", "./node_modules/.bin/vite"].includes(executable ?? "")) return null;
	if (tokens[0] === "dev" || tokens[0] === "serve") tokens.shift();
	if (["build", "preview", "optimize"].includes(tokens[0])) return null;
	while (tokens.length) {
		const arg = tokens.shift() ?? "";
		const flag = arg.split("=")[0];
		if (flag === "--open" || flag === "--host" || flag === "--port") {
			const value = arg.includes("=")
				? arg.slice(flag.length + 1)
				: tokens.length && !tokens[0].startsWith("-")
					? tokens.shift()
					: undefined;
			if (flag === "--open") {
				const parsed = route(value || "/");
				if (!parsed) return null;
				path = parsed;
			}
		} else if (!["--strictPort", "--no-open", "--no-strictPort"].includes(flag)) args.push(arg);
	}
	return { args, path: destination || path };
}
export async function profiles(folder: string) {
	if (!isAbsolute(folder)) return [];
	const file = join(folder, "package.json");
	try {
		const info = await stat(file);
		if (!info.isFile() || info.size > 1024 * 1024) return [];
		const scripts = JSON.parse(await readFile(file, "utf8"))?.scripts;
		if (!scripts || typeof scripts !== "object" || Array.isArray(scripts)) return [];
		return Object.keys(scripts)
			.filter((name) => /^dev(?::.+)?$/.test(name) && name.length <= 256 && typeof scripts[name] === "string")
			.map((name) => ({ name, launch: profile(name, scripts) }));
	} catch {
		return [];
	}
}
