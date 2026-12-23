import { networkInterfaces } from "node:os";
import { checkValue } from "@earendil-works/pi-roam/v1";
import { Config, type Settings } from "./contract.ts";

export class NetworkError extends Error {}

// Interface names are opaque: never assume a transport, priority or default route.
export function interfaces(
	source: Record<
		string,
		readonly { family: string; internal: boolean; address: string }[] | undefined
	> = networkInterfaces(),
) {
	return Object.entries(source)
		.flatMap(([name, rows]) => {
			return (rows ?? [])
				.filter(
					(row) =>
						!row.internal &&
						row.family === "IPv4" &&
						/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(row.address),
				)
				.map(({ address }) => ({ name, address, id: `${name}@${address}` }));
		})
		.sort((a, b) => a.name.localeCompare(b.name));
}
export function bindAddress(settings: Pick<Settings, "lan" | "binding">, available = interfaces()) {
	if (!settings.lan) return "127.0.0.1";
	const match = available.find((row) => row.id === settings.binding);
	if (!match)
		throw new NetworkError("Interface absente ou adresse modifiée. Choisis une interface privée dans les réglages.");
	return match.address;
}
function validSettings(value: unknown): value is Settings {
	return checkValue(Config, value) === undefined;
}
// v2 already pins the LAN interface. The new script field is optional.
export function migrateProject(old: unknown, from: number): Settings {
	if (from === 2 && validSettings(old)) return old;
	// v1 had no pinned interface: never silently share on a new network.
	if (
		from !== 1 ||
		!old ||
		typeof old !== "object" ||
		!("folder" in old) ||
		typeof old.folder !== "string" ||
		!("port" in old) ||
		typeof old.port !== "number"
	)
		throw Error("Unsupported Vite settings");
	return { folder: old.folder, port: old.port, lan: false };
}
