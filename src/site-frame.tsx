import { RefreshIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { messages } from "./messages.ts";
import styles from "./panel.module.css";
import { Action } from "./ui.tsx";

// A hot-loaded plugin cannot update the CSP of a document already open in WebKit.
export function SiteFrame({ url, name }: { url: string; name: string }) {
	const { t } = useMessages(messages);
	const [phase, setPhase] = useState<"waiting" | "ready" | "blocked">("waiting");
	useEffect(() => {
		const onViolation = (event: SecurityPolicyViolationEvent) => {
			if (
				event.disposition === "report" ||
				!["frame-src", "child-src", "default-src"].includes(event.effectiveDirective)
			)
				return;
			if (event.blockedURI === url || event.blockedURI === `${url}/`) setPhase("blocked");
		};
		document.addEventListener("securitypolicyviolation", onViolation);
		setPhase("ready");
		return () => document.removeEventListener("securitypolicyviolation", onViolation);
	}, [url]);
	if (phase === "waiting") return <output>{t("loading")}</output>;
	if (phase === "blocked")
		return (
			<div role="alert">
				<p>{t("blocked")}</p>
				<Action iconStart={<RefreshIcon />} onClick={() => window.location.reload()}>
					{t("reloadPi")}
				</Action>
			</div>
		);
	return (
		<iframe
			title={t("frameTitle", name)}
			src={url}
			sandbox="allow-scripts allow-same-origin"
			allow="autoplay; fullscreen"
			referrerPolicy="no-referrer"
			className={styles.site}
		/>
	);
}
