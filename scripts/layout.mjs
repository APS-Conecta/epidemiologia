// The layout assertions that no unit test can make (#40).
//
// Seven of the fifteen defects this app has fixed were CSS or markup, and every
// one was found by a person looking at a screen. They are not reachable without a
// browser computing styles: a grid track holding a 320px floor inside a 281px
// column, a flex child collapsing to exactly 0px, a card that does not grow with
// its content — jsdom sees none of that.
//
// Driven by scripts/layout.sh, which mints the credential and revokes it.
//
// Usage: EPI_TOKEN=<token> node scripts/layout.mjs <base-url> <user>
import { chromium } from 'playwright'
import { PANE_IDS, SECTORS } from '../src/panes.js'
import { FUENTES } from '../src/pure.js'

// The token comes through the ENVIRONMENT, not argv. A command line is readable from
// /proc/*/cmdline by any local user for as long as the run lasts, and this one holds a
// live app password. Mint-and-revoke limits the window; it does not close it.
const [baseUrl, user] = process.argv.slice(2)
const password = process.env.EPI_TOKEN
if (!baseUrl || !user || !password) {
	console.error('usage: EPI_TOKEN=<token> node scripts/layout.mjs <base-url> <user>')
	process.exit(2)
}

/**
 * Both sides of the app's only breakpoint (1024px), and the narrow end where the
 * geometry actually breaks. 360 is the phone this was never testable on: a real
 * browser window here cannot go below ~500px, which is why #20 shipped measured
 * rather than seen. A headless viewport has no such floor.
 */
const VIEWPORTS = [
	{ w: 360, h: 640 },
	// A 390×844 phone inside the frame the suite draws, which a plain Nextcloud lacks.
	{ w: 374, h: 836 },
	{ w: 768, h: 900 },
	// 1366×650 at 125 % zoom: too low to fill, so it may scroll, and still cuts nothing.
	{ w: 1093, h: 520 },
	{ w: 1366, h: 650 },
	{ w: 1440, h: 900 },
	{ w: 1920, h: 1080 },
]

let failures = 0
const pass = (m) => console.log(`    \x1b[32mok\x1b[0m    ${m}`)
/**
 *
 * @param m
 * @param detail
 */
function fail(m, detail = []) {
	console.log(`    \x1b[31mFAIL\x1b[0m  ${m}`)
	detail.forEach((d) => console.log(`          ${d}`))
	failures++
}
// The third outcome, in the shape scripts/smoke.sh already prints it: a check that
// could not be made, named, and counted against nothing. Deliberately NOT a pass —
// "nobody could check this" and "this held" are different facts, and printing the
// first as the second is precisely how a gate goes quiet.
const skip = (m) => console.log(`    \x1b[33m--\x1b[0m    ${m}`)

/**
 * Runs inside the page. Four families, and each sees what the others cannot.
 *
 * The third: a list with six rows and zero height does not overflow and does not
 * overlap. It is geometrically perfect and the landing pane has no alerts on it.
 * Measured before it was written: 0 false positives across all six panes healthy,
 * fires on the real signature (clientH=0, scrollH=204, 6 children), 0 again once
 * restored.
 *
 * The fourth is about meaning rather than geometry, and the geometry checks are
 * blind to it by construction: the ISP categories filter when clicked and were
 * pixel-identical to the static date beside them — same 13px, same weight 400,
 * same #6b6b6b, underline transparent — with cursor:pointer the only difference.
 * That is invisible until the pointer is already on it, and on a touch screen it
 * is never visible at all. Nothing was overflowing, overlapping or collapsed.
 *
 * @param paneIndex
 */
