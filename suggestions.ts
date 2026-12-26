import {
	arr,
	bytes,
	int,
	method,
	obj,
	oneOf,
	opt,
	Session,
	SessionId,
	type Static,
	str,
} from "@earendil-works/pi-roam/v1";
import { ConversationKey, ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import { vite } from "./plugin.ts";

const percent = int({ min: 0, max: 100 });
const Selection = obj({
	targets: opt(arr(obj({ kind: oneOf("arrow", "circle", "outline"), x: percent, y: percent }), { max: 12 })),
	image: bytes({ min: 1, max: 1600000 }),
	project: str({ max: 100 }),
	profile: str({ max: 100 }),
	language: oneOf("en", "fr"),
	choice: ModelChoice,
});
export type Selection = Static<typeof Selection>;
const Idea = obj({ label: str({ min: 1, max: 72 }), prompt: str({ min: 1, max: 260 }) });
export type Idea = Static<typeof Idea>;
const Answer = obj({ status: oneOf("ok", "textOnly", "unavailable"), ideas: arr(Idea, { max: 3 }) });
export type Answer = Static<typeof Answer>;
export const Suggestions = vite.remote("suggestions", {
	version: 2,
	params: { session: SessionId, conversation: ConversationKey },
	hostAddress: ({ session }) => Session({ session }),
	admission: obj({}),
	state: {},
	methods: { suggest: method(Selection, Answer) },
	ticks: { send: { gives: ["suggest"] } },
});
