// Custom Match plays its opening (the heading's pen wipe, the tiles and code
// boxes rising in) only when the player opens it from the home menu: a reload,
// coming back from a lobby or typing the address shows it settled.
export const CUSTOM_MATCH = '/lobby';
const KEY = 'lb-cm-intro';

export function markCustomMatchIntro() {
	try {
		sessionStorage.setItem(KEY, '1');
	} catch {
		// No storage (private mode): the page just opens settled.
	}
}

// True once, right after the home menu opened the page.
export function takeCustomMatchIntro(): boolean {
	try {
		const marked = sessionStorage.getItem(KEY) === '1';
		sessionStorage.removeItem(KEY);
		return marked;
	} catch {
		return false;
	}
}