function INSPECT(paneIndex) {
	const panes = [...document.querySelectorAll('.epi > section')]
	// '' and not 'block': v-show hides with an inline display:none, and clearing it
	// hands the pane back to its own stylesheet. Forcing block measured a layout
	// nobody sees — Inicio is a grid, and as a block its cards were never squeezed,
	// so check 2 passed at 1366px while the lab drew text 87px past its cards.
	panes.forEach((p, i) => {
		p.style.display = i === paneIndex ? '' : 'none'
	})
	const pane = panes[paneIndex]
	const label = (pane.querySelector('h2, h1') || {}).textContent?.trim().slice(0, 24) ?? `pane ${paneIndex}`
	const box = (e) => e.getBoundingClientRect()
	const describe = (e) => e.tagName + '.' + (e.className || '').toString().trim().split(/\s+/)[0]

	// 1. nothing wider than the pane that holds it
	const overflow = []
	if (pane.scrollWidth > pane.clientWidth + 1) {
		overflow.push(`${describe(pane)} clientW=${pane.clientWidth} scrollW=${pane.scrollWidth} (+${pane.scrollWidth - pane.clientWidth}px)`)
	}
	for (const e of pane.querySelectorAll('*')) {
		if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth > 0) {
			overflow.push(`${describe(e)} clientW=${e.clientWidth} scrollW=${e.scrollWidth} (+${e.scrollWidth - e.clientWidth}px)`)
		}
	}

	// 2. no two cards (the highlighted alert, an entry, a week) drawn on top of
	//    each other. Compared only within a column,
	//    because side-by-side cards legitimately share a vertical band.
	const overlap = []
	const CARDS = '.epi-lead, .epi-alert, .epi-week'
	const cards = [...pane.querySelectorAll(CARDS)].map(box).sort((a, b) => a.top - b.top)
	for (let i = 1; i < cards.length; i++) {
		const [prev, cur] = [cards[i - 1], cards[i]]
		if (Math.abs(cur.left - prev.left) < 2 && cur.top < prev.bottom - 1) {
			overlap.push(`a card starts at y=${Math.round(cur.top)} while the one above still runs to y=${Math.round(prev.bottom)}`)
		}
	}

	//    ...and nothing a card holds is drawn outside it. Two boxes can sit apart and
	//    still overlap in effect: a card squeezed shorter than its content keeps its
	//    border where the grid put it and lets its text run on over the card below.
	//    Measured on the lab after 0.11.0 put six tiles on Inicio: at 1440×900 the
	//    ISP titles ran hundreds of pixels past their cards, and this gate passed —
	//    check 1 looks at widths and the loop above compares the boxes, not what is
	//    drawn in them. One complaint per card; 1px boxes are visually-hidden text.
	for (const card of pane.querySelectorAll(CARDS)) {
		const c = box(card)
		for (const e of card.querySelectorAll('*')) {
			const r = box(e)
			if (r.width <= 1 || r.height <= 1) {
				continue
			}
			const past = Math.max(r.bottom - c.bottom, r.right - c.right, c.left - r.left, c.top - r.top)
			if (past > 1) {
				overlap.push(`${describe(e)} "${(e.textContent || '').trim().slice(0, 24)}" is drawn ${Math.round(past)}px outside its card`)
				break
			}
		}
	}

	// 3. content present, box collapsed to nothing
	const collapsed = []
	for (const e of pane.querySelectorAll('*')) {
		if (e.scrollHeight > 2 && e.clientHeight === 0 && getComputedStyle(e).display !== 'none') {
			collapsed.push(`${describe(e)} clientH=0 scrollH=${e.scrollHeight} (${e.children.length} children)`)
		}
	}

	// 4. nothing that acts like a control looks exactly like the static text
	//    beside it. Compared only against SIBLINGS, because that is the comparison
	//    a reader actually makes — two words on one row, one of which does
	//    something. Compared on everything that could carry the difference, so a
	//    background, a border or a weight all count as "distinguishable".
	const affordance = []
	const ownText = (e) => [...e.childNodes]
		.filter((n) => n.nodeType === 3)
		.map((n) => n.textContent)
		.join('')
		.trim()
	const signature = (e) => {
		const s = getComputedStyle(e)
		// A transparent underline is not an underline. This is exactly how the
		// defect hid: text-decoration-line said underline the whole time.
		const decoration = s.textDecorationLine === 'none' || s.textDecorationColor === 'rgba(0, 0, 0, 0)'
			? 'none'
			: s.textDecorationLine
		return [
			s.fontSize,
			s.fontWeight,
			s.fontStyle,
			s.color,
			decoration,
			s.backgroundColor,
			s.textTransform,
			s.borderTopStyle === 'none' ? 'no-border' : s.borderTopWidth + s.borderTopStyle,
		].join(' · ')
	}
	for (const parent of pane.querySelectorAll('*')) {
		const kids = [...parent.children].filter((e) => ownText(e))
		if (kids.length < 2) {
			continue
		}
		const clickable = kids.filter((e) => getComputedStyle(e).cursor === 'pointer')
		const inert = kids.filter((e) => getComputedStyle(e).cursor !== 'pointer')
		for (const c of clickable) {
			const twin = inert.find((i) => signature(i) === signature(c))
			if (twin) {
				affordance.push(`${describe(c)} "${ownText(c).slice(0, 24)}" is indistinguishable from ${describe(twin)} "${ownText(twin).slice(0, 24)}" beside it — ${signature(c)}`)
			}
		}
	}

	// 5. one name per pane: the heading has to be a name the navigation also uses.
	//    Every pane used to carry its own wording, so a phone tapped one string and
	//    landed on another; panes.js is what makes this true, and this is what
	//    keeps it true.
	const navNames = [...document.querySelectorAll('.app-navigation-entry__name')]
		.map((e) => e.textContent.trim())
	const naming = []
	const heading = (pane.querySelector('h2, h1') || {}).textContent?.trim()
	if (heading && navNames.length && !navNames.includes(heading)) {
		naming.push(`heading "${heading}" is not one of the navigation's names (${navNames.join(', ')})`)
	}

	/*
	 * 7. the navigation fits its own column (#52).
	 *
	 * The rows never collapse, which is only affordable while they fit: putting all 24 ISP categories in the column was measured at 1.134px
	 * against a 506px column, which is what forced families instead. So MEASURE it
	 * rather than assert it in a comment — the number is what the decision rests on,
	 * and a comment cannot notice when a seventh row is added.
	 *
	 * The footer is excluded: it is pinned to the bottom and does not compete for the
	 * scrolling area the lists live in.
	 */
	const fit = []
	const nav = document.querySelector('.app-navigation')
	const lists = [...document.querySelectorAll('.app-navigation ul')]
	if (nav && lists.length) {
		const rows = lists.reduce((sum, l) => sum + l.getBoundingClientRect().height, 0)
		const column = nav.getBoundingClientRect().height
		if (rows > column) {
			fit.push(`the navigation's rows are ${Math.round(rows)}px in a ${Math.round(column)}px column`)
		}
	}

	/*
	 * 9. the toolbar keeps the one thing that speaks, and names the one that filters.
	 *
	 * #81 fixed seven accessibility defects and left nothing watching them, so the
	 * count's live region survived only because nobody happened to touch it. It is
	 * the one that speaks of filtering: without it, typing in Buscar tells a
	 * screen-reader user nothing at all, not even that the list fell to zero.
	 *
	 * The token group is checked for a name rather than for existence — it is absent
	 * whenever nothing is filtered, which is correct — because an unlabelled group of
	 * dismiss buttons is a row of anonymous crosses.
	 */
	const a11y = []
	const bar = pane.querySelector('.epi-bar')
	if (bar) {
		const live = bar.querySelector('[role="status"][aria-live]')
		if (!live) {
			a11y.push('the toolbar has no live region — nothing says how many alerts a filter leaves (#81)')
		}
	}
	// The active-filter group is NOT checked here. It does not exist until something
	// is filtered, and this runs on a freshly loaded pane — a copy of the assertion
	// lived here and could never fire, which is the same "check that holds while the
	// property does not" that #64 already cost. It is in check 6, after the click.

	return { label, overflow, overlap, collapsed, affordance, naming, fit, a11y }
}

/**
 * Check 6, which needs a click and therefore cannot live in INSPECT.
 *
 * Every option a filter menu offers, apart from its "todo" row, states how many
 * items it holds. That was written in #12 and had never once appeared: NcActionRadio
 * takes its label from ActionGlobalMixin.getText(), which returns
 * `$slots.default()[0].children` — the FIRST vnode of the slot, and only if its
 * children is a string. The count sat in a second vnode and was dropped in silence.
 *
 * So this asserts the rendered text, not the source: it is the only place the
 * difference between "written" and "shown" is visible.
 *
 * @param {import('playwright').Page} page - The page under test.
 * @param {number} paneIndex - Which `.epi > section` to open.
 * @param {boolean} empty - Whether this pane's fuente carries zero items, whatever the
 *   reason: the one state that makes the missing-options complaint unanswerable.
 * @return {Promise<{complaints: string[], names: string[]}>} One complaint per option
 *   that shows no count, and the radio names its menus render (check 10's input).
 */
