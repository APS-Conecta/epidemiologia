/**
 * The derivations, with no I/O in them (L3-17).
 *
 * state.js used to mix these with the initial-state reads, so every pure
 * consumer dragged the loadState machinery with it, and the module could
 * not run under plain node at all. Everything here is a function of its
 * arguments, and every consumer imports from here directly — the re-export
 * shim that briefly kept pre-split import sites resolving went with L7-01.
 *
 * fold comes from the vendored aps-common module (L0-03): one fold for the
 * org, PHP and JS, corpus-checked.
 */
import { getCanonicalLocale, n, t } from '@nextcloud/l10n'
import { monthName as mes } from './aps/dates.js'
import { fold } from './aps/filters.js'

export { fold }

/**
 * The publishers this app reads, named mid-sentence with their article (L3-20):
 * "MINSAL" takes none, "el ISP" and "la OPS/OMS" take theirs. The convention was
 * documented in state.js prose and pinned only by a test that reads component
 * source as text; the constants are the machine-checked half now. DegradedNotice's
 * docblock is the sentence-level rationale.
 *
 * Keyed by a sector's group (src/panes.js). `caption` is the publisher standing
 * alone, with no article: Alertas' institution buttons and every entry
 * read it, so they cannot name one publisher two ways.
 */
export const FUENTES = {
	minsal: {
		name: 'MINSAL',
		caption: 'MINSAL',
	},
	isp: {
		name: t('epidemiologia', 'el ISP'),
		caption: t('epidemiologia', 'ISP'),
	},
	ops: {
		name: t('epidemiologia', 'la OPS/OMS'),
		caption: t('epidemiologia', 'OPS/OMS'),
	},
}

/**
 * Where a reader is SENT when a pane cannot serve its list (L6-01), keyed by the
 * backend id (Service/Sources.php): one address per LIST, not per publisher.
 *
 * FUENTES carried one `url` per publisher while each publisher had one list. With
 * four ISP lists, that one address — the informe's virus-respiratorios page — would
 * have sent the reader of the ANAMED pane to a list that is not ANAMED's. Each entry
 * is the publisher's own page for the list the pane mirrors: for the ISP's
 * categories, the WordPress archive whose `/feed/` the backend reads.
 *
 * Deliberately NOT read off the backend's Fuente config: where to READ is the
 * backend's fact, where to SEND the reader is the frontend's. For the three page
 * fuentes the two are one address; for a feed they are not; and either can move
 * without the other. Each address is said once here, and no pane carries one inline.
 *
 * epi.minsal.cl is the one this app once withdrew: ADR-0014 measured it closed to
 * every network, the owner's residential connection included, on 2026-09-15. It
 * answered that connection again on 2026-09-27 (the capture PageParserTest reads)
 * while still refusing this server, and it is the reader's connection that follows
 * this link.
 */
export const SITIOS = {
	alerts: 'https://degreyd.minsal.cl/alertas-sanitarias-y-epidemiologicas-vigentes-en-chile/',
	epi_alerts: 'https://epi.minsal.cl/alertas-epidemiologicas-vigentes/',
	reports: 'https://www.ispch.gob.cl/virusrespiratorios/',
	isp_anamed: 'https://www.ispch.gob.cl/categorias-alertas/anamed/',
	isp_pharmacovigilance: 'https://www.ispch.gob.cl/categorias-alertas/farmacovigilancia/',
	isp_cosmetics: 'https://www.ispch.gob.cl/categorias-alertas/vigilancia-de-cosmeticos/',
	paho_alerts: 'https://www.paho.org/es/alertas-actualizaciones-epidemiologicas',
}

/**
 * A day, written the way a person reads one.
 *
 * Takes the ISO day the repository already derived in the PUBLISHER's zone, and never
 * a timestamp: rendering `at` in the browser put the ISP pane in the reader's zone
 * while its own Año and Mes menus filtered on this ISO day. An alert published
 * 2026-07-31 21:30 in Santiago then showed "1 de agosto" and filed under *julio*, so
 * filtering to agosto hid the row that said agosto.
 *
 * `T00:00:00` makes it local midnight, so no offset can move the day the string names.
 */
let cachedDateFormatterLocale
let cachedDateFormatter

// Caches Intl.DateTimeFormat instances to avoid expensive repeated construction on every format call
/**
 *
 * @param locale
 */
