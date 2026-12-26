import { Button, type ButtonProps } from "@earendil-works/elanor-react";
import { BoltIcon, KeyboardArrowDownIcon } from "@earendil-works/pi-roam/v1/web";
import type { ReactElement, ReactNode } from "react";
import styles from "./panel.module.css";

// Keep Pi's button semantics, busy state and touch behavior in every view.
export function Action({
	tone = "normal",
	...props
}: Omit<ButtonProps, "className" | "hierarchy" | "semantic"> & {
	tone?: "normal" | "primary" | "danger" | "quiet" | "accent";
}) {
	return (
		<Button
			{...props}
			className={styles.action}
			data-tone={tone}
			hierarchy={tone === "primary" ? "primary" : tone === "quiet" ? "tertiary" : "secondary"}
			semantic={tone === "danger" ? "negative" : "neutral"}
		/>
	);
}
export function Brand() {
	return (
		<span className={styles.brand} aria-hidden="true">
			<BoltIcon />
		</span>
	);
}
export function Field({
	label,
	icon,
	children,
	select = false,
}: {
	label: string;
	icon: ReactNode;
	children: ReactElement<unknown, "input" | "select">;
	select?: boolean;
}) {
	return (
		// biome-ignore lint/a11y/noLabelWithoutControl: children is the single native input or select inside this label.
		<label className={styles.field}>
			<span>{label}</span>
			<span className={styles.control}>
				{icon}
				{children}
				{select && <KeyboardArrowDownIcon />}
			</span>
		</label>
	);
}
export function Toggle({
	label,
	help,
	icon,
	checked,
	disabled,
	onChange,
	wide = false,
}: {
	label: string;
	help: string;
	icon: ReactNode;
	checked: boolean;
	disabled?: boolean;
	onChange: (checked: boolean) => void;
	wide?: boolean;
}) {
	return (
		<label className={styles.toggle} data-wide={wide} title={help}>
			{icon}
			<span>{label}</span>
			<input
				type="checkbox"
				checked={checked}
				disabled={disabled}
				onChange={(event) => onChange(event.currentTarget.checked)}
			/>
		</label>
	);
}