async function inspectMenus(page, paneIndex, empty) {
	const complaints = []
	const names = []
	const menus = await page.evaluate((i) => {
		const panes = [...document.querySelectorAll('.epi > section')]
		panes.forEach((p, j) => {
			p.style.display = j === i ? '' : 'none'
		})
		return panes[i].querySelectorAll('.epi-bar .action-item button').length
	}, paneIndex)

	// No menus is a FAILURE, not a pass. This check pointed at pane 4 for months —
	// Tablero, which has no toolbar — so the loop below never ran and the check printed
	// ok about the pane it never opened. A check that reports success on finding nothing
	// to check is worse than no check: it occupies the slot.
	if (menus === 0) {
		complaints.push('this pane has no filter menus at all — wrong pane index?')
	}

	for (let m = 0; m < menus; m++) {
		await page.evaluate(({ i, m: which }) => {
			const pane = [...document.querySelectorAll('.epi > section')][i]
			pane.querySelectorAll('.epi-bar .action-item button')[which].click()
		}, { i: paneIndex, m })
		await page.waitForFunction(() => !!document.querySelector('.v-popper__popper'), null, { timeout: 5000 })

		const { options, radios } = await page.evaluate(() => {
			const popper = [...document.querySelectorAll('.v-popper__popper')].pop()
			return {
				options: [...popper.querySelectorAll('.action-radio__text')].map((e) => e.textContent.trim()),
				radios: [...popper.querySelectorAll('input[type="radio"]')].map((e) => e.name),
			}
		})
		names.push(...new Set(radios))

		// The first row is "Todos los años" / "Todos los tipos": no filter, so
		// nothing to count. Every row after it names a subset and states its size.
		for (const option of options.slice(1)) {
			if (!/\(\d+\)$/.test(option)) {
				complaints.push(`filter option "${option}" shows no count`)
			}
			// `undefined (12)` shipped for weeks: tally() returns no label and one pane
			// mapped one on while the other did not. It has a count, so the check above
			// passes it quite happily — which is why this one exists beside it.
			if (/\bundefined\b/.test(option)) {
				complaints.push(`filter option "${option}" renders an undefined label`)
			}
		}
		// The pane carries no items, so tally() builds no options and the menu
		// legitimately holds nothing but its "todo" row. Degraded alone does not imply
		// this — AlertRepository::present() keeps serving the last GOOD copy while
		// degraded, so a fuente that degrades after having items still has items to
		// count — and an answered fuente can carry none: a category with nothing
		// published is a publisher saying zero. "Zero items" is the one fact that
		// empties the menus, whatever its reason, and the caller names the reason in
		// its skip. Going red here blames this app for a host it does not own or a
		// publisher's silence — the same DATA-reason red check 8 already refused to go.
		// Only THIS complaint is withheld: the menus are still opened, the pane must
		// still have them, and an option that does appear is still read for its count.
		if (options.length === 1 && !empty) {
			complaints.push('a filter menu offers nothing but its "todo" row')
		}

		// Choosing an option must MARK it, and the mark is the icon — NcActionRadio
		// renders `checked ? mdiRadioboxMarked : mdiRadioboxBlank`, where checked is
		// `model === value`.
		//
		// Two traps this has already fallen into, both of which made it pass against
		// the very defect it exists for:
		//  - asserting the <input>'s .checked proves nothing, because a native radio
		//    flips itself on click whatever the component thinks;
		//  - reading the icon in the same evaluate() as the click reads it BEFORE Vue
		//    re-renders, so it always looks unmarked. Hence waitForFunction below.
		if (options.length > 1) {
			await page.evaluate(() => {
				const popper = [...document.querySelectorAll('.v-popper__popper')].pop()
				const rows = [...popper.querySelectorAll('.action-radio')]
				rows[1]?.querySelector('input[type="radio"]')?.click()
			})

			const marked = await page.waitForFunction(() => {
				const popper = [...document.querySelectorAll('.v-popper__popper')].pop()
				if (!popper) {
					return null
				}
				const rows = [...popper.querySelectorAll('.action-radio')]
				const glyph = (row) => row?.querySelector('.action-radio__icon path')?.getAttribute('d') ?? ''
				const chosen = glyph(rows[1])
				return chosen !== '' && chosen !== glyph(rows[0]) ? true : undefined
			}, null, { timeout: 3000 }).then(() => true).catch(() => false)

			if (!marked) {
				complaints.push('choosing a filter option leaves its circle empty')
			}

			/*
			 * Having chosen one, the toolbar must SAY so — and say it somewhere that
			 * survives a scroll, which the menu's own tick does not.
			 *
			 * Asserted here rather than in INSPECT because the group does not exist
			 * until something is filtered: the copy that lived there could never run.
			 * The label matters more than the tokens: a group of dismiss buttons with
			 * no name is a row of anonymous crosses.
			 */
			const tokens = await page.evaluate(() => {
				const pane = [...document.querySelectorAll('.epi > section')].find((s) => s.offsetParent !== null)
				const group = pane?.querySelector('.epi-bar__active')

				return { there: !!group, label: group?.getAttribute('aria-label') ?? null }
			})
			if (!tokens.there) {
				complaints.push('a chosen filter shows no token in the toolbar, so scrolling hides what is applied')
			} else if (!tokens.label) {
				complaints.push('the active-filter group has no aria-label, so its dismiss buttons are unnamed crosses')
			}
		}

		await page.keyboard.press('Escape')
		await page.waitForFunction(() => !document.querySelector('.v-popper__popper'), null, { timeout: 5000 })
			.catch(() => {})
	}

	return { complaints, names }
}

/**
 * What the page says about one fuente — degraded or not, carrying items or not —
 * read the way the app reads it. Checks 6 and 11 turn on these two facts.
 *
 * Degraded alone does not mean empty: AlertRepository::degrade() answers through
 * present($stored, true), which keeps serving `$stored['items'] ?? []` — the last
 * GOOD copy — so a fuente that degrades after having items still has items, and its
 * menus should build year/month options same as ever. Nor does empty mean degraded:
 * a fuente can answer with nothing. The two facts are read apart and combined by
 * the check that needs them.
 *
 * A key the payload does not carry is both: src/state.js reads a missing key as
 * degraded and empty (L3-14), and that is what the pane renders — so the gate reads
 * it the same way, instead of as a fuente with items it cannot count.
 *
 * Read from the initial-state node rather than from the rendered DegradedNotice: that
 * node is the same contract src/state.js reads (PageController provides ONE `sources`
 * key for every fuente) and loadState() leaves it in the DOM, whereas the notice
 * is @nextcloud/vue markup that can be restyled without the fact changing.
 *
 * A payload that cannot be read fails closed, in the direction that keeps every
 * assertion RUNNING: not degraded, not empty. A detection that broke must leave the
 * gate red rather than quiet — unlike a genuinely empty fuente, which silences one
 * pane's count check, a broken read here would silence every pane at once.
 *
 * @param {import('playwright').Page} page - The page under test.
 * @param {string} fuente - The payload key, as Service/Sources.php spells it.
 * @return {Promise<{degraded: boolean, empty: boolean}>} The two facts.
 */
function fuenteState(page, fuente) {
	return page.evaluate((key) => {
		try {
			const source = JSON.parse(atob(document.querySelector('#initial-state-epidemiologia-sources').value))[key]
			if (source === undefined) {
				return { degraded: true, empty: true }
			}
			return {
				degraded: source.degraded === true,
				empty: Array.isArray(source.items) && source.items.length === 0,
			}
		} catch {
			return { degraded: false, empty: false }
		}
	}, fuente)
}

/**
 * Every entry Alertas shows, read as a person does: page by page with «Siguiente».
 *
 * Runs in the page. On a computer each page must hold whole entries in a window that
 * does not scroll (one under 600px high may), with focus left on the button; at
 * 1024px or less there is one page of one column, and it scrolls.
 *
 * @param {number} paneIndex - Alertas' place among the panes
 * @return {Promise<object>} `{ listed, pages, wrong }`: the URLs in order, the pages
 * turned, and one complaint per rule broken.
 */
