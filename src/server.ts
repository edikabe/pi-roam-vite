import { pluginFile } from "@earendil-works/chord/plugins";
import {
	type Caller,
	type Ctx,
	callerKeyOf,
	contribute,
	defineFacet,
	isChordError,
	type PiRoamPrincipal,
	str,
	type ThingId,
	ThingPlace,
	untilAborted,
	type WorkspaceId,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { Http, OneThing, serveSelections, Things, thingServer } from "@earendil-works/pi-roam/v1/server";
import { machineAnswer, machineAvailable } from "@earendil-works/pi-roam/v1/server/environments";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import {
	Config,
	Dashboard,
	empty,
	type InstanceRow,
	type OperationArgs,
	ports,
	Server,
	type Settings,
} from "./contract.ts";
import { serveDiscovery } from "./discovery-server.ts";
import { denied, invalidRequest } from "./messages.ts";
import { bindAddress, interfaces, migrateProject } from "./network.ts";
import { vite } from "./plugin.ts";
import { Runner } from "./runner.ts";

import { profiles } from "./scripts.ts";
import { branch, retarget, sessionFolder } from "./session-target.ts";
import { panels, showStatus } from "./sidebar/model.ts";

// Separate from v3 project data: older builds still read every setting. An older
// build changing the folder invalidates this marker rather than losing its choice.
const Following = vite.thingValue(Server, "following", { version: 1, schema: str(), empty: "" });
const Project = vite.thingValue(Server, "project", { version: 3, schema: Config, empty, migrate: migrateProject });
function validate(c: Settings) {
	if (c.lan) {
		try {
			bindAddress(c);
		} catch {
			throw invalidRequest("privateInterface");
		}
	} else if (c.binding) throw invalidRequest("localOnly");
	if (c.port !== 0 && !ports.includes(c.port)) throw invalidRequest("invalidPort");
	if (c.folder && !c.folder.startsWith("/")) throw invalidRequest("absolutePath");
}
async function checkDevice(caller: Caller, workspace: WorkspaceId, ctx: Ctx<PiRoamPrincipal>) {
	const id = (await ctx.get(OneThing, { kind: ThisDevice.name })).thing.value;
	if (
		!id ||
		!machineAvailable(
			caller,
			await machineAnswer(
				await ctx.get(Things, {}),
				caller.kind === "agent" ? caller.session : workspace,
				id,
				caller,
				ctx,
			),
		)
	)
		throw denied("deviceRequired");
}
export default server(checkDevice, () => pluginFile("package.json"));
export function server(check: typeof checkDevice, manifest?: () => string, locate = sessionFolder) {
	return defineFacet((host, self) => {
		serveDiscovery(host);
		serveSelections(host, [panels]);
		self.contribute(Preferences, [showStatus]);
		const runners = new Map<ThingId, Runner>();
		// The registry supplies candidates, never authority. Resolve each panel at its current place for this caller.
		function dashboard(caller: Caller) {
			async function target(thing: ThingId, ctx: Ctx<PiRoamPrincipal>) {
				const runner = runners.get(thing);
				if (!runner || runner.status.phase !== "running") return;
				try {
					const workspace = (await ctx.get(ThingPlace, { thing })).workspace.value;
					const grants = await (await ctx.get(Things, {})).answerOf(
						{ workspace, thing, callerKey: callerKeyOf(caller) },
						ctx,
					);
					if (!grants?.ticks.includes("read") || grants.kind !== Server.name) return;
					const ref = await ctx.get(Server.contract, { workspace, thing });
					const read = withTicks(ref, "read");
					if (!read) return;
					const control = grants.ticks.includes("control") ? withTicks(ref, "control") : undefined;
					return { workspace, runner, read, control };
				} catch (error) {
					if (!isChordError(error, "forbidden")) throw error;
					return;
				}
			}
			return {
				instances: async (_: unknown, ctx: Ctx<PiRoamPrincipal>) => {
					const servers: InstanceRow[] = [];
					for (const thing of runners.keys()) {
						const hit = await target(thing, ctx);
						if (!hit || hit.runner.status.phase !== "running") continue;
						let canControl = !!hit.control;
						if (canControl) {
							try {
								await check(caller, hit.workspace, ctx);
							} catch (e) {
								if (!isChordError(e, "forbidden")) throw e;
								canControl = false;
							}
						}
						if (hit.runner.status.phase !== "running") continue;
						const { folder, script } = hit.read.config.value;
						const { url, lanUrl } = hit.runner.status;
						servers.push({
							thing,
							workspace: hit.workspace,
							startedAt: hit.runner.startedAt,
							folder,
							script: script ?? "",
							url,
							lanUrl,
							canControl,
						});
					}
					return { servers: servers.sort((a, b) => a.startedAt - b.startedAt) };
				},
				operate: async ({ thing, startedAt, restart }: OperationArgs, ctx: Ctx<PiRoamPrincipal>) => {
					const hit = await target(thing, ctx);
					if (!hit?.control) throw invalidRequest("unavailable");
					await check(caller, hit.workspace, ctx);
					if (hit.runner.startedAt !== startedAt || hit.runner.status.phase !== "running" || hit.runner.closed)
						throw invalidRequest("unavailable");
					await hit.runner.run(restart ? "restart" : "stop", hit.read.config.value, ports);
					if (restart && hit.runner.status.phase !== "running") throw invalidRequest("unavailable");
					return null;
				},
			};
		}
		thingServer(host, Dashboard, { implement: ({ caller }) => dashboard(caller) });
		contribute(host, vite.id("frames"), (self) => {
			self.contribute(Http, {
				csp: {
					"frame-src": [...new Set(["127.0.0.1", ...interfaces().map((i) => i.address)])].flatMap((host) =>
						ports.map((p) => `http://${host}:${p}`),
					),
				},
			});
			self.onLive(async (ctx) => {
				try {
					await untilAborted(ctx);
				} finally {
					await Promise.all([...runners.values()].map((r) => r.dispose()));
				}
			});
		});
		thingServer(host, Server, {
			accepts: { 2: {}, 3: {}, 4: {} },
			values: [Project, Following],
			making: async ({ thing, input, by, workspace }, ctx) => {
				if (by.kind !== "person" && by.kind !== "agent") throw denied("cannotCreate");
				await check(by, workspace, ctx);
				const c = input.config ?? empty;
				validate(c);
				if (input.machine && input.machine !== (await ctx.get(OneThing, { kind: ThisDevice.name })).thing.value)
					throw invalidRequest("notLocal");
				await Project.start(thing, c, ctx);
				await Following.start(thing, input.follow ? c.folder : "", ctx);
			},
			deleted: async (thing) => {
				await runners.get(thing)?.dispose();
				runners.delete(thing);
			},
			implement: ({ self, thing, workspace, caller }) => {
				const runner = runners.get(thing) ?? new Runner(manifest?.());
				runners.set(thing, runner);
				const project = Project.at(self, thing);
				const following = Following.at(self, thing);
				const automatic = () =>
					Boolean(following.value.value && following.value.value === project.value.value.folder);
				async function save(c: Settings, auto: boolean, ctx: Ctx<PiRoamPrincipal>) {
					if (!auto && following.value.value) await following.update(() => "", ctx);
					await project.update(() => c, ctx);
					if (auto) await following.update(() => c.folder, ctx);
				}
				async function verifyFolder(expected: string, ctx: Ctx<PiRoamPrincipal>) {
					const session = await locate(caller, workspace, ctx);
					if (!automatic() || !session) throw invalidRequest("folderChanged");
					const saved = project.value.value;
					if (session !== saved.folder) {
						if (runner.busy || runner.child) throw invalidRequest("alreadyRunning");
						runner.busy = true;
						try {
							await save(retarget(saved, session), true, ctx);
							runner.report("idle");
						} finally {
							runner.busy = false;
						}
						// Do not execute code from a newly discovered folder on a stale click.
						throw invalidRequest("folderChanged");
					}
					if (expected !== session) throw invalidRequest("folderChanged");
				}
				async function launch(c: Settings, auto: boolean, ctx: Ctx<PiRoamPrincipal>) {
					await check(caller, workspace, ctx);
					validate(c);
					if (!c.folder) throw invalidRequest("chooseFolder");
					if (auto) await verifyFolder(c.folder, ctx);
					if (runner.busy || runner.child) throw invalidRequest("alreadyRunning");
					await runner.run("start", c, ports, () => save(c, auto, ctx));
					return null;
				}

				const state = self.writable(runner.status);
				self.onLive(async (ctx) => {
					const sync = () => state.set(runner.status);
					runner.listeners.add(sync);
					sync();
					try {
						await untilAborted(ctx);
					} finally {
						runner.listeners.delete(sync);
					}
				});
				const run = (mode: "start" | "stop" | "restart") => async (ctx: Ctx<PiRoamPrincipal>) => {
					await check(caller, workspace, ctx);
					if (mode !== "stop" && !runner.child && automatic()) {
						await verifyFolder(project.value.value.folder, ctx);
					}
					await runner.run(mode, project.value.value, ports);
					return null;
				};
				return {
					...dashboard(caller),
					scripts: async ({ folder }, ctx) => {
						await check(caller, workspace, ctx);
						const rows = await profiles(folder);
						return {
							scripts: rows.map(({ name, launch }) => ({
								name,
								path: launch?.path ?? "",
								supported: Boolean(launch),
							})),
						};
					},
					share: async ({ binding }, ctx) => {
						await check(caller, workspace, ctx);
						if (runner.status.phase !== "running" || runner.busy) throw invalidRequest("waitForVite");
						const { folder, port, script } = runner.demo ?? project.value.value;
						const next = {
							folder,
							port,
							...(script !== undefined ? { script } : {}),
							lan: Boolean(binding),
							...(binding ? { binding } : {}),
						};
						validate(next);
						await runner.share(next, async () => {
							await project.update(() => next, ctx);
						});
						return null;
					},
					networks: async (_, ctx) => {
						await check(caller, workspace, ctx);
						return { interfaces: interfaces() };
					},
					config: () =>
						self.derive([state, project.value], ([s, saved]) =>
							s.phase === "running" ? (runner.demo ?? saved) : saved,
						),
					isDemo: () => self.derive([state], ([s]) => s.phase === "running" && !!runner.demo),
					demo: async (ctx) => {
						await check(caller, workspace, ctx);
						if (runner.busy || runner.child) throw invalidRequest("alreadyRunning");
						await runner.run("demo", empty, ports);
						return null;
					},
					status: () => self.derive([state], ([s]) => s),
					start: run("start"),
					stop: run("stop"),
					restart: run("restart"),
					launch: (c, ctx) => launch(c, false, ctx),
					launchTarget: ({ config, auto }, ctx) => launch(config, auto, ctx),
					target: async ({ follow, startedAt, expected }, ctx) => {
						await check(caller, workspace, ctx);
						const session = await locate(caller, workspace, ctx);
						if (runner.demo) throw invalidRequest("unavailable");
						const auto = follow ?? automatic();
						const change =
							follow !== undefined ||
							(auto && session && session !== project.value.value.folder && !runner.child);
						if (change) {
							if (runner.busy) throw invalidRequest("busy");
							if (auto && (!session || (expected !== undefined && expected !== session)))
								throw invalidRequest("folderChanged");
							if (
								runner.child &&
								(follow !== true ||
									expected !== session ||
									startedAt !== runner.startedAt ||
									runner.status.phase !== "running")
							)
								throw invalidRequest("stopFirst");
							if (startedAt !== undefined && (!runner.child || runner.startedAt !== startedAt))
								throw invalidRequest("unavailable");
							runner.busy = true;
							try {
								if (runner.child) await runner.halt();
								const next = auto ? retarget(project.value.value, session) : project.value.value;
								await save(next, auto, ctx);
								runner.report("idle");
							} finally {
								runner.busy = false;
							}
						}
						const folder = project.value.value.folder;
						return {
							folder,
							session,
							auto: automatic(),
							startedAt: runner.startedAt,
							branch: await branch(folder),
						};
					},
					configure: async (c, ctx) => {
						await check(caller, workspace, ctx);
						validate(c);
						if (runner.busy || runner.child) throw invalidRequest("stopFirst");
						runner.busy = true;
						try {
							await save(c, automatic() && c.folder === project.value.value.folder, ctx);
							runner.report("idle");
							return null;
						} finally {
							runner.busy = false;
						}
					},
				};
			},
		});
	});
}
