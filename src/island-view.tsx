import { ComputerIcon, OpenInNewIcon, useMessages, useThing } from "@earendil-works/pi-roam/v1/web";
import { sidePart } from "@earendil-works/pi-roam/v1/web/transcript";
import { Server } from "./contract.ts";
import { localProject, route, siteUrl, type Visit } from "./island.ts";
import { ChatLinks } from "./links/chat.tsx";
import { messages } from "./messages.ts";
import styles from "./panel.module.css";
import { ProjectView } from "./project-link.tsx";
import { SiteFrame } from "./site-frame.tsx";

// Re-read the panel rather than keeping its previous address. A stopped
// server's port could have been reused by a different project.
function ProjectPreview({ visit }: { visit: Visit }) {
	const { t, locale } = useMessages(messages);
	const hold = useThing(Server, visit.workspace, visit.thing, ["status", "config", "isDemo"]);
	if (hold.kind !== "ready") return <output>{t(hold.kind === "loading" ? "loading" : "unavailable")}</output>;
	const { status, config, isDemo } = hold.held.data;
	if (status.phase !== "running") return <output>{t("viteStopped")}</output>;
	if (!localProject(new URL(location.href), status.url)) return <output>{t("unavailable")}</output>;
	const name = config.folder.split("/").filter(Boolean).pop() || "Vite";
	const url = siteUrl(status.url, isDemo, locale);
	return (
		<div className={styles.panel} data-vite-island="">
			<div className={styles.toolbar}>
				<strong>{name}</strong>
				<a className={styles.address} data-prism-external="" target="_blank" rel="noopener noreferrer" href={url}>
					{t("openBrowser")}
					<OpenInNewIcon />
				</a>
			</div>
			<SiteFrame key={url} url={url} name={name} />
		</div>
	);
}
export const projectEntry = sidePart({
	token: ProjectView,
	route,
	title: messages.message("islandTitle"),
	icon: ComputerIcon,
	opens: "open",
	tabs: "each",
	keepMounted: true,
	// One link handler per Coding area, including before the first panel opens.
	commands: ChatLinks,
	component: function Island({ route }) {
		const { t } = useMessages(messages);
		return route.value ? <ProjectPreview visit={route.value} /> : <output>{t("unavailable")}</output>;
	},
});
