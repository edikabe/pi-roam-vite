import type { Context, MessageData } from "@earendil-works/pi-roam/v1";
import { type Action, messageOf, useAction, useMessageText } from "@earendil-works/pi-roam/v1/web";
import { useRef, useState } from "react";
// useAction stores a rendered string. Keep the latest refusal's data as well,
// so switching languages updates it without retrying a server operation.
export function usePanelAction(held: Parameters<typeof useAction>[0]): Action {
	const action = useAction(held);
	const text = useMessageText();
	const [failure, setFailure] = useState<MessageData>();
	const latest = useRef(0);
	function capture<T>(call: (ctx: Context) => T | Promise<T>) {
		return async (ctx: Context) => {
			const request = ++latest.current;
			try {
				return await call(ctx);
			} catch (error) {
				if (request === latest.current) setFailure(messageOf(error));
				throw error;
			}
		};
	}
	return {
		pending: action.pending,
		error: action.error && failure ? text(failure) : action.error,
		run: (call) => action.run(capture(call)),
		overlap: (call) => action.overlap(capture(call)),
	};
}
