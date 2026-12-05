'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

// Only the first tooltip waits. While one is open, or just after one closes,
// the next shows at once, so moving along a row of icons reads them instantly.
const DELAY_MS = 500;
const WARM_MS = 300;

let openCount = 0;
let lastClosedAt = -Infinity;

function isWarm() {
	const sinceClose = Date.now() - lastClosedAt;
	return openCount > 0 || (sinceClose >= 0 && sinceClose < WARM_MS);
}

// `delay` overrides how long the first tooltip waits (ms); `className` is how the
// wrapper sits in its row (inline by default, `flex w-full` around a full-width button).
// `off` keeps the tooltip from showing (e.g. while a menu under it is open).
export default function Tooltip({ label, children, delay = DELAY_MS, className = 'inline-flex', off = false }: { label: string; children: ReactNode; delay?: number; className?: string; off?: boolean }) {
	const [open, setOpen] = useState(false);
	const [instant, setInstant] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const isOpen = useRef(false);

	const markOpen = (now: boolean) => {
		if (isOpen.current) return;
		isOpen.current = true;
		openCount++;
		setInstant(now);
		setOpen(true);
	};
	const show = () => {
		if (timer.current) clearTimeout(timer.current);
		if (isWarm()) {
			markOpen(true);
		} else {
			timer.current = setTimeout(() => markOpen(false), delay);
		}
	};
	const hide = () => {
		if (timer.current) clearTimeout(timer.current);
		timer.current = null;
		if (!isOpen.current) return;
		isOpen.current = false;
		openCount--;
		lastClosedAt = Date.now();
		setOpen(false);
	};

	// Unmounting while open still counts as closing.
	useEffect(() => hide, []);

	return (
		<span className={`relative ${className}`} onPointerEnter={show} onPointerLeave={hide} onFocus={show} onBlur={hide}>
			{children}
			{open && !off && (
				<span
					role="tooltip"
					data-instant={String(instant)}
					className="lb-tooltip pointer-events-none absolute left-1/2 top-full z-20 mt-2 -translate-x-1/2 origin-top whitespace-nowrap rounded-md border border-line bg-surface px-2 py-1 text-xs text-ink"
				>
					{label}
				</span>
			)}
		</span>
	);
}
