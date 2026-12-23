import { arr, bool, editor, type IdOf, int, method, nul, obj, opt, type Static, str } from "@earendil-works/pi-roam/v1";
import { vite } from "./plugin.ts";
export const messages = vite.messages({
	en: { title: "Vite Dev Server", view: "Preview", read: "See preview", control: "Manage local Vite" },
	fr: { title: "Vite Dev Server", view: "Aperçu", read: "Voir l’aperçu", control: "Piloter Vite sur cet appareil" },
});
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
export const Server = vite.thing("server", {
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
export const ServerId = str<IdOf<typeof Server>>();
