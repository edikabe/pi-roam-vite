import {
	arr,
	bool,
	editor,
	type IdOf,
	int,
	method,
	nul,
	obj,
	opt,
	type Static,
	str,
	type ThingId,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { messages } from "./messages.ts";
import { vite } from "./plugin.ts";
export { messages };
export const Preview = vite.view("preview");
export const Status = obj({ phase: str(), url: str(), lanUrl: str(), detail: str() });
export const ports = Array.from({ length: 20 }, (_, i) => 5173 + i);
export const Networks = obj({ interfaces: arr(obj({ id: str(), name: str(), address: str() })) });
export const DevScripts = obj({ scripts: arr(obj({ name: str(), path: str(), supported: bool() })) });
export const Config = obj({
	folder: str({ max: 4096 }),
	script: opt(str({ max: 256 })),
	port: int({ min: 0, max: 5192 }),
	lan: bool(),
	binding: opt(str({ max: 128 })),
});
export type Settings = Static<typeof Config>;
export const empty: Settings = { folder: "", port: 0, lan: false };
const instanceKey = { thing: str<ThingId>(), startedAt: int() };
const Instance = obj({
	...instanceKey,
	workspace: str<WorkspaceId>(),
	folder: str(),
	script: str(),
	url: str(),
	lanUrl: str(),
	canControl: bool(),
});
export type InstanceRow = Static<typeof Instance>;
export const Instances = obj({ servers: arr(Instance) });
const Operation = obj({ ...instanceKey, restart: bool() });
export type OperationArgs = Static<typeof Operation>;
const dashboardMethods = { instances: method(obj({}), Instances), operate: method(Operation, nul()) };
const ServerV2 = vite.thing("server", {
	version: 2,
	make: { atLeast: editor },
	input: obj({ config: opt(Config), machine: opt(str()) }),
	state: { status: Status, config: Config },
	methods: {
		scripts: method(obj({ folder: str({ max: 4096 }) }), DevScripts),
		share: method(obj({ binding: str({ max: 128 }) }), nul()),
		networks: method(obj({}), Networks),
		start: method(),
		stop: method(),
		restart: method(),
		configure: method(Config, nul()),
		launch: method(Config, nul()),
	},
	ticks: {
		read: { label: messages.message("read"), gives: ["status", "config"], atLeast: editor },
		control: {
			label: messages.message("control"),
			gives: ["read", "start", "stop", "restart", "configure", "launch", "networks", "share", "scripts"],
			atLeast: editor,
		},
	},
});
const controls = [
	"read",
	"start",
	"stop",
	"restart",
	"configure",
	"launch",
	"networks",
	"share",
	"scripts",
	"instances",
	"operate",
] as const;
const ServerV3 = ServerV2.evolve((e) =>
	e.addMembers({ methods: dashboardMethods }).changeTick("control", { gives: controls }),
);
const ServerV4 = ServerV3.evolve((e) =>
	e
		.addMembers({ state: { isDemo: bool() }, methods: { demo: method() } })
		.changeTick("read", { gives: ["status", "config", "isDemo"] })
		.changeTick("control", { gives: [...controls, "demo"] }),
);
export const Target = obj({ folder: str(), session: str(), branch: str(), auto: bool(), startedAt: int() });
export type TargetInfo = Static<typeof Target>;
export const Server = ServerV4.evolve(
	(e) =>
		e
			.addMembers({
				methods: {
					target: method(obj({ follow: opt(bool()), startedAt: opt(int()), expected: opt(str()) }), Target),
					launchTarget: method(obj({ config: Config, auto: bool() }), nul()),
				},
			})
			.changeTick("control", { gives: [...controls, "demo", "target", "launchTarget"] }),
	{ input: obj({ config: opt(Config), machine: opt(str()), follow: opt(bool()) }) },
);
export const ServerId = str<IdOf<typeof Server>>();

export const Overview = vite.view("overview");
export const Dashboard = vite.thing("dashboard", {
	version: 1,
	make: { atLeast: editor },
	state: {},
	methods: dashboardMethods,
	ticks: {
		control: { label: messages.message("dashboardControl"), gives: ["instances", "operate"], atLeast: editor },
	},
});
export const DashboardId = str<IdOf<typeof Dashboard>>();