async function READ_PAGES(paneIndex) {
	const pane = document.querySelectorAll('.epi > section')[paneIndex]
	const wide = matchMedia('(min-width: 1025px)').matches
	const main = pane.closest('main')
	const settle = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
	const listed = []
	const wrong = []
	await settle()
	for (let n = 1; ; n++) {
		const list = pane.querySelector('.epi-list').getBoundingClientRect()
		for (const row of pane.querySelectorAll('.epi-list > li')) {
			const link = row.querySelector('a')
			const box = row.getBoundingClientRect()
			listed.push(link.getAttribute('href'))
			if (box.bottom > list.bottom + 1 || box.right > list.right + 1 || row.getClientRects().length > 1) {
				wrong.push(`page ${n} cuts "${link.textContent.trim().slice(0, 40)}"`)
			}
		}
		if (wide && innerHeight >= 600 && main.scrollHeight > main.clientHeight + 1) {
			wrong.push(`page ${n} scrolls: ${main.scrollHeight}px in ${main.clientHeight}px`)
		}
		const pager = pane.querySelector('.epi-pager')
		if (getComputedStyle(pager).visibility === 'hidden' || getComputedStyle(pager).display === 'none') {
			const lefts = new Set([...pane.querySelectorAll('.epi-list > li')].map((row) => Math.round(row.getBoundingClientRect().left)))
			if (!wide && lefts.size > 1) {
				wrong.push(`${lefts.size} columns on a narrow window`)
			}
			if (!wide && list.height > main.clientHeight && main.scrollHeight <= main.clientHeight) {
				wrong.push('the list is longer than a window that does not scroll')
			}
			return { listed, pages: n, wrong }
		}
		if (!wide) {
			wrong.push('a narrow window turns pages')
		}
		const said = pager.querySelector('[role="status"]')?.textContent.trim()
		if (!said?.startsWith(`Página ${n} de `)) {
			wrong.push(`page ${n} announces "${said}"`)
		}
		const next = [...pager.querySelectorAll('button')].at(-1)
		if (next.getAttribute('aria-disabled') === 'true') {
			return { listed, pages: n, wrong }
		}
		if (n > 200) {
			wrong.push('«Siguiente» never reaches a last page')
			return { listed, pages: n, wrong }
		}
		next.focus()
		next.click()
		await settle()
		if (document.activeElement !== next) {
			wrong.push(`turning page ${n} drops the keyboard's focus`)
		}
	}
}

/**
 * Check 12, Inicio, on a page as the app left it: what it leads with, what it says
 * could not be read, that no entry is cut and, where it must not, that nothing scrolls.
 *
 * Runs in the page.
 *
 * @param {object} options - `mayScroll`: whether this window is too small to hold it
 * @param options.mayScroll
 * @return {string[]} One complaint per rule broken.
 */
function INSPECT_INICIO({ mayScroll }) {
	const wrong = []
	const state = JSON.parse(atob(document.querySelector('#initial-state-epidemiologia-sources').value))
	const pane = document.querySelector('.epi > section.epi-inicio')
	const main = pane.closest('main')
	const shows = (e) => !!e && e.getClientRects().length > 0
	const feed = (id) => state[id] ?? { items: [], degraded: true }
	const urls = (ids) => new Set(ids.flatMap((id) => feed(id).items.map((item) => item.url)))
	const minsal = urls(['alerts', 'epi_alerts'])

	const lead = pane.querySelector('.epi-lead')
	if (shows(lead) !== (minsal.size > 0)) {
		wrong.push(`${minsal.size} alertas del MINSAL and ${lead ? 'a' : 'no'} highlighted one`)
	}
	if (minsal.size > 1 && !pane.querySelector('.epi-inicio__also').textContent.includes(`Ver las ${minsal.size} del MINSAL`)) {
		wrong.push(`the link to MINSAL's list does not say ${minsal.size}`)
	}

	const notices = pane.querySelectorAll('.notecard')
	const failed = ['alerts', 'isp_anamed', 'isp_pharmacovigilance', 'isp_cosmetics', 'paho_alerts', 'reports'].some((id) => feed(id).degraded)
	if (notices.length !== (failed ? 1 : 0)) {
		wrong.push(`${notices.length} notices while ${failed ? 'a source could not' : 'every source could'} be read`)
	}
	const links = [...(notices[0]?.querySelectorAll('a') ?? [])]
	if (notices.length && !(links.length && links.every((a) => /\s$/.test(a.previousSibling?.textContent) && a.textContent === a.textContent.trim()))) {
		wrong.push(`the notice's links (${links.length} <a>) do not each have a space before them and none under their underline`)
	}
	if (/no trae|Sin alertas/.test(pane.querySelector('.epi-inicio__column').textContent) !== (!minsal.size && !feed('alerts').degraded)) {
		wrong.push('it says MINSAL has no alerts exactly when its page did not answer so')
	}

	// Cut only beside a notice, and whole on Alertas.
	const title = lead?.querySelector('.epi-lead__title')
	if (title && title.scrollHeight > title.clientHeight + 1) {
		const listed = [...document.querySelectorAll('.epi-alert__title')].some((a) => a.textContent.trim() === title.textContent.trim())
		if (!notices.length || !listed) {
			wrong.push(`the highlighted title is cut ${notices.length ? 'and Alertas does not show it whole' : 'with no notice beside it'}`)
		}
	}

	const latest = pane.querySelector('.epi-inicio__latest')
	if (urls(['isp_anamed', 'isp_pharmacovigilance', 'isp_cosmetics', 'paho_alerts']).size && !latest.children.length) {
		wrong.push('the latest list is empty while there are alerts to show')
	}
	for (const list of pane.querySelectorAll('.epi-inicio__rows')) {
		const box = list.getBoundingClientRect()
		for (const row of list.children) {
			const r = row.getBoundingClientRect()
			if (r.bottom > box.bottom + 1 || r.right > box.right + 1 || row.getClientRects().length > 1) {
				wrong.push(`cuts "${row.textContent.trim().slice(0, 40)}"`)
			}
		}
	}
	// Blocks in the order they are read never overlap, in either column.
	for (const [above, below] of [['.epi-lead', '.epi-inicio__also'], ['.epi-inicio__column', '.epi-weeks'], ['.epi-inicio__latest', '.epi-weeks'], ['.notecard', '.epi-inicio__board']]) {
		const [a, b] = [pane.querySelector(above), pane.querySelector(below)]
		if (shows(a) && shows(b) && a.getBoundingClientRect().bottom > b.getBoundingClientRect().top + 1) {
			wrong.push(`${above} runs into ${below}`)
		}
	}
	const row = [...pane.querySelectorAll('.epi-week')].filter(shows)
	if (new Set(row.map((a) => a.getBoundingClientRect().top)).size > 1) {
		wrong.push('the weeks take more than one row')
	}
	const weeks = row.map((a) => a.getAttribute('href'))
	if (weeks.join() !== feed('reports').items.slice(0, weeks.length).map((r) => r.url).join() || (feed('reports').items.length && !weeks.length)) {
		wrong.push('the weeks are not the latest reports')
	}
	if (!mayScroll && main.scrollHeight > main.clientHeight + 1) {
		wrong.push(`scrolls: ${main.scrollHeight}px in ${main.clientHeight}px`)
	}
	return wrong
}

