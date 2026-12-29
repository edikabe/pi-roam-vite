import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { MonitoringIcon, thingPage } from "@earendil-works/pi-roam/v1/web";
import { composerPart, SessionParts } from "@earendil-works/pi-roam/v1/web/transcript";
import { Dashboard, Overview, Preview, Server } from "./contract.ts";
import { DashboardPage } from "./dashboard.tsx";
import { DraftLink } from "./delivery.tsx";
import { projectEntry } from "./island-view.tsx";
import { messages } from "./messages.ts";
import { vite } from "./plugin.ts";
import { Screen } from "./preview.tsx";

export default defineFacet((_host, self) => {
	self.contribute(SessionParts, [projectEntry]);
	composerPart(self, { slot: "controls", part: vite.id("draft-link"), component: DraftLink });
	thingPage(self, Server, {
		title: messages.message("title"),
		icon: MonitoringIcon,
		views: [
			{
				id: Preview,
				title: messages.message("view"),
				area: "main",
				component: Screen,
				read: ["status", "config", "isDemo"],
			},
		],
	});
	thingPage(self, Dashboard, {
		title: messages.message("dashboard"),
		icon: MonitoringIcon,
		views: [{ id: Overview, title: messages.message("servers"), area: "main", component: DashboardPage, read: [] }],
	});
	self.contribute(Translations, messages.translations);
});
