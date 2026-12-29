import type { ThingId, WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	AppsIcon,
	ComputerIcon,
	namedContext,
	OpenInNewIcon,
	plugin,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { useSessionSide } from "@earendil-works/pi-roam/v1/web/transcript";
import { useCallback, useContext } from "react";
import { localProject, type Visit } from "./island.ts";
import { messages } from "./messages.ts";
import styles from "./panel.module.css";

// Optional Prism contract. No plugin dependency, DOM probing or cached
// installation flag: the provider exists only in eligible desktop panes.
type Register = (link: HTMLAnchorElement, launch: () => void) => () => void;
const PrismLinks = namedContext<Register | undefined>("edikabe.prism.link-launcher-v1", undefined);
export const ProjectView = plugin("edikabe.vite").sidePart<Visit | undefined>("project");

export function ProjectLink({
	workspace,
	thing,
	url,
	computer = false,
}: {
	workspace: WorkspaceId;
	thing: ThingId;
	url: string;
	computer?: boolean;
}) {
	const register = useContext(PrismLinks);
	const side = useSessionSide();
	const { t } = useMessages(messages);
	const enabled = !!register && !!side && localProject(new URL(location.href), url);
	const ref = useCallback(
		(link: HTMLAnchorElement | null) => {
			if (!link || !register || !side) return;
			return register(link, () => {
				const visit = crypto.getRandomValues(new Uint32Array(2)).join("");
				side.open(ProjectView, { workspace, thing: thing as Visit["thing"], visit });
			});
		},
		[register, side, workspace, thing],
	);
	const hint = enabled ? t("islandHint") : t("openBrowser");
	return (
		<a
			className={styles.address}
			ref={enabled ? ref : undefined}
			href={url}
			target="_blank"
			rel="noopener noreferrer"
			data-vite-project={enabled ? "island" : "browser"}
			data-prism-external={enabled ? undefined : ""}
			title={hint}
			aria-description={hint}
		>
			{computer && <ComputerIcon />}
			{url}
			{enabled ? <AppsIcon /> : <OpenInNewIcon />}
		</a>
	);
}