function getDateFormatter(locale) {
	if (!cachedDateFormatter || cachedDateFormatterLocale !== locale) {
		cachedDateFormatterLocale = locale
		cachedDateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: 'long' })
	}
	return cachedDateFormatter
}

/**
 *
 * @param iso
 */
export function fecha(iso) {
	return /^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')
		? getDateFormatter(getCanonicalLocale()).format(new Date(iso + 'T00:00:00'))
		: ''
}

/**
 * A month, written the way a person reads one.
 *
 * MINSAL publishes no day: the month comes from the upload path, and it is the
 * UPLOAD month, not the oficio's (issue #1). So this names a month and never
 * invents a day. `2026-07` reaching a clinician was the defect this replaces:
 * that is a sort key.
 */
export { mes }

/**
 * The one sentence that tells a clinician the list may be incomplete.
 *
 * It lives here because it existed in FOUR hand-written variants — the shared
 * component, the ISP pane and both Inicio cards — differing only in punctuation
 * and institution. DegradedNotice's own docblock had already warned that two
 * copies would eventually disagree.
 *
 * "contactar con", not "contactar a": the article differs between "MINSAL" and
 * "el ISP", and one sentence that works for both beats two that drift.
 *
 * @param {string} fuente - who, named mid-sentence
 * @param {boolean} kept - whether what is shown is a last copy, rather than nothing
 */
export function degradedText(fuente, kept) {
	return kept
		? t('epidemiologia', 'No hemos podido contactar con {fuente}. Mostramos la última copia: puede faltar lo más reciente.', { fuente })
		: t('epidemiologia', 'No hemos podido contactar con {fuente}, así que esta lista puede estar incompleta.', { fuente })
}

/**
 * The one sentence for "the fuente answered, and had nothing".
 *
 * Beside degradedText for the same reason it exists: this state had FOUR wordings for
 * two facts — "MINSAL no tiene alertas vigentes publicadas" on Inicio against "MINSAL no
 * trae alertas vigentes en este momento" in the pane, and "esta semana" against "en este
 * momento" for the ISP. Nothing about the state differs between the two surfaces.
 *
 * "Las categorías del ISP", never "Sus categorías": the reader has no categories, so the
 * possessive named something that did not exist.
 *
 * @param fuente
 */
export function emptyText(fuente) {
	// The sentence opens with the name, and FUENTES names "el ISP" and "la OPS/OMS"
	// for mid-sentence use — lower-case, which would open this one lower-case.
	return t('epidemiologia', '{fuente} no trae alertas en este momento.', {
		fuente: fuente.charAt(0).toUpperCase() + fuente.slice(1),
	})
}

/**
 * What the toolbar counts — or nothing at all.
 *
 * Nothing when no list shown could be read and none holds anything (L3-14,
 * CONTEXT.md's Estado degradado): "0 alertas" beside the warning is the
 * publisher-said-zero claim the pane's empty states already refuse. A last copy
 * served degraded still counts what it holds.
 *
 * @param feeds - The feeds of the sectors shown.
 * @param total - Every alert the pane holds, whatever the filters.
 * @param shown - The ones the filters let through.
 */
export function countText(feeds, total, shown) {
	if (unread(feeds)) {
		return ''
	}
	const all = n('epidemiologia', '%n alerta', '%n alertas', total)
	return shown === total
		? all
		: t('epidemiologia', '{shown} de {total}', { shown, total: all })
}

/**
 * Whether nobody could read any of these lists and none holds a last copy: the
 * state that must never be told as "Sin alertas".
 *
 * @param feeds
 */
export function unread(feeds) {
	return feeds.every((feed) => feed.degraded && !feed.items.length)
}

/**
 * Every sector's alerts as one list, newest first, each with its publisher's key
 * and what describeAlert() reads in its title.
 *
 * One entry per URL: the ISP files a pharmacovigilance note under two of its
 * categories, and a reader should meet it once. MINSAL's page gives a month and no
 * day, so its alerts open their month: a day is never invented, and last would
 * read as the month's oldest.
 *
 * @param sectors - [{ id, group, feed }], in the order that decides which copy is kept.
 */
export function mergeSectors(sectors) {
	const byUrl = new Map()
	for (const { id, group, feed } of sectors) {
		for (const item of feed.items) {
			if (!byUrl.has(item.url)) {
				byUrl.set(item.url, { ...item, group, ...describeAlert(item, id) })
			}
		}
	}
	const key = (item) => item.date ?? `${item.month}-99`

	return [...byUrl.values()].sort((a, b) => key(b).localeCompare(key(a)))
}