/**
 * Where Inicio's two links lead: Alertas alone, on the institution named, unfiltered.
 *
 * @param {import('playwright').Page} page - A freshly loaded page, v-show untouched.
 * @return {Promise<string[]>} One complaint per link that leads elsewhere.
 */
async function followInicioLinks(page) {
	const wrong = []
	for (const [list, caption] of [['.epi-inicio__also', 'MINSAL'], ['.epi-inicio__list:not(.epi-inicio__also)', 'Todas']]) {
		// Each click starts from Inicio with Alertas left on another institution and a
		// search nothing matches: a dead button, or a link that keeps old filters,
		// cannot pass on what was left open.
		const present = await page.evaluate(async ({ list, alertas }) => {
			const nav = document.querySelectorAll('.app-navigation-entry a, .app-navigation-entry button')
			const pane = document.querySelectorAll('.epi > section')[alertas]
			nav[alertas].click()
			;[...pane.querySelectorAll('.epi-institutions input')].at(-1).click()
			const search = pane.querySelector('.epi-bar__find input')
			search.value = 'zzzz'
			search.dispatchEvent(new Event('input', { bubbles: true }))
			nav[0].click()
			await new Promise((resolve) => setTimeout(resolve, 50))
			const link = document.querySelector(`.epi-inicio ${list} .epi-inicio__head button`)
			link?.click()
			return !!link
		}, { list, alertas: PANE_IDS.indexOf('alertas') })
		if (!present) {
			// MINSAL's link stands over its other alerts, and there may be none.
			if (caption === 'Todas' || await page.evaluate(() => !!document.querySelector('.epi-inicio__also'))) {
				wrong.push(`no link beside ${list}`)
			}
			continue
		}
		const opened = await page.waitForFunction(({ index, label }) => {
			const sections = [...document.querySelectorAll('.epi > section')]
			const shown = sections.filter((section) => getComputedStyle(section).display !== 'none')
			const on = shown[0]?.querySelector('.epi-institutions input:checked')
			return shown.length === 1 && shown[0] === sections[index] && on?.closest('label, div')?.textContent.trim() === label
				&& shown[0].querySelector('.epi-bar__find input').value === ''
		}, { index: PANE_IDS.indexOf('alertas'), label: caption }, { timeout: 3000 }).then(() => true).catch(() => false)
		if (!opened) {
			wrong.push(`the link beside ${list} does not open Alertas alone, unfiltered, on ${caption}`)
		}
	}
	return wrong
}

/**
 * Check 17, the menu's foot: EPIVIGILA one press away, and who was read, in words.
 *
 * Runs in the page. On a phone the menu is a closed drawer and only its words are read.
 *
 * @return {string[]} One complaint per rule broken.
 */
function INSPECT_FOOT() {
	const wrong = []
	const state = JSON.parse(atob(document.querySelector('#initial-state-epidemiologia-sources').value))
	const reading = (...ids) => {
		const feeds = ids.map((id) => state[id] ?? { degraded: true })
		if (feeds.some((feed) => feed.degraded)) {
			return 'sin contacto'
		}
		return feeds.some((feed) => !feed.fetched_at) ? 'sin fecha' : 'a time'
	}
	const expected = {
		MINSAL: reading('alerts'),
		'Depto. de Epidemiología': reading('epi_alerts'),
		ISP: reading('isp_anamed', 'isp_pharmacovigilance', 'isp_cosmetics', 'reports'),
		'OPS/OMS': reading('paho_alerts'),
	}
	const foot = document.querySelector('.epi-foot')
	const said = Object.fromEntries([...foot.querySelectorAll('.epi-foot__readings li')].map((li) => {
		const time = li.querySelector('.nc-datetime')
		return [li.firstElementChild.textContent.trim(), time?.textContent.trim() ? 'a time' : li.lastElementChild.textContent.trim()]
	}))
	if (JSON.stringify(said) !== JSON.stringify(expected)) {
		wrong.push(`the readings say ${JSON.stringify(said)}, the page ${JSON.stringify(expected)}`)
	}
	if (!foot.querySelector('a[href="https://epivigila.minsal.cl/"]')) {
		wrong.push('no way into EPIVIGILA')
	}
	const menu = foot.closest('.app-navigation__content')
	const nav = menu.getBoundingClientRect()
	const box = foot.getBoundingClientRect()
	const entries = [...document.querySelectorAll('.app-navigation-entry')].at(-1).getBoundingClientRect()
	const scrolls = getComputedStyle(menu).overflowY === 'auto' && innerHeight < 500
	if ((box.bottom > nav.bottom + 1 && !scrolls) || box.top < entries.bottom - 1) {
		wrong.push(`the foot runs from ${Math.round(box.top)} to ${Math.round(box.bottom)}, the entries end at ${Math.round(entries.bottom)} and the menu at ${Math.round(nav.bottom)}`)
	}
	for (const e of foot.querySelectorAll('*')) {
		if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 1 && getComputedStyle(e).display !== 'inline') {
			wrong.push(`"${e.textContent.trim().slice(0, 30)}" is wider than its box`)
		}
	}
	return wrong
}

/**
 * Check 16, Vigilancia: every stored report within reach, the tablero in the height
 * left and still the same frame after a visit elsewhere.
 *
 * Runs in the page, as the app left it.
 *
 * @param {object} options - `index`: the pane's place; `mayScroll`: whether the window
 * is too small to hold it
 * @param options.index
 * @param options.mayScroll
 * @return {Promise<string[]>} One complaint per rule broken.
 */
