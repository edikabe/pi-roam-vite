import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
	type Caller,
	type Ctx,
	callerKeyOf,
	type PiRoamPrincipal,
	sessionOf,
	until,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { AgentKind } from "@earendil-works/pi-roam/v1/sessions";
import type { Settings } from "./contract.ts";
import { isViteProject } from "./detect-project.ts";

// Always use the panel's own session, never the session that opened a link.
export async function sessionFolder(
	caller: Caller,
	workspace: WorkspaceId,
	ctx: Ctx<PiRoamPrincipal>,
): Promise<string> {
	const session = sessionOf(workspace);
	const access = (await ctx.get(SessionAccess, { session, callerKey: callerKeyOf(caller) })).answer.value;
	if (!access?.ticks.includes("send")) return "";
	const machine = (await ctx.get(OneThing, { kind: ThisDevice.name })).thing.value;
	const ref = await ctx.get(AgentKind.contract, { workspace, thing: access.agentThing });
	try {
		// A main conversation can override the session default, including “nowhere”.
		const settings = await until(ref.settings, () => true, ctx);
		const override = settings.rows.find((row) => row.conversation === ref.main.value)?.location;
		const location = effectiveLocation(ref.location.value, override);
		return machine && location?.machine === machine && (await isViteProject(location.folder)) ? location.folder : "";
	} finally {
		ref.release();
	}
}
export async function branch(folder: string) {
	if (!folder.startsWith("/")) return "";
	try {
		const { stdout } = await promisify(execFile)("git", ["symbolic-ref", "--quiet", "--short", "HEAD"], {
			cwd: folder,
			timeout: 1500,
			maxBuffer: 4096,
			env: {
				PATH: process.env.PATH,
				GIT_OPTIONAL_LOCKS: "0",
				GIT_CONFIG_NOSYSTEM: "1",
				GIT_CONFIG_GLOBAL: "/dev/null",
			},
		});
		return stdout.trim();
	} catch {
		return "";
	}
}
export function retarget(saved: Settings, folder: string): Settings {
	// A new worktree must not inherit network exposure or a different app's profile.
	return saved.folder === folder ? saved : { folder, port: saved.port, lan: false };
}

export function effectiveLocation<T>(fallback: T | null, override: T | null | undefined) {
	return override === undefined ? fallback : override;
}