/**
 * An ordered list whose first item of each month carries that month's name in
 * `opens`; on the others it is empty.
 *
 * @param {Array} items - alerts, newest first
 */
export function openMonths(items) {
	return items.map((item, i) => ({ ...item, opens: item.month === items[i - 1]?.month ? '' : mes(item.month) }))
}

/**
 * When each institution was last read: [{ name, degraded, fetchedAt }].
 *
 * The Departamento de Epidemiología has a line of its own, for unreachable()'s reason.
 * An institution read from several lists is as fresh as its oldest one, and out of
 * reach when any of them is. `fetchedAt` is null when one of its lists came from the
 * table, which keeps no time of reading.
 *
 * @param {Array} sources - [{ id, group, feed }], every fuente the page carries
 */
export function lastReadings(sources) {
	const lines = new Map()
	for (const { id, group, feed } of sources) {
		const name = id === 'epi_alerts' ? t('epidemiologia', 'Depto. de Epidemiología') : FUENTES[group].caption
		const line = lines.get(name)
		lines.set(name, {
			name,
			degraded: (line?.degraded ?? false) || feed.degraded,
			// Math.min reads null as 0, so one list without a time leaves the line without one.
			fetchedAt: Math.min(line ? line.fetchedAt : Infinity, feed.fetched_at) || null,
		})
	}

	return [...lines.values()]
}

/**
 * An alert's date as the column beside it shows it: `{ day, month, year }`.
 *
 * No day where the publisher gives none, and the year only when it is not this one:
 * a page can start in the middle of a month, far from the heading that names it.
 *
 * @param {object} item - one alert
 * @param item.date
 * @param item.month
 * @param item.year
 * @param {number} thisYear - the reader's current year
 */
export function dateParts({ date, month, year }, thisYear) {
	return {
		day: date ? String(Number(date.slice(8))) : '',
		month: mes(month).slice(0, 3),
		year: Number(year) === thisYear ? '' : year,
	}
}

/** The weeks shown in a row; a screen that keeps older ones offers them apart. */
export const LATEST_WEEKS = 7

/**
 * Who could not be reached among these sectors, once each: [{ name, url, kept }],
 * `kept` where a last copy of theirs is still shown.
 *
 * The Departamento de Epidemiología is named apart from MINSAL because its page
 * fails on its own: "MINSAL" would doubt the alertas vigentes beside it.
 *
 * @param sectors - [{ id, group, feed }]
 */
export function unreachable(sectors) {
	const names = new Map()
	for (const { id, group, feed } of sectors) {
		const name = id === 'epi_alerts'
			? t('epidemiologia', 'el Departamento de Epidemiología del MINSAL')
			: FUENTES[group].name
		if (feed.degraded) {
			const { url = SITIOS[id], kept = false } = names.get(name) ?? {}
			names.set(name, { url, kept: kept || feed.items.length > 0 })
		}
	}

	return [...names].map(([name, rest]) => ({ name, ...rest }))
}

/**
 * How many items carry each value of `key`, as [{ id, count }].
 *
 * Filter options are built from the data rather than declared, so a filter can
 * never offer a value the list does not contain — and a value the source stops
 * publishing disappears on its own. Shared because the alertas pane builds its
 * año and mes menus this way, and writing it twice is how two panes' filters
 * drifted apart in the first place.
 *
 * @param items
 * @param key
 */
export function tally(items, key) {
	const counts = new Map()
	for (const item of items) {
		const k = key(item)
		if (k) {
			counts.set(k, (counts.get(k) ?? 0) + 1)
		}
	}

	return [...counts.entries()].map(([id, count]) => ({ id, count }))
}

/**
 * Ids are `2026` and `2026-07`, so string order is date order.
 *
 * @param a
 * @param b
 */
const newestFirst = (a, b) => b.id.localeCompare(a.id)

/**
 * The año menu's options, newest first.
 *
 * `label` is not decoration: FilterMenu renders `${label} (${count})`, so an option
 * without one reaches a clinician as **"undefined (12)"**. That shipped, because the
 * ISP pane mapped a label on and Alertas vigentes did not — two panes building
 * the same menu two ways. It is built here now, so there is one way to build it.
 *
 * @param {Array} items - The pane's items.
 * @param {Function} yearOf - Reads an item's year; a fuente that stores it differently injects its own.
 * @return {Array} `[{ id, count, label }]`, newest first.
 */