async function INSPECT_VIGILANCIA({ index, mayScroll }) {
	const wrong = []
	const settle = () => new Promise((resolve) => setTimeout(resolve, 100))
	const nav = document.querySelectorAll('.app-navigation-entry a, .app-navigation-entry button')
	const pane = document.querySelectorAll('.epi > section')[index]
	const main = pane.closest('main')
	const state = JSON.parse(atob(document.querySelector('#initial-state-epidemiologia-sources').value))
	const reports = state.reports ?? { items: [], degraded: true }
	if (pane.querySelector('iframe')) {
		wrong.push('the tablero loads before anyone opens it')
	}
	nav[index].click()
	await settle()

	const frame = pane.querySelector('iframe')
	if (frame?.getAttribute('referrerpolicy') !== 'no-referrer') {
		wrong.push('no tablero, or one that tells Microsoft where it is shown')
	} else {
		const left = main.getBoundingClientRect().bottom - frame.getBoundingClientRect().bottom
		if (!mayScroll && (left < 0 || left > 40)) {
			wrong.push(`the tablero ends ${Math.round(left)}px above the window's end`)
		}
		nav[0].click()
		await settle()
		nav[index].click()
		await settle()
		if (pane.querySelector('iframe') !== frame) {
			wrong.push('the tablero loads again on a second visit')
		}
	}
	if (!mayScroll && main.scrollHeight > main.clientHeight + 1) {
		wrong.push(`scrolls: ${main.scrollHeight}px in ${main.clientHeight}px`)
	}

	const weeks = [...pane.querySelectorAll('.epi-week')].filter((a) => a.getClientRects().length)
	if (!mayScroll && new Set(weeks.map((a) => a.getBoundingClientRect().top)).size > 1) {
		wrong.push('the weeks take more than one row')
	}
	const more = pane.querySelector('.epi-weeks .action-item button')
	more?.click()
	await settle()
	const older = more ? [...[...document.querySelectorAll('.v-popper__popper')].pop().querySelectorAll('a')] : []
	const within = [...weeks, ...older].map((a) => a.getAttribute('href'))
	if (within.join() !== reports.items.map((r) => r.url).join()) {
		wrong.push(`${within.length} reports within reach of the ${reports.items.length} stored`)
	}
	if (!!pane.querySelector('.notecard') !== reports.degraded) {
		wrong.push(`${reports.degraded ? 'no' : 'a'} notice while the ISP ${reports.degraded ? 'could not' : 'could'} be read`)
	}
	if (/no trae informes/.test(pane.textContent) !== (!reports.items.length && !reports.degraded)) {
		wrong.push('it says there are no reports exactly when the ISP did not answer so')
	}
	return wrong
}

/**
 * The states a healthy instance cannot show, written into the page's own payload.
 */
const STATES = {
	'the ISP down': (sources) => ['isp_anamed', 'isp_pharmacovigilance', 'isp_cosmetics', 'reports'].forEach((id) => {
		sources[id].degraded = true
	}),
	'every source down': (sources) => Object.values(sources).forEach((feed) => {
		feed.degraded = true
	}),
	'MINSAL never read, the Departamento with nothing': (sources) => {
		Object.assign(sources.alerts, { items: [], fetched_at: null, degraded: true })
		Object.assign(sources.epi_alerts, { items: [], degraded: false })
	},
	'MINSAL with nothing, the Departamento never read': (sources) => {
		Object.assign(sources.alerts, { items: [], degraded: false })
		Object.assign(sources.epi_alerts, { items: [], fetched_at: null, degraded: true })
	},
	'a newest title of 170 characters': (sources) => {
		Object.assign(sources.isp_anamed.items[0] ?? {}, { title: 'AMPLIACIÓN Nº 1 DE ALERTA DE RETIRO DEL MERCADO '.repeat(4).slice(0, 170), date: '2099-12-31', month: '2099-12', year: '2099' })
	},
	'every source down, MINSAL\'s newest title of 252 characters': (sources) => {
		STATES['every source down'](sources)
		sources.alerts.items.unshift({ title: 'Refuerzo de la vigilancia y de la prevención de influenza A. '.repeat(5).slice(0, 252), url: 'https://www.minsal.cl/largo.pdf', month: '2099-12', year: '2099' })
	},
	'copies from the table, with no time of reading': (sources) => {
		for (const source of Object.values(sources)) {
			Object.assign(source, { fetched_at: null, degraded: false })
		}
	},
	'an ISP with no reports': (sources) => {
		sources.reports = { ...sources.reports, items: [], degraded: false }
	},
	'nine reports': (sources) => {
		const [report = { url: '', title: 'Informe', year: '2026', month: '2026-12' }] = sources.reports.items
		sources.reports = { ...sources.reports, items: Array.from({ length: 9 }, (_, i) => ({ ...report, url: `${report.url}#${i}`, se: 9 - i })) }
	},
	'nothing ever read': (sources) => Object.values(sources).forEach((feed) => {
		Object.assign(feed, { items: [], fetched_at: null, degraded: true })
	}),
}

/** What the browser complained of since the last page load. */
const troubles = []

/**
 * Load the app with its sources changed, as if the server had sent them so.
 *
 * @param {import('playwright').Page} page - The page under test.
 * @param {(sources: object) => void} change - Edits the payload in place.
 */
async function loadWith(page, change) {
	const app = '**/apps/epidemiologia/'
	await page.route(app, async (route) => {
		const response = await route.fetch()
		const body = (await response.text()).replace(/(id="initial-state-epidemiologia-sources" value=")([^"]+)/, (_, open, value) => {
			const sources = JSON.parse(Buffer.from(value, 'base64'))
			change(sources)
			// Escaped to ASCII as PHP writes it: the page reads it with atob, which garbles anything else.
			const json = JSON.stringify(sources).replace(/[\u0080-\uFFFF]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
			return open + Buffer.from(json).toString('base64')
		})
		await route.fulfill({ response, body })
	})
	await openApp(page)
	await page.unroute(app)
}

/**
 * Loads the app and waits for its screens, or for what `selector` names.
 *
 * Chromium drops what it is loading when the machine's network changes, as it does
 * whenever a container starts beside this one. That load is made again; any other that
 * brings no screens ends the run and says why.
 *
 * @param {import('playwright').Page} page - The page under test.
 * @param {string} selector - What the load brings.
 * @param {number} count - How many of them. The panes are the registry's ids (src/panes.js): no independent literal
 * to disagree with it (L3-18).
 * @param {number} tries - Loads left.
 */
