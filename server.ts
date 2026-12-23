import {
	type Caller,
	type Ctx,
	contribute,
	defineFacet,
	forbidden,
	invalid,
	type PiRoamPrincipal,
	untilAborted,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { Http, OneThing, Things, thingServer } from "@earendil-works/pi-roam/v1/server";
import { machineAnswer, machineAvailable } from "@earendil-works/pi-roam/v1/server/environments";
import { Config, empty, ports, Server, type Settings } from "./contract.ts";
import { bindAddress, interfaces, migrateProject } from "./network.ts";
import { vite } from "./plugin.ts";
import { Runner } from "./runner.ts";

import { profiles } from "./scripts.ts";

const Project = vite.thingValue(Server, "project", { version: 3, schema: Config, empty, migrate: migrateProject });
function validate(c: Settings) {
	if (c.lan) {
		try {
			bindAddress(c);
		} catch {
			throw invalid("args", "Choisis une interface privée disponible.");
		}
	} else if (c.binding) throw invalid("args", "Le mode local ne prend pas d’interface.");
	if (c.port !== 0 && !ports.includes(c.port)) throw invalid("args", "Port : 0 ou 5173–5192");
	if (c.folder && !c.folder.startsWith("/")) throw invalid("args", "Chemin absolu requis");
}
async function check(caller: Caller, workspace: WorkspaceId, ctx: Ctx<PiRoamPrincipal>) {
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
		throw forbidden("Accès à cette machine requis");
}
export default defineFacet((host) => {
	const runners = new Map<string, Runner>();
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
		values: [Project],
		making: async ({ thing, input, by, workspace }, ctx) => {
			if (by.kind !== "person" && by.kind !== "agent")
				throw forbidden("Création réservée aux personnes et agents autorisés");
			await check(by, workspace, ctx);
			const c = input.config ?? empty;
			validate(c);
			if (input.machine && input.machine !== (await ctx.get(OneThing, { kind: ThisDevice.name })).thing.value)
				throw invalid("args", "Cette machine n’est pas locale");
			await Project.start(thing, c, ctx);
		},
		deleted: async (thing) => {
			await runners.get(thing)?.dispose();
			runners.delete(thing);
		},
		implement: ({ self, thing, workspace, caller }) => {
			const runner = runners.get(thing) ?? new Runner();
			runners.set(thing, runner);
			const project = Project.at(self, thing);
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
				await runner.run(mode, project.value.value, ports);
				return null;
			};
			return {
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
					if (runner.status.phase !== "running" || runner.busy)
						throw invalid("args", "Attends le démarrage de Vite.");
					const { folder, port, script } = project.value.value;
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
				config: () => project.value,
				status: () => self.derive([state], ([s]) => s),
				start: run("start"),
				stop: run("stop"),
				restart: run("restart"),
				launch: async (c, ctx) => {
					await check(caller, workspace, ctx);
					validate(c);
					if (!c.folder) throw invalid("args", "Choisis un dossier de projet.");
					if (runner.busy || runner.child) throw invalid("args", "Vite est déjà actif.");
					await runner.run("start", c, ports, async () => {
						await project.update(() => c, ctx);
					});
					return null;
				},
				configure: async (c, ctx) => {
					await check(caller, workspace, ctx);
					validate(c);
					if (runner.busy || runner.child) throw invalid("args", "Arrête Vite avant de modifier le projet");
					runner.busy = true;
					try {
						await project.update(() => c, ctx);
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
