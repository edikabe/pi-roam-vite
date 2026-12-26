import { withAbortSignal } from "@earendil-works/pi-roam/v1";
import { ConversationChoice } from "@earendil-works/pi-roam/v1/sessions";
import { ArrowUpwardIcon, AutoAwesomeIcon, useAction, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useEffectEvent, useState } from "react";
import { type Mark, targets } from "./annotations.ts";
import { type Box, png } from "./capture.ts";
import { composerFor, type Destination } from "./delivery.tsx";
import { messages } from "./messages.ts";
import styles from "./panel.module.css";
import { type Answer, Suggestions } from "./suggestions.ts";

const choiceRead = ["model", "archived"] as const;
const noRead = [] as const;
type Props = {
	target: Destination;
	field: HTMLElement;
	image: HTMLImageElement;
	box: Box;
	marks?: readonly Mark[];
	project: string;
	profile: string;
	pick: (prompt: string) => void;
};
export function Ideas({ target, field, image, box, marks = [], project, profile, pick }: Props) {
	const { t, locale } = useMessages(messages);
	const params = { session: target.session, conversation: target.conversation };
	const chosen = useHeld(ConversationChoice, params, choiceRead);
	const remote = useHeld(Suggestions, params, noRead);
	const choice = chosen.kind === "ready" && !chosen.held.data.archived ? chosen.held.data.model : null;
	const api = remote.kind === "ready" ? remote.held.can.send : undefined;
	const { overlap } = useAction(api);
	const [answer, setAnswer] = useState<Answer>();
	const [first, setFirst] = useState<string>();
	const language = locale?.startsWith("fr") ? "fr" : "en";
	const key = choice && JSON.stringify([choice.provider, choice.model]);
	const run = useEffectEvent(async (signal: AbortSignal) => {
		if (!api || !choice || !key || first) return;
		const live = () => {
			const current = composerFor(field);
			return (
				!signal.aborted &&
				current?.actions === target.actions &&
				current.session === target.session &&
				current.conversation === target.conversation
			);
		};
		if (!live()) return;
		try {
			const crop = await png(image, box, 576, marks);
			const bytes = new Uint8Array(await crop.arrayBuffer());
			if (!live()) return;
			setFirst(key);
			const result = await overlap((ctx) =>
				api.suggest(
					{
						image: bytes,
						targets: targets(box, marks),
						choice,
						language,
						project: project.slice(0, 100),
						profile: profile.slice(0, 100),
					},
					withAbortSignal(signal, ctx),
				),
			);
			if (live()) setAnswer(result.kind === "done" ? result.value : { status: "unavailable", ideas: [] });
		} catch {
			if (live()) setAnswer({ status: "unavailable", ideas: [] });
		}
	});
	useEffect(() => {
		if (!api || !key) return;
		const controller = new AbortController();
		const timer = setTimeout(() => void run(controller.signal), 650);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [api, key]);
	if (first && first !== key) return <small>{t("changedModel")}</small>;
	if (!api || !choice) return null;
	if (!answer)
		return (
			<output className={styles.analysis} aria-live="polite" aria-atomic="true">
				<span className={styles.spinner} aria-hidden="true">
					<AutoAwesomeIcon />
				</span>
				<span className={styles.analysisText}>
					<strong>{t(first ? "analyzing" : "preparingIdeas")}</strong>
					<small title={choice.model}>{choice.model}</small>
				</span>
			</output>
		);
	if (!answer.ideas.length) return <small>{t(answer.status === "textOnly" ? "textOnly" : "noIdeas")}</small>;
	return (
		<div className={styles.ideas}>
			{answer.ideas.map((idea) => (
				<button type="button" key={idea.prompt} title={t("sendIdea")} onClick={() => pick(idea.prompt)}>
					<span>{idea.prompt}</span>
					<ArrowUpwardIcon />
				</button>
			))}
		</div>
	);
}
