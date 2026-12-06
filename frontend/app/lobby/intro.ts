// Custom Match and Play (the Ladder) play their opening (the heading's pen
// wipe, with the rest of the page coming in at the same time) only when the
// player opens them from the home menu: a reload, coming back from a game or
// lobby, or typing the address shows them settled.
export const CUSTOM_MATCH = '/lobby';
export const PLAY = '/ladder';
const KEYS: Record<string, string> = { [CUSTOM_MATCH]: 'lb-cm-intro', [PLAY]: 'lb-play-intro' };

function mark(key: string) {
	try {
		sessionStorage.setItem(key, '1');
	} catch {
		// No storage (private mode): the page just opens settled.
	}
}

// True once, right after the home menu opened the page.
function take(key: string): boolean {
	try {
		const marked = sessionStorage.getItem(key) === '1';
		sessionStorage.removeItem(key);
		return marked;
	} catch {
		return false;
	}
}

// Marks the opening for a home menu row, if its page has one.
export function markIntroFor(href: string) {
	if (KEYS[href]) mark(KEYS[href]);
}

export const markCustomMatchIntro = () => mark(KEYS[CUSTOM_MATCH]);
export const takeCustomMatchIntro = () => take(KEYS[CUSTOM_MATCH]);
export const takePlayIntro = () => take(KEYS[PLAY]);