async function openApp(page, selector = '.epi > section', count = PANE_IDS.length, tries = 3) {
	troubles.length = 0
	try {
		await page.goto(`${baseUrl}/apps/epidemiologia/`, { waitUntil: 'load' })
		// The panes are rendered by Vue after load, so wait for the thing itself
		// rather than for a duration.
		await page.waitForFunction(
			([selector, count]) => document.querySelectorAll(selector).length === count,
			[selector, count],
			{ timeout: 20000 },
		)
	} catch (error) {
		troubles.push(error.message)
	}
	if (tries > 1 && troubles.some((trouble) => trouble.includes('ERR_NETWORK_CHANGED'))) {
		// Chromium is on its way to its own error page: a load made now would lose to it.
		await page.waitForTimeout(2000)
		return openApp(page, selector, count, tries - 1)
	}
	if (await page.locator(selector).count() !== count) {
		throw new Error(`${selector} never came up at ${page.url()}:\n${troubles.join('\n')}`)
	}
	await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

/** aps-common's StartupScreen, its failure line and how long the app has before the line shows. */
const STARTUP = '#epidemiologia > .aps-startup'
const STARTUP_FAILURE = '«Epidemiología» no se pudo cargar. Recarga la página y, si sigue igual, avisa al administrador.'
const STARTUP_FAILURE_MS = 20_000

/**
 * The page starts on aps-common's startup screen (#234): with the app's script blocked, its spinner shows at once and
 * its failure line only after STARTUP_FAILURE_MS; with the script, the app replaces both.
 *
 * @param {import('playwright').Page} page - The page under test.
 * @return {Promise<string[]>} What is wrong.
 */
async function inspectStartup(page) {
	const wrong = []
	const bundle = '**/epidemiologia/js/**'
	const line = page.locator(STARTUP).getByRole('alert', { includeHidden: true })
	await page.route(bundle, (route) => route.abort())
	await openApp(page, STARTUP, 1)
	if (!await page.locator(STARTUP).getByRole('status').isVisible()) {
		wrong.push('no spinner shows at once')
	}
	if (await line.isVisible()) {
		wrong.push('the failure line shows at once')
	}
	const said = await line.textContent()
	if (said !== STARTUP_FAILURE) {
		wrong.push(`the failure line reads "${said}"`)
	}
	try {
		await line.waitFor({ timeout: STARTUP_FAILURE_MS + 10_000 })
		// Since the page was asked for, which is before the line's delay begins.
		const shownAfter = await page.evaluate(() => performance.now())
		if (shownAfter < STARTUP_FAILURE_MS) {
			wrong.push(`the failure line shows after ${Math.round(shownAfter)} ms`)
		}
	} catch {
		wrong.push('the failure line never shows with the script blocked')
	}
	await page.unroute(bundle)

	await openApp(page)
	if (await page.locator(STARTUP).count() > 0 || (await page.content()).includes(STARTUP_FAILURE)) {
		wrong.push('the startup screen stays once the app started')
	}
	return wrong
}

const browser = await chromium.launch()
// The header is sent on EVERY request, not left to httpCredentials. Playwright
// only answers a 401 challenge, and Nextcloud does not challenge a browser — it
// redirects to /login, so the run silently measured the login page instead of the
// app. Diagnosed, not guessed: core-login.js was among the loaded scripts.
const context = await browser.newContext({
	extraHTTPHeaders: {
		Authorization: 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64'),
	},
})
const page = await context.newPage()
page.on('pageerror', (error) => troubles.push(`error: ${error.stack}`))
page.on('requestfailed', (request) => troubles.push(`failed: ${request.url()} ${request.failure()?.errorText}`))
page.on('response', (response) => response.status() >= 400 && troubles.push(`${response.status()}: ${response.url()}`))
// The tablero is Power BI's and takes 15–20 s to paint: the frame is checked, not its content.
await page.route('https://app.powerbi.com/**', (route) => route.abort())

console.log(`\nEpidemiología — layout at ${baseUrl}\n`)

const startup = await inspectStartup(page)
if (startup.length > 0) {
	fail('Startup screen', startup)
} else {
	pass('Startup screen             a spinner at once, the failure line only after 20 s without the script, neither with it')
}

for (const { w, h } of VIEWPORTS) {
	await page.setViewportSize({ width: w, height: h })
	console.log(`  \x1b[1m${w}×${h}\x1b[0m`)

	// Check 12 first, while the page is as the app left it: the loops below force
	// every pane's display by hand, and this one needs v-show alone deciding which
	// pane shows. The states a healthy instance cannot show come before the real one.
	const small = h < 600 || (w < 1025 && h < 800)
	for (const [state, change] of [...Object.entries(STATES), ['as read', () => {}]]) {
		await loadWith(page, change)
		// A phone shows the longest title whole rather than none, and scrolls for it.
		const mayScroll = small || (w < 768 && state.startsWith('a newest title'))
		const wrong = [...await page.evaluate(INSPECT_INICIO, { mayScroll }), ...await page.evaluate(INSPECT_FOOT)]
		if (wrong.length > 0) {
			fail(`Inicio — ${state}`, wrong)
		} else {
			pass(`${'Inicio'.padEnd(26)} ${state}: whole entries, one notice at most, the readings in the menu${mayScroll ? '' : ', no scroll'}`)
		}
	}
	if (h === VIEWPORTS[0].h) {
		// A phone on its side, too low for the menu: it scrolls and covers no entry.
		await page.setViewportSize({ width: 844, height: 390 })
		const wrong = await page.evaluate(INSPECT_FOOT)
		await page.setViewportSize({ width: w, height: h })
		if (wrong.length > 0) {
			fail('Menu — a phone on its side', wrong)
		} else {
			pass(`${'Menu'.padEnd(26)} a phone on its side: every entry and the whole foot within reach`)
		}
	}
	for (const state of ['the ISP down', 'an ISP with no reports', 'nine reports', 'nothing ever read', 'as read']) {
		await loadWith(page, STATES[state] ?? (() => {}))
		const wrong = await page.evaluate(INSPECT_VIGILANCIA, { index: PANE_IDS.indexOf('vigilancia'), mayScroll: small || w < 1025 })
		if (wrong.length > 0) {
			fail(`Vigilancia — ${state}`, wrong)
		} else {
			pass(`${'Vigilancia'.padEnd(26)} ${state}: every report within reach, one tablero in the height left`)
		}
	}
	await openApp(page)
	const links = await followInicioLinks(page)
	if (links.length > 0) {
		fail('Inicio — a link leads elsewhere', links)
	} else {
		pass(`${'Inicio'.padEnd(26)} its links open Alertas on what they name, unfiltered`)
	}

	// With a notice on them, then as read, which is what the checks after these need.
	for (const [state, i] of ['every source down', 'as read'].flatMap((state) => PANE_IDS.map((_, i) => [state, i]))) {
		if (i === 0) {
			await loadWith(page, STATES[state] ?? (() => {}))
		}
		// Shown first and read two frames later: a list that fits its rows to the window
		// can only measure them once its pane shows.
		await page.evaluate((shown) => {
			document.querySelectorAll('.epi > section').forEach((p, j) => {
				p.style.display = j === shown ? '' : 'none'
			})
			return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
		}, i)
		const r = await page.evaluate(INSPECT, i)
		const problems = [
			...r.overflow.map((d) => ['content wider than its pane', d]),
			...r.overlap.map((d) => ['cards drawn on top of each other', d]),
			...r.collapsed.map((d) => ['content collapsed to zero height', d]),
			...r.affordance.map((d) => ['something clickable identical to the text beside it', d]),
			...r.naming.map((d) => ['the pane goes by two names', d]),
			...r.fit.map((d) => ['the navigation does not fit its column', d]),
			...r.a11y.map((d) => ['the toolbar lost an accessibility affordance', d]),
		]
		if (problems.length === 0) {
			pass(`${r.label.padEnd(26)} ${state}: overflow·overlap·height·affordance·names·column·a11y`)
		} else {
			for (const [what, detail] of problems) {
				fail(`${r.label}, ${state} — ${what}`, [detail])
			}
		}
	}

	// (Check 8 — the family walk: open a family, go to Inicio, follow "Ver las
	// N alertas del ISP", assert the heading — is deleted with both ends of the
	// walk. The families retired with the alertas sanitarias (ADR-0016): no
	// family rows to open, no ISP card on Inicio to follow, no second
	// destination the heading could lie about. The fresh reload it took is
	// deleted with it: the menu loop below sets every pane's display attributes
	// itself, so nothing needs a clean load. The checks keep their numbers; 8
	// is the retirement's own footprint.)

	// Alertas is the one pane with a toolbar. Reloaded, because the loop above forced
	// every pane's display by hand.
	const paneIndex = PANE_IDS.indexOf('alertas')
	const states = Object.fromEntries(await Promise.all(SECTORS.map(async (s) => [s.id, await fuenteState(page, s.id)])))
	const empty = SECTORS.every((s) => states[s.id].empty)
	await page.evaluate((i) => document.querySelectorAll('.app-navigation-entry a, .app-navigation-entry button')[i]?.click(), paneIndex)
	const { complaints, names } = await inspectMenus(page, paneIndex, empty)
	if (empty) {
		skip('alertas                    no fuente carries an item: not checking the counts in its filter menus')
	}
	if (complaints.length > 0) {
		complaints.forEach((c) => fail('alertas — count missing', [c]))
	} else if (!empty) {
		pass('alertas                    counts in the filter menus')
	}

	// 10. one radio group per menu: a native radio's `name` is document-wide, so two
	// menus sharing one would untick each other.
	const shared = names.filter((name, i) => names.indexOf(name) !== i)
	if (shared.length > 0) {
		fail('alertas — a radio group shared across menus', shared)
	} else if (names.length > 0) {
		pass(`alertas                    radio groups of its own (${names.join(', ')})`)
	}

	// 11. a fuente nobody could read is never shown as one with nothing: the pane owes
	// the warning exactly while a list it shows is degraded, and no empty-content when
	// all of them are unread.
	// 14. the list is the payload's, each document once, under its institution's button,
	// over every page; and a filter returns to the first page.
	await openApp(page)
	await page.evaluate((i) => document.querySelectorAll('.app-navigation-entry a, .app-navigation-entry button')[i].click(), paneIndex)
	for (const group of [null, ...Object.keys(FUENTES)]) {
		const ids = SECTORS.filter((s) => !group || s.group === group).map((s) => s.id)
		const label = group ? FUENTES[group].caption : 'Todas'
		const seen = await page.evaluate(async ({ i, ids: keys, label: text }) => {
			const pane = document.querySelectorAll('.epi > section')[i]
			const radio = [...pane.querySelectorAll('.epi-institutions input')].find((e) => e.closest('label, div').textContent.trim() === text)
			radio?.click()
			await new Promise((resolve) => setTimeout(resolve, 100))
			const state = JSON.parse(atob(document.querySelector('#initial-state-epidemiologia-sources').value))
			return {
				found: !!radio,
				expected: [...new Set(keys.flatMap((key) => (state[key]?.items ?? []).map((item) => item.url)))],
				saysEmpty: !!pane.querySelector('.empty-content'),
				warns: !!pane.querySelector('.epi-notice__link'),
			}
		}, { i: paneIndex, ids, label })
		const { listed, pages, wrong } = await page.evaluate(READ_PAGES, paneIndex)
		if (!seen.found) {
			wrong.push('no such institution button')
		}
		if (listed.length !== seen.expected.length || seen.expected.some((url) => !listed.includes(url))) {
			wrong.push(`${listed.length} entries for ${seen.expected.length} documents`)
		}
		if (seen.warns !== ids.some((id) => states[id].degraded)) {
			wrong.push(seen.warns ? 'warns while every list answered' : 'a list could not be read and no warning says so')
		}
		if (seen.saysEmpty && ids.every((id) => states[id].degraded && states[id].empty)) {
			wrong.push('a fuente nobody could read is shown as empty')
		}
		if (wrong.length > 0) {
			fail(`alertas — ${label}`, wrong)
		} else {
			pass(`alertas                    ${label}: ${listed.length} documents, each once and whole, in ${pages} page(s)`)
		}
	}

	// 15. the search reads the publisher's own title, words the label replaced included.
	const found = await page.evaluate(async (i) => {
		const pane = document.querySelectorAll('.epi > section')[i]
		pane.querySelector('.epi-institutions input').click()
		await new Promise((resolve) => setTimeout(resolve, 100))
		const row = [...pane.querySelectorAll('.epi-alert__title')].find((a) => a.title !== a.textContent.trim())
		if (!row) {
			return null
		}
		const { href, title } = row
		const search = pane.querySelector('.epi-bar__find input')
		search.value = title
		search.dispatchEvent(new Event('input', { bubbles: true }))
		await new Promise((resolve) => setTimeout(resolve, 100))
		const hit = [...pane.querySelectorAll('.epi-alert__title')].some((a) => a.href === href)
		search.value = ''
		search.dispatchEvent(new Event('input', { bubbles: true }))
		return hit
	}, paneIndex)
	if (found === null) {
		skip('alertas                    no title was shortened: not checking the search over the originals')
	} else if (!found) {
		fail('alertas — the search misses a title by its original words', ['typed whole, it does not find its own entry'])
	} else {
		pass('alertas                    the search finds a title by its original words')
	}

	/*
	 * 13. every filter menu's trigger is a tertiary button (#180).
	 *
	 * NcActions draws its trigger as its `variant` prop says, and as secondary when
	 * that is unset and the menu has a menuName, which every FilterMenu has. Its root
	 * names the variant it drew in an `action-item--<variant>` class. The roots are
	 * the toolbar row's own children: an NcChip in the active-filter group is an
	 * NcActions too.
	 */
	const menuRoots = '.epi-bar__controls > .action-item'
	const triggers = await page.evaluate(({ i, selector }) => [...document.querySelectorAll('.epi > section')[i]
		.querySelectorAll(selector)]
		.map((menu) => ({
			tertiary: menu.classList.contains('action-item--tertiary'),
			secondary: menu.classList.contains('action-item--secondary'),
			classes: menu.className,
		})), { i: paneIndex, selector: menuRoots })
	const notTertiary = triggers.filter((trigger) => !trigger.tertiary || trigger.secondary)
	// No menu root is a failure: the pane renders Año and Mes, so an
	// empty match means the selector lost them, and a check of nothing held nothing.
	if (triggers.length === 0) {
		fail('alertas — the toolbar row holds no filter menu', [`${menuRoots} matched nothing`])
	} else if (notTertiary.length > 0) {
		fail('alertas — a filter menu\'s trigger is not a tertiary button', notTertiary.map((trigger) => `class="${trigger.classes}"`))
	} else {
		pass(`alertas                    ${triggers.length} filter menus with a tertiary trigger`)
	}
}

await browser.close()

if (failures === 0) {
	console.log('\nAll good.\n')
} else {
	console.log(`\n${failures} check(s) failed\n`)
	process.exit(1)
}
