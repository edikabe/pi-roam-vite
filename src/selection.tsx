import { AddIcon, AutoAwesomeIcon, CloseIcon, DrawIcon, UndoIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type PointerEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { inside, type Mark, mark, paint, type Tool } from "./annotations.ts";
import { type Box, type Point, pixel, png, rectangle, snapshot } from "./capture.ts";
import { deliverCapture, type Recipient, recipient, useRecipient } from "./delivery.tsx";
import { messages } from "./messages.ts";
import styles from "./panel.module.css";
import { Ideas } from "./suggestion-ui.tsx";
import { Action, Toggle } from "./ui.tsx";

export function Capture({
	frame,
	controls,
	onSelecting,
	project = "",
	profile = "",
}: {
	frame: RefObject<HTMLDivElement | null>;
	controls: RefObject<HTMLDivElement | null>;
	onSelecting: (active: boolean) => void;
	project?: string;
	profile?: string;
}) {
	const [auto, setAuto] = useState(true);
	const { t } = useMessages(messages);
	const [active, setActive] = useState(false);
	const [notice, setNotice] = useState<"captureFailed" | "captureQueued" | "captureAdded">();
	const [attachFailed, setAttachFailed] = useState(false);
	const [source, setSource] = useState("");
	const [saving, setSaving] = useState(false);
	const [ready, setReady] = useState(false);
	const [box, setBox] = useState<Box>();
	const [drawing, setDrawing] = useState(false);
	const origin = useRef<Point>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const [tool, choose] = useState<Tool | "selectBox">("selectBox");
	const [marks, setMarks] = useState<Mark[]>([]);
	const [stroke, setStroke] = useState<Mark>();
	const [revision, update] = useState(0);
	const sending = useRef(false);
	useLayoutEffect(() => {
		const layer = canvas.current;
		if (!layer || !ready) return;
		const ctx = layer.getContext("2d");
		if (!ctx) return;
		ctx.clearRect(0, 0, layer.width, layer.height);
		if (box) paint(ctx, box, stroke ? [...marks, stroke] : marks);
	}, [ready, box, marks, stroke]);
	const image = useRef<HTMLImageElement>(null);
	const request = useRef<AbortController>(null);
	const [link, setLink] = useState<Recipient>();
	const target = useRecipient(link);
	const [docked, setDocked] = useState(false);
	const fileUrl = useRef("");
	const cleanup = useCallback(() => {
		request.current?.abort();
		if (fileUrl.current) URL.revokeObjectURL(fileUrl.current);
		fileUrl.current = "";
	}, []);
	useEffect(() => cleanup, [cleanup]);
	useLayoutEffect(() => {
		if (!active) return;
		onSelecting(true);
		return () => onSelecting(false);
	}, [active, onSelecting]);
	const close = useCallback(() => {
		cleanup();
		sending.current = false;
		setNotice(undefined);
		setAttachFailed(false);
		setActive(false);
		setLink(undefined);
		setDocked(false);
		choose("selectBox");
		setMarks([]);
		setStroke(undefined);
		setSource("");
		setBox(undefined);
		setReady(false);
		setSaving(false);
		setDrawing(false);
		origin.current = null;
	}, [cleanup]);
	useEffect(() => {
		if (!active) return;
		const onEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				close();
			}
		};
		window.addEventListener("keydown", onEscape, true);
		return () => window.removeEventListener("keydown", onEscape, true);
	}, [active, close]);
	async function start() {
		const node = frame.current;
		const iframe = node?.querySelector("iframe");
		if (!node || !iframe || !controls.current) {
			setNotice("captureFailed");
			return;
		}
		setLink(recipient(node));
		const controller = new AbortController();
		request.current = controller;
		setActive(true);
		try {
			const blob = await snapshot(iframe, controller.signal);
			if (controller.signal.aborted) return;
			fileUrl.current = URL.createObjectURL(blob);
			setSource(fileUrl.current);
		} catch {
			if (!controller.signal.aborted) {
				close();
				setNotice("captureFailed");
			}
		}
	}
	function point(event: PointerEvent<HTMLCanvasElement>) {
		const img = image.current;
		if (!img || !ready) return;
		return pixel(
			{ x: event.clientX, y: event.clientY },
			event.currentTarget.getBoundingClientRect(),
			img.naturalWidth,
			img.naturalHeight,
		);
	}
	function move(event: PointerEvent<HTMLCanvasElement>) {
		const p = point(event);
		if (!p || !origin.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
		if (tool === "selectBox") setBox(rectangle(origin.current, p));
		else if (box) setStroke(mark(tool, origin.current, p, box));
	}
	function begin(e: PointerEvent<HTMLCanvasElement>) {
		if (!e.isPrimary || e.button !== 0 || saving) return;
		const p = point(e);
		if (!p || (tool !== "selectBox" && (!box || !inside(p, box)))) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		origin.current = p;
		setDrawing(true);
		if (tool !== "selectBox") {
			move(e);
			return;
		}
		let resizing = false;
		if (box && image.current) {
			const radius = (14 * image.current.naturalWidth) / e.currentTarget.getBoundingClientRect().width;
			for (const x of [box.x, box.x + box.width])
				for (const y of [box.y, box.y + box.height])
					if (Math.hypot(p.x - x, p.y - y) < radius) {
						origin.current = { x: 2 * box.x + box.width - x, y: 2 * box.y + box.height - y };
						resizing = true;
					}
		}
		if (!resizing) setMarks([]);
		move(e);
	}
	function finish(e: PointerEvent<HTMLCanvasElement>) {
		if (!e.isPrimary || !origin.current) return;
		const end = point(e);
		if (tool !== "selectBox" && box && end) {
			const item = mark(tool, origin.current, end, box);
			setMarks((items) => [...items, item]);
		} else if (end && image.current) {
			const selected = rectangle(origin.current, end);
			setBox(selected);
			// If neither side has room for actions, keep them outside the crop.
			const height = image.current.naturalHeight;
			setDocked(
				selected.width > 2 &&
					selected.height > 2 &&
					Math.max(selected.y, height - selected.y - selected.height) < height * 0.33,
			);
		}
		origin.current = null;
		setStroke(undefined);
		setDrawing(false);
		update((v) => v + 1);
	}
	async function confirm(suggestion?: string) {
		const img = image.current;
		const node = frame.current;
		const signal = request.current?.signal;
		if (!box || !img || !node || !signal || sending.current) return;
		const draft = target?.actions.getValue();
		sending.current = true;
		setAttachFailed(false);
		setSaving(true);
		try {
			const file = await png(img, box, Infinity, marks);
			if (signal.aborted) return;
			if (
				!target ||
				target.actions.getValue() !== draft ||
				!deliverCapture(node, link?.field, file, suggestion, target)
			)
				throw Error();
			close();
			setNotice(suggestion ? "captureQueued" : "captureAdded");
		} catch {
			if (!signal.aborted) {
				sending.current = false;
				setAttachFailed(true);
				setSaving(false);
			}
		}
	}
	const img = image.current;
	const region =
		box && img && box.width > 2 && box.height > 2
			? {
					left: (100 * box.x) / img.naturalWidth,
					top: (100 * box.y) / img.naturalHeight,
					width: (100 * box.width) / img.naturalWidth,
					height: (100 * box.height) / img.naturalHeight,
				}
			: undefined;
	const aspect = ready && img ? img.naturalWidth / img.naturalHeight : 0;
	const bottom = region ? region.top + region.height : 0;
	const above = region && region.top > 100 - bottom;
	const space = above ? region.top : 100 - bottom;
	const showIdeas = auto && !!target && !saving;

	const tools = ["selectBox", "arrow", "circle", "outline"] as const;
	const draftButton = (
		<Action
			tone="primary"
			iconStart={<AddIcon />}
			disabled={saving || drawing || !region}
			title={t("draftHint")}
			onClick={() => void confirm()}
		>
			{t("addToDraft")}
		</Action>
	);
	const panel = region && (
		<div
			className={styles.tray}
			data-docked={docked}
			style={
				docked
					? undefined
					: {
							maxHeight: `calc(${space}% - 14px)`,
							left: `clamp(4px, ${region.left}%, max(4px, 100% - 346px))`,
							top: above ? undefined : `calc(${bottom}% + 8px)`,
							bottom: above ? `calc(${100 - region.top}% + 8px)` : undefined,
						}
			}
		>
			{!docked && (
				<div className={styles.trayActions}>
					<Action tone="quiet" disabled={saving} onClick={close}>
						{t("cancel")}
					</Action>
					{draftButton}
				</div>
			)}
			{showIdeas && !drawing && target && link && img && box && (
				<div style={{ flex: docked ? "1 1 270px" : undefined, minWidth: 0 }}>
					<Ideas
						key={revision}
						marks={marks}
						target={target}
						field={link.field}
						image={img}
						box={box}
						project={project}
						profile={profile}
						pick={(prompt) => void confirm(prompt)}
					/>
				</div>
			)}
		</div>
	);
	const suggestionsToggle = (
		<Toggle
			label={t("autoIdeas")}
			help={t("ideaPrivacy")}
			icon={<AutoAwesomeIcon />}
			checked={auto}
			disabled={saving}
			onChange={setAuto}
		/>
	);
	return (
		<>
			<Action iconStart={<DrawIcon />} tone="accent" onClick={start} disabled={active}>
				{t("selectArea")}
			</Action>
			{suggestionsToggle}
			{active &&
				controls.current &&
				createPortal(
					<div className={styles.captureBar}>
						<Action iconStart={<CloseIcon />} disabled={saving} onClick={close}>
							{t("cancel")}
						</Action>
						{suggestionsToggle}
						{attachFailed && <output>{t("attachFailed")}</output>}
						{!region && !drawing && (
							<small aria-live="polite">
								{ready ? t("dragArea") : t("capturing")}
								{ready && showIdeas && (
									<>
										<br />
										{t("ideaPrivacy")}
									</>
								)}
							</small>
						)}
						{docked && draftButton}
						{ready && region && (
							<fieldset className={styles.tools} aria-label={t("markup")}>
								{tools.map((id) => (
									<button
										type="button"
										title={t(id)}
										aria-label={t(id)}
										aria-pressed={tool === id}
										disabled={saving || drawing}
										key={id}
										onClick={() => choose(id)}
									>
										<svg
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
											aria-hidden="true"
										>
											{id === "arrow" ? (
												<path d="M4 20 20 4M9 4h11v11" />
											) : id === "circle" ? (
												<circle cx="12" cy="12" r="8.5" />
											) : (
												<rect
													x="3"
													y="4"
													width="18"
													height="16"
													rx="2"
													strokeDasharray={id === "selectBox" ? "4 4" : undefined}
												/>
											)}
										</svg>
									</button>
								))}
								<button
									type="button"
									aria-label={t("undoMark")}
									title={t("undoMark")}
									disabled={saving || drawing || !marks.length}
									onClick={() => {
										setMarks((items) => items.slice(0, -1));
										update((v) => v + 1);
									}}
								>
									<UndoIcon />
								</button>
								<small>{tool === "selectBox" ? t("selectBox") : t("markHint")}</small>
							</fieldset>
						)}
						{docked && showIdeas && !drawing && panel}
					</div>,
					controls.current,
				)}
			{notice && <output>{t(notice)}</output>}
			{active &&
				frame.current &&
				createPortal(
					<div className={styles.captureLayer}>
						<div
							style={{
								position: "relative",
								overflow: "hidden",
								width: aspect ? `min(100%, ${100 * aspect}cqh)` : "100%",
								aspectRatio: aspect || undefined,
								height: aspect ? undefined : "100%",
								cursor: ready ? "crosshair" : "wait",
							}}
						>
							{source && (
								<img
									ref={image}
									alt={t("capturePreview")}
									src={source}
									draggable={false}
									style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
									onLoad={() => setReady(true)}
									onError={() => {
										close();
										setNotice("captureFailed");
									}}
								/>
							)}
							{region && (
								<div
									style={{
										position: "absolute",
										pointerEvents: "none",
										left: `${region.left}%`,
										top: `${region.top}%`,
										width: `${region.width}%`,
										height: `${region.height}%`,
										boxShadow: "0 0 0 100vmax #0009,inset 0 0 0 2px #38bdf8",
									}}
								>
									{["0%", "100%"].flatMap((left) =>
										["0%", "100%"].map((top) => (
											<span
												key={`${left}:${top}`}
												style={{
													position: "absolute",
													top,
													left,
													width: 10,
													height: 10,
													borderRadius: "50%",
													background: "#38bdf8",
													border: "1px solid white",
													transform: "translate(-50%,-50%)",
												}}
											/>
										)),
									)}
								</div>
							)}
							<canvas
								ref={canvas}
								width={ready ? img?.naturalWidth : 1}
								height={ready ? img?.naturalHeight : 1}
								aria-label={t("dragArea")}
								style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none" }}
								onPointerDown={begin}
								onPointerMove={move}
								onPointerUp={finish}
								onPointerCancel={() => {
									if (tool === "selectBox") {
										setBox(undefined);
										setDocked(false);
										setMarks([]);
									}
									origin.current = null;
									setStroke(undefined);
									setDrawing(false);
								}}
							/>
							{!drawing && !docked && panel}
						</div>
					</div>,
					frame.current,
				)}
		</>
	);
}