export function yearOptions(items, yearOf) {
	return tally(items, yearOf).sort(newestFirst).map((y) => ({ ...y, label: y.id }))
}

/**
 * The mes menu's options for the chosen año, newest first.
 *
 * Scoped to the year because offering a month that year does not have lets a reader
 * build a pair of filters that can only ever return nothing — which reads as a fault
 * in the data rather than in the filter.
 *
 * @param {Array} items - The pane's items.
 * @param {Function} yearOf - Reads an item's year.
 * @param {Function} monthOf - Reads an item's month key, `YYYY-MM`.
 * @param {?string} year - The chosen year, or null for all of them.
 * @return {Array} `[{ id, count, label }]`, newest first, labelled as a person reads a month.
 */
export function monthOptions(items, yearOf, monthOf, year) {
	const scoped = year ? items.filter((item) => yearOf(item) === year) : items

	return tally(scoped, monthOf).sort(newestFirst).map((m) => ({ ...m, label: mes(m.id) }))
}

/** The kinds of publication, in the order the Tipo menu offers them. */
const KINDS = {
	retiro: () => t('epidemiologia', 'Retiro del mercado'),
	nota: () => t('epidemiologia', 'Nota de farmacovigilancia'),
	medicamentos: () => t('epidemiologia', 'Medicamentos'),
	cosmeticos: () => t('epidemiologia', 'Cosméticos'),
	alerta: () => t('epidemiologia', 'Alerta'),
	actualizacion: () => t('epidemiologia', 'Actualización'),
	otro: () => t('epidemiologia', 'Otra publicación'),
}

const RECALL = /^ALERTA DE RETIRO DEL MERCADO N[°º]\s*(\d+\/\d+)\s+(?:DEL PRODUCTO FARMAC[ÉE]UTICO\s+)?(.+)/i
const SAFETY_NOTE = /^NOTA INFORMATIVA DE FARMACOVIGILANCIA[\s:.]+(.+)/i
const PAHO_OPENING = /^(?:Alerta|Actualizaci[óo]n) epidemiol[óo]gica[\s:.–-]+/i
const PAHO_CLOSING_DATE = /[\s,.–-]+\d{1,2} (?:de )?[a-z]+ del? 20\d\d\.?$/i

/**
 * What an alert is, in its publisher's words: `{ kind, label, short }`.
 *
 * The publishers open every title the same way, so a list of them reads as one
 * sentence repeated and the product or the disease comes last. The opening becomes
 * the label; `short` is what remains, in the publisher's wording and case. An ISP
 * title that opens any other way stays whole, as a medicines or a cosmetics alert. MINSAL's page
 * gives no kind, and none is made up. Never a severity: no publisher states one.
 *
 * @param {object} item - one alert
 * @param item.title
 * @param item.tipo
 * @param {string} sector - the id of the sector that listed it
 * @return {object} `kind` is null, and `label` empty, where the publisher gives none.
 */
export function describeAlert({ title, tipo }, sector) {
	const as = (kind, short = title, number = '') => ({ kind, label: `${KINDS[kind]()}${number}`, short })
	if (sector === 'paho_alerts') {
		const rest = tipo === 'otro' ? title : title.replace(PAHO_OPENING, '')
		return as(tipo ?? 'otro', rest.replace(PAHO_CLOSING_DATE, ''))
	}
	if (!sector.startsWith('isp_')) {
		return { kind: null, label: '', short: title }
	}
	const recall = RECALL.exec(title)
	if (recall) {
		return as('retiro', recall[2], ` N° ${recall[1]}`)
	}
	const note = SAFETY_NOTE.exec(title)
	if (note) {
		return as('nota', note[1])
	}
	// The ISP files its cosmetics notices under medicines too, and that copy is the one kept.
	return as(sector === 'isp_cosmetics' || fold(title).includes('productos cosmeticos') ? 'cosmeticos' : 'medicamentos')
}

/**
 * The Tipo menu's options: the kinds this list carries, in KINDS' order, counted.
 * A list with none answers [], and the pane draws no menu.
 *
 * @param {Array} items - The pane's items.
 * @return {Array} `[{ id, count, label }]`.
 */
export function tipoOptions(items) {
	const counts = new Map(tally(items, (item) => item.kind).map((o) => [o.id, o.count]))

	return Object.keys(KINDS)
		.filter((id) => counts.has(id))
		.map((id) => ({ id, count: counts.get(id), label: KINDS[id]() }))
}
