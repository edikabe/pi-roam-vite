import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { BoltIcon, MonitoringIcon, thingPage } from "@earendil-works/pi-roam/v1/web";
import { CodingRailSections } from "@earendil-works/pi-roam/v1/web/coding";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { composerPart, SessionParts } from "@earendil-works/pi-roam/v1/web/transcript";
import { Dashboard, Overview, Preview, Server } from "./contract.ts";
import { DashboardPage } from "./dashboard.tsx";
import { DraftLink } from "./delivery.tsx";
import { projectEntry } from "./island-view.tsx";
import { messages } from "./messages.ts";
import { PanelSuggestion } from "./panel-suggestion.tsx";
import { vite } from "./plugin.ts";
import { Screen } from "./preview.tsx";
import { VitePreferences } from "./sidebar/preferences.tsx";
import { SidebarStatus } from "./sidebar/status.tsx";

export default defineFacet((_host, self) => {
	self.contribute(SessionParts, [projectEntry]);
	self.contribute(CodingRailSections, [
		{ slot: "header", part: vite.id("sidebar-status"), order: 30, component: SidebarStatus },
	]);
	preferenceSection(self, {
		name: "vite",
		title: messages.message("preferences"),
		icon: BoltIcon,
		component: VitePreferences,
	});
	// A phone shows only two contributions before More. Share Vite's existing slot.
	composerPart(self, {
		slot: "controls",
		part: vite.id("draft-link"),
		component: function ViteControls(props) {
			return (
				<>
					<DraftLink {...props} />
					<PanelSuggestion {...props} />
				</>
			);
		},
	});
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
