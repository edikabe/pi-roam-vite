import { bool, defineFacet, int, obj, opt, str } from "@earendil-works/pi-roam/v1";
import { chord } from "@earendil-works/pi-roam/v1/worker";
import {
	answered,
	defineTool,
	getThingWith,
	makeAsAgents,
	thingTools,
} from "@earendil-works/pi-roam/v1/worker/harness";
import { Config, Dashboard, DashboardId, Instances, Networks, Server, ServerId, Status } from "./contract.ts";
import { english, statusText } from "./messages.ts";
import { serveSuggestions } from "./vision.ts";

const options = { folder: opt(str()), port: opt(int()), lan: opt(bool()), binding: opt(str()) };
export default defineFacet((host, self) => {
	serveSuggestions(host, self);
	thingTools(self, Dashboard, {
		description: "Vite Dashboard: running servers managed by this plugin and visible to this caller.",
		tools: ({ here }) => [
			defineTool({
				name: "make",
				description: "Create a Vite dashboard in this session. It does not start or stop servers.",
				parameters: obj({}),
				structuredOutputSchema: obj({ thing: DashboardId }),
				execute: async (_, _api, context) =>
					answered({
						thing: await chord(
							(ctx) => makeAsAgents(here, undefined, Dashboard, { name: "Vite Dashboard", input: {} }, ctx),
							context,
						),
					}),
			}),
			defineTool({
				name: "list",
				description:
					"List running Vite instances visible to this agent from a dashboard. Use the returned thing IDs with the Vite server tools.",
				parameters: obj({ thing: DashboardId }),
				structuredOutputSchema: Instances,
				replay: "safe",
				execute: async ({ thing }, _api, context) =>
					answered(
						await chord(
							async (ctx) => (await getThingWith(Dashboard, thing, "control", ctx)).instances({}, ctx),
							context,
						),
					),
			}),
		],
	});
	thingTools(self, Server, {
		description: "Local Vite projects: preview and control one trusted project per panel.",
		tools: ({ here, agent }) => [
			defineTool({
				name: "make",
				description:
					"Create a Vite panel in this session for the current local folder or an absolute folder. Does not launch. Port 0 (automatic) or preferred port 5173–5192. Busy ports are skipped. Local by default. For LAN set lan:true and binding to the exact id from networks.",
				parameters: obj(options),
				structuredOutputSchema: obj({ thing: ServerId }),
				execute: async (args, _api, context) =>
					answered({
						thing: await chord((ctx) => {
							const loc = agent.location.value;
							const folder = args.folder ?? loc?.folder ?? "";
							const project = folder.split("/").filter(Boolean).pop();
							return makeAsAgents(
								here,
								undefined,
								Server,
								{
									name: project ? `${project} · Vite` : "Vite",
									input: {
										machine: loc?.machine ?? "",
										follow: args.folder === undefined && Boolean(loc?.folder),
										config: {
											folder,
											port: args.port ?? 0,
											lan: args.lan ?? false,
											...(args.binding ? { binding: args.binding } : {}),
										},
									},
								},
								ctx,
							);
						}, context),
					}),
			}),
			defineTool({
				name: "configure",
				description:
					"Change a stopped panel (absolute project folder, port 0 or preferred port 5173–5192 with automatic fallback, LAN requires lan:true and binding from networks). Omitted fields unchanged. Requires Work on This device.",
				parameters: obj({ thing: ServerId, ...options }),
				structuredOutputSchema: obj({}),
				execute: async ({ thing, ...args }, _api, context) => {
					await chord(async (ctx) => {
						const ref = await getThingWith(Server, thing, "control", ctx);
						const next = { ...ref.config.value, ...args };
						if (args.lan === false) delete next.binding;
						await ref.configure(next, ctx);
					}, context);
					return answered({});
				},
			}),
			defineTool({
				name: "networks",
				description: "List private LAN interface IDs available to a local panel. Requires Work.",
				parameters: obj({ thing: ServerId }),
				structuredOutputSchema: Networks,
				replay: "safe",
				execute: async ({ thing }, _api, context) =>
					answered(
						await chord(
							async (ctx) => (await getThingWith(Server, thing, "control", ctx)).networks({}, ctx),
							context,
						),
					),
			}),
			defineTool({
				name: "status",
				description: "Read the project settings, URL and server state of a Vite panel.",
				parameters: obj({ thing: ServerId }),
				structuredOutputSchema: obj({ config: Config, status: Status }),
				replay: "safe",
				execute: async ({ thing }, _api, context) =>
					answered(
						await chord(async (ctx) => {
							const ref = await getThingWith(Server, thing, "read", ctx);
							const status = ref.status.value;
							return {
								config: ref.config.value,
								status: { ...status, detail: statusText(english, status.detail) },
							};
						}, context),
					),
			}),
			...(["start", "stop", "restart"] as const).map((name) =>
				defineTool({
					name,
					description: `${name} this Vite panel on This device. Only run trusted projects. Needs Work.`,
					parameters: obj({ thing: ServerId }),
					structuredOutputSchema: obj({}),
					execute: async ({ thing }, _api, context) => {
						await chord(async (ctx) => (await getThingWith(Server, thing, "control", ctx))[name](ctx), context);
						return answered({});
					},
				}),
			),
		],
	});
});
