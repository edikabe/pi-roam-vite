import { BoltIcon, ErrorLine, RowList, SwitchRow, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { messages } from "../messages.ts";
import { showStatus } from "./model.ts";

export function VitePreferences() {
	const { t } = useMessages(messages);
	const [enabled, save] = usePreference(showStatus);
	const action = useAction();
	return (
		<>
			<RowList>
				<SwitchRow
					Icon={BoltIcon}
					label={t("showSidebarStatus")}
					description={t("sidebarStatusHint")}
					checked={enabled}
					disabled={action.pending}
					onChange={(next) => action.run((ctx) => save(next, ctx))}
				/>
			</RowList>
			<ErrorLine text={action.error} />
		</>
	);
}
