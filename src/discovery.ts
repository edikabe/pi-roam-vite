import { bool, method, obj, Server, SessionId, ThingId } from "@earendil-works/pi-roam/v1";
import { Location } from "@earendil-works/pi-roam/v1/harness";
import { vite } from "./plugin.ts";

// A session-scoped, read-only probe, independent of the stored panel contract.
export const Discovery = vite.remote("discovery", {
	version: 1,
	params: { session: SessionId },
	hostAddress: () => Server(),
	admission: obj({ agent: ThingId, machine: ThingId }),
	state: {},
	methods: { detect: method(Location, bool()) },
});
