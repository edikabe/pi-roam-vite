import { allow, constant, deny, type FacetHost, type PiRoamPrincipal, until } from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { callerKey, givesTo, OneThing, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { machineAvailable } from "@earendil-works/pi-roam/v1/server/environments";
import { AgentKind } from "@earendil-works/pi-roam/v1/sessions";
import { isViteProject } from "./detect-project.ts";
import { Discovery } from "./discovery.ts";
import { messages } from "./messages.ts";

export function serveDiscovery(host: FacetHost<PiRoamPrincipal>) {
	host.serve(
		Discovery,
		({ session }, _principal, { agent, machine }) => ({
			detect: async (expected, ctx) => {
				if (expected.machine !== machine) return false;
				const ref = await ctx.get(AgentKind.contract, { workspace: session, thing: agent });
				try {
					// The page can identify a stale result, not choose which folder the server reads.
					const location = await until(ref.location, (value) => value !== undefined, ctx);
					return (
						location?.machine === machine && location.folder === expected.folder && isViteProject(location.folder)
					);
				} finally {
					ref.release();
				}
			},
		}),
		{
			admit: ({ session }, principal, self) => {
				const refused = deny(
					"Vite discovery requires session and device access.",
					messages.message("deviceRequired"),
				);
				if (principal.kind !== "person") return constant(refused);
				const access = self.get(SessionAccess, { session, callerKey: callerKey(principal) }).answer;
				const local = self.get(OneThing, { kind: ThisDevice.name }).thing;
				const grants = givesTo(self, session, principal);
				return self.derive([access, local, grants], ([answer, machine, given]) =>
					answer?.ticks.includes("send") && machine && machineAvailable(principal, given[machine])
						? allow({ agent: answer.agentThing, machine })
						: refused,
				);
			},
		},
	);
}
