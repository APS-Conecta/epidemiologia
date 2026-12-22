/**
 * The filter options the alertas pane offers.
 *
 * These are here because the two alert panes once built them separately and
 * drifted: the ISP pane mapped a label onto every year, Alertas vigentes did
 * not, and FilterMenu interpolated `undefined (12)` into the live menu for
 * weeks (#44). Nothing in PHP can see that, and the layout gate needs a
 * provisioned instance — so the shape of an option is pinned here, where it
 * costs milliseconds.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SECTORS } from '../../src/panes.js'
import { countText, dateParts, degradedText, describeAlert, emptyText, fecha, FUENTES, lastReadings, mergeSectors, mes, monthOptions, openMonths, SITIOS, tally, tipoOptions, unreachable, yearOptions } from '../../src/pure.js'
import * as stateExports from '../../src/state.js'
import { reports, source } from '../../src/state.js'

/**
 * Shaped like what the alert panes actually held: MINSAL carries year/month, the
 * ISP a date — the date shape is what exercises the accessors.
 *
 * Deliberately NOT in newest-first order. With a sorted fixture, tally() preserves
 * insertion order and every ordering assertion below passes against a function that
 * does no sorting at all — proved by mutation, which is how this comment came to exist.
 */
const MINSAL = [
	{ title: 'OFICIO D', year: '2025', month: '2025-11' },
	{ title: 'OFICIO C', year: '2026', month: '2026-06' },
	{ title: 'OFICIO A', year: '2026', month: '2026-07' },
	{ title: 'OFICIO B', year: '2026', month: '2026-07' },
]
const ISP = [
	{ title: 'Suturas V-Loc', date: '2025-12-04' },
	{ title: 'Cápsula Ozono', date: '' },
	{ title: 'ÁCIDO VALPROICO', date: '2026-08-04' },
	{ title: 'TELLMI ADVANCE', date: '2026-07-28' },
]
const yearOf = (a) => a.year
const monthOf = (a) => a.month
const ispYear = (a) => (a.date ?? '').slice(0, 4)
const ispMonth = (a) => (a.date ?? '').slice(0, 7)

describe('tally', () => {
	// tally counts; ordering is yearOptions'/monthOptions' job, and asserting it here
	// would let an unsorted builder pass on a fixture that happened to arrive sorted.
	it('counts how many items carry each value, in the order it first met them', () => {
		expect(tally(MINSAL, yearOf)).toEqual([
			{ id: '2025', count: 1 },
			{ id: '2026', count: 3 },
		])
	})

	it('offers no option for items that carry no value', () => {
		expect(tally(ISP, ispYear).map((o) => o.id)).not.toContain('')
	})
})

describe('yearOptions', () => {
	// The defect: FilterMenu renders `${option.label} (${option.count})`, so an
	// option without a label reaches a clinician as "undefined (3)".
	it('gives every option a label', () => {
		for (const option of yearOptions(MINSAL, yearOf)) {
			expect(option.label).toBeDefined()
			expect(String(option.label)).not.toBe('undefined')
		}
	})

	it('labels a year with the year itself', () => {
		expect(yearOptions(MINSAL, yearOf)).toEqual([
			{ id: '2026', count: 3, label: '2026' },
			{ id: '2025', count: 1, label: '2025' },
		])
	})

	it('orders newest first', () => {
		expect(yearOptions(ISP, ispYear).map((o) => o.id)).toEqual(['2026', '2025'])
	})

	// The whole point of sharing it: every pane that uses it gets the same shape
	// from one place.
	it('builds the same shape from a date-carrying item as from a year-carrying one', () => {
		const fromMinsal = yearOptions(MINSAL, yearOf)
		const fromIsp = yearOptions(ISP, ispYear)

		expect(Object.keys(fromIsp[0]).sort()).toEqual(Object.keys(fromMinsal[0]).sort())
	})
})

describe('monthOptions', () => {
	it('gives every option a label', () => {
		for (const option of monthOptions(MINSAL, yearOf, monthOf, null)) {
			expect(option.label).toBeDefined()
			expect(String(option.label)).not.toBe('undefined')
		}
	})

	// Offering a month the chosen year does not have builds a filter pair that can
	// only ever return nothing, which reads as broken data rather than a bad filter.
	it('offers only the months of the chosen year', () => {
		expect(monthOptions(MINSAL, yearOf, monthOf, '2025').map((o) => o.id)).toEqual(['2025-11'])
	})

	it('offers every month when no year is chosen', () => {
		expect(monthOptions(MINSAL, yearOf, monthOf, null).map((o) => o.id))
			.toEqual(['2026-07', '2026-06', '2025-11'])
	})

	it('orders newest first', () => {
		expect(monthOptions(ISP, ispYear, ispMonth, null).map((o) => o.id))
			.toEqual(['2026-08', '2026-07', '2025-12'])
	})
})

describe('fecha', () => {
	it('renders the ISO day the repository derived, without moving it', () => {
		// Local midnight, so no offset can push the day the string names. Rendering
		// `at` in the browser instead put the pane in the reader's zone while its own
		// filters used this day, and the two disagreed for anything published late.
		expect(fecha('2026-07-31')).toContain('31')
		expect(fecha('2026-07-31')).not.toContain('1 de agosto')
	})

	it('says nothing when there is no day, rather than Invalid Date', () => {
		expect(fecha(null)).toBe('')
		expect(fecha('')).toBe('')
		expect(fecha('2026-07')).toBe('')
	})
})

describe('degradedText / emptyText', () => {
	// t() substitutes {nombre} and %n. printf's %s is not a token it knows, so both
	// sentences shipped the literal "%s" to clinicians on the degraded path, at six
	// render sites, invisible to PHPUnit and to a reviewer reading the source.
	// toBe and not toContain: a placeholder that survives has to fail here, and with
	// vars an object and no count, t() also runs .replace(/%n/g,"undefined") on these.
	it('puts the source into the sentence', () => {
		expect(degradedText('MINSAL')).toBe('No hemos podido contactar con MINSAL, así que esta lista puede estar incompleta.')
		expect(emptyText('El ISP')).toBe('El ISP no trae alertas en este momento.')
	})

	// FUENTES names publishers for mid-sentence use — "el ISP", "la OPS/OMS" — and
	// emptyText opens its sentence with the name. Every sector pane passes it one.
	it('opens its sentence with a capital whatever article the name carries', () => {
		expect(emptyText(FUENTES.minsal.name)).toBe('MINSAL no trae alertas en este momento.')
		expect(emptyText(FUENTES.isp.name)).toBe('El ISP no trae alertas en este momento.')
		expect(emptyText(FUENTES.ops.name)).toBe('La OPS/OMS no trae alertas en este momento.')
	})

	it('keeps the article lower-case mid-sentence', () => {
		expect(degradedText(FUENTES.ops.name)).toBe('No hemos podido contactar con la OPS/OMS, así que esta lista puede estar incompleta.')
	})
})

describe('countText', () => {
	const unreadFeed = { items: [], degraded: true }

	// "0 alertas" beside the warning is the publisher-said-zero claim L3-14 refuses —
	// the state epi_alerts is in while epi.minsal.cl refuses this server.
	it('counts nothing when no list shown could be read and none holds anything', () => {
		expect(countText([unreadFeed, unreadFeed], 0, 0)).toBe('')
		// The missing-key path this suite runs on (state.js): degraded and empty.
		expect(countText([source('epi_alerts')], 5, 0)).toBe('')
	})

	it('counts a last copy served degraded, and a real answer of zero', () => {
		expect(countText([unreadFeed, { items: [{}, {}], degraded: true }], 2, 2)).toBe('2 alertas')
		expect(countText([{ items: [], degraded: false }], 0, 0)).toBe('0 alertas')
	})

	it('counts what the filters let through against the total', () => {
		expect(countText([{ items: [{}], degraded: false }], 3, 1)).toBe('1 de 3 alertas')
		expect(countText([{ items: [{}], degraded: false }], 1, 1)).toBe('1 alerta')
	})
})

describe('mergeSectors / openMonths', () => {
	const alert = (url, day) => ({ url, title: url, year: day.slice(0, 4), month: day.slice(0, 7), ...(day.length > 7 && { date: day }) })
	const sectors = [
		{ id: 'alerts', group: 'minsal', feed: { items: [alert('oficio', '2026-11'), alert('viejo', '2026-06')] } },
		{ id: 'isp_anamed', group: 'isp', feed: { items: [alert('retiro', '2026-12-10'), alert('nota', '2026-11-30')] } },
		{ id: 'isp_pharmacovigilance', group: 'isp', feed: { items: [alert('nota', '2026-11-30')] } },
		{ id: 'paho_alerts', group: 'ops', feed: { items: [alert('hantavirus', '2026-12-11')] } },
	]

	it('lists every publisher newest first, a document once', () => {
		expect(mergeSectors(sectors).map((a) => [a.url, a.group])).toEqual([
			['hantavirus', 'ops'],
			['retiro', 'isp'],
			['oficio', 'minsal'],
			['nota', 'isp'],
			['viejo', 'minsal'],
		])
	})

	it('describes each entry by the sector that listed it', () => {
		const [hantavirus, retiro, oficio] = mergeSectors(sectors)
		expect([hantavirus.kind, retiro.label, oficio.label]).toEqual(['otro', 'Medicamentos', ''])
	})

	it('opens a month with the alert that carries no day, and invents none', () => {
		expect(openMonths(mergeSectors(sectors)).map((a) => [a.url, a.opens, a.date])).toEqual([
			['hantavirus', 'diciembre de 2026', '2026-12-11'],
			['retiro', '', '2026-12-10'],
			['oficio', 'noviembre de 2026', undefined],
			['nota', '', '2026-11-30'],
			['viejo', 'junio de 2026', undefined],
		])
	})
})

describe('lastReadings', () => {
	const read = (id, group, fetchedAt, degraded = false) => ({ id, group, feed: { items: [], fetched_at: fetchedAt, degraded } })

	it('says one line per institution, the ISP as old as its oldest list', () => {
		expect(lastReadings([read('alerts', 'minsal', 50), read('epi_alerts', 'minsal', null, true), read('isp_anamed', 'isp', 40), read('paho_alerts', 'ops', 60), read('reports', 'isp', 30)])).toEqual([
			{ name: 'MINSAL', degraded: false, fetchedAt: 50 },
			{ name: 'Depto. de Epidemiología', degraded: true, fetchedAt: null },
			{ name: 'ISP', degraded: false, fetchedAt: 30 },
			{ name: 'OPS/OMS', degraded: false, fetchedAt: 60 },
		])
	})

	it('gives no time when one of the lists has none, whichever comes first', () => {
		for (const times of [[null, 40], [40, null]]) {
			expect(lastReadings(times.map((at, i) => read(`isp_${i}`, 'isp', at)))[0].fetchedAt).toBeNull()
		}
	})

	it('puts an institution out of reach when any of its lists is, whichever comes first', () => {
		for (const failed of [0, 1]) {
			expect(lastReadings([0, 1].map((i) => read(`isp_${i}`, 'isp', 10, i === failed)))[0].degraded).toBe(true)
		}
	})
})

describe('dateParts', () => {
	it('splits the day from its month, and says the year only when it is not this one', () => {
		expect(dateParts({ date: '2026-12-04', month: '2026-12', year: '2026' }, 2026)).toEqual({ day: '4', month: 'dic', year: '' })
		expect(dateParts({ date: '2025-09-19', month: '2025-09', year: '2025' }, 2026)).toEqual({ day: '19', month: 'sep', year: '2025' })
	})

	it('gives no day where the publisher gives none', () => {
		expect(dateParts({ month: '2026-11', year: '2026' }, 2026).day).toBe('')
	})
})

describe('unreachable', () => {
	const at = (id, group, degraded) => ({ id, group, feed: { items: [], degraded } })

	it('names an institution once, whatever number of its lists failed', () => {
		expect(unreachable([at('isp_anamed', 'isp', true), at('isp_cosmetics', 'isp', true), at('paho_alerts', 'ops', false)]))
			.toEqual([{ name: 'el ISP', url: SITIOS.isp_anamed, kept: false }])
	})

	it('says a last copy is kept when any of the lists that failed holds one', () => {
		const kept = { id: 'isp_cosmetics', group: 'isp', feed: { items: [{}], degraded: true } }
		expect(unreachable([at('isp_anamed', 'isp', true), kept])[0].kept).toBe(true)
		expect(degradedText('el ISP', true)).toBe('No hemos podido contactar con el ISP. Mostramos la última copia: puede faltar lo más reciente.')
	})

	// Its page fails alone: "MINSAL" would doubt the alertas vigentes that did answer.
	it('names the Departamento de Epidemiología apart from MINSAL', () => {
		expect(unreachable([at('alerts', 'minsal', false), at('epi_alerts', 'minsal', true)]))
			.toEqual([{ name: 'el Departamento de Epidemiología del MINSAL', url: SITIOS.epi_alerts, kept: false }])
	})
})

/** The titles a committed capture carries, as its publisher wrote them. */
function captured(name) {
	const text = readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8')
	const titles = name.endsWith('.xml')
		? [...text.matchAll(/<item>.*?<title>(.*?)<\/title>/gs)]
		: [...text.matchAll(/views-field-title.*?<a[^>]*>(.*?)<\/a>/gs)]
	expect(titles.length, name).toBeGreaterThan(0)

	return titles.map((m) => m[1].replace('<![CDATA[', '').replace(']]>', '').trim())
}

describe('describeAlert', () => {
	const isp = (title, sector = 'isp_anamed') => describeAlert({ title }, sector)

	it('reads a recall and its number, and leaves the product', () => {
		expect(isp('ALERTA DE RETIRO DEL MERCADO N°38/26 DEL PRODUCTO FARMACÉUTICO AMLIPROS 10/40 COMPRIMIDOS'))
			.toEqual({ kind: 'retiro', label: 'Retiro del mercado N° 38/26', short: 'AMLIPROS 10/40 COMPRIMIDOS' })
	})

	it('keeps what a recall says beyond the fixed words', () => {
		expect(isp('ALERTA DE RETIRO DEL MERCADO N° 19/26 DE UN LOTE DEL PRODUCTO FARMACÉUTICO CLINDAMICINA').short)
			.toBe('DE UN LOTE DEL PRODUCTO FARMACÉUTICO CLINDAMICINA')
	})

	it('reads a pharmacovigilance note however its title is punctuated', () => {
		for (const mark of [':', '.', '']) {
			expect(isp(`NOTA INFORMATIVA DE FARMACOVIGILANCIA${mark} METAMIZOL Y RIESGO`))
				.toEqual({ kind: 'nota', label: 'Nota de farmacovigilancia', short: 'METAMIZOL Y RIESGO' })
		}
	})

	it('files a cosmetics notice as one, whichever of its two categories is kept', () => {
		const title = 'AVISO A LA COMUNIDAD PRODUCTOS COSMÉTICOS SIN REGISTRO SANITARIO. AVISO N° 02/26.'
		for (const sector of ['isp_anamed', 'isp_cosmetics']) {
			expect(isp(title, sector)).toEqual({ kind: 'cosmeticos', label: 'Cosméticos', short: title })
		}
	})

	it('drops the OPS/OMS\'s opening and the closing date, the entry having one of its own', () => {
		const paho = (title, tipo) => describeAlert({ title, tipo }, 'paho_alerts')
		expect(paho('Alerta Epidemiológica: Miasis por Cochliomyia hominivorax en la Región de las Américas, 16 de octubre del 2026.', 'alerta'))
			.toEqual({ kind: 'alerta', label: 'Alerta', short: 'Miasis por Cochliomyia hominivorax en la Región de las Américas' })
		expect(paho('Actualización Epidemiológica - Sarampión en la Región de las Américas - 1 de julio del 2025', 'actualizacion'))
			.toEqual({ kind: 'actualizacion', label: 'Actualización', short: 'Sarampión en la Región de las Américas' })
		expect(paho('Alerta Epidemiológica: Difteria en la Región de las Américas - 11 junio del 2026', 'alerta').short).toBe('Difteria en la Región de las Américas')
		expect(paho('Recomendaciones para la Copa Mundial de la FIFA 2026', 'otro').short).toBe('Recomendaciones para la Copa Mundial de la FIFA 2026')
	})

	it('gives MINSAL\'s alerts no kind and leaves their title alone', () => {
		expect(describeAlert({ title: 'Alerta epidemiológica por sarampión' }, 'alerts')).toEqual({ kind: null, label: '', short: 'Alerta epidemiológica por sarampión' })
	})

	// Over what the publishers really wrote: the short title is the end of the original
	// (less the OPS/OMS's date), and what went is one of the fixed openings, nothing else.
	it('loses nothing but the fixed openings over the captured titles', () => {
		const FIXED = /^(ALERTA DE RETIRO DEL MERCADO N[°º] ?\d+\/\d+ (DEL PRODUCTO FARMAC[ÉE]UTICO )?|NOTA INFORMATIVA DE FARMACOVIGILANCIA[:.]? |(Alerta|Actualización) epidemiológica[ :-]+)?$/i
		const feeds = { 'isp-anamed.xml': 'isp_anamed', 'isp-anamed-2026-07.xml': 'isp_anamed', 'isp-retiro-2026-07.xml': 'isp_anamed', 'isp-farmacovigilancia.xml': 'isp_pharmacovigilance', 'isp-vigilancia-de-cosmeticos.xml': 'isp_cosmetics', 'paho-alertas-p0.html': 'paho_alerts', 'paho-alertas-p1.html': 'paho_alerts' }
		for (const [name, sector] of Object.entries(feeds)) {
			for (const title of captured(name)) {
				const tipo = { al: 'alerta', ac: 'actualizacion' }[title.slice(0, 2).toLowerCase()] ?? 'otro'
				const { short, kind } = describeAlert({ title, tipo }, sector)
				const [opening, closing] = title.split(short)
				expect(opening, title).toMatch(FIXED)
				expect(opening !== '', title).toBe(/^(ALERTA DE RETIRO|NOTA INFORMATIVA DE FARMACOV|(Alerta|Actualización) epidemiológica)/i.test(title))
				expect(closing, title).toMatch(sector === 'paho_alerts' ? /^([ ,.-]+\d{1,2} (de )?[a-z]+ del? 20\d\d\.?)?$/ : /^$/)
				expect(kind === 'retiro', title).toBe(title.startsWith('ALERTA DE RETIRO'))
			}
		}
	})
})

describe('tipoOptions', () => {
	// Deliberately NOT in the menu's order — an options builder that did no ordering
	// must not pass on a list that arrived sorted.
	const ALERTS = [{ kind: 'otro' }, { kind: 'actualizacion' }, { kind: 'retiro' }, { kind: null }, { kind: 'retiro' }]

	it('offers the kinds the list carries, in a fixed order, a recall once whatever its number', () => {
		expect(tipoOptions(ALERTS)).toEqual([
			{ id: 'retiro', count: 2, label: 'Retiro del mercado' },
			{ id: 'actualizacion', count: 1, label: 'Actualización' },
			{ id: 'otro', count: 1, label: 'Otra publicación' },
		])
	})

	it('offers nothing for a list whose items carry no kind', () => {
		expect(tipoOptions([{ kind: null }])).toEqual([])
	})
})

describe('the state half (L3-17)', () => {
	// The setup shim answers no initial-state node, so `sources` is the
	// fallback {} — which makes THIS suite the missing-key path (L3-14):
	// an undefined key reads as degraded, never as a publisher saying zero.
	it('reads a missing fuente as degraded, not as empty', () => {
		expect(reports).toEqual({ items: [], fetched_at: null, degraded: true })
	})

	// source() is that rule for any id: every sector the registry names, and one it does not.
	it('reads any id the page does not carry as degraded', () => {
		for (const { id } of SECTORS) {
			expect(source(id), id).toEqual({ items: [], fetched_at: null, degraded: true })
		}
		expect(source('no_such_id')).toEqual({ items: [], fetched_at: null, degraded: true })
	})

	// The split, completed (L7-01): the shim is gone, so a pure import can
	// no longer drag the loadState machinery with it. The import sites
	// resolve to pure.js directly — what this pins is the ABSENCE of the
	// re-export, which is the property the split existed to deliver.
	it('no longer re-exports the pure half', () => {
		for (const name of ['fold', 'fecha', 'mes', 'degradedText', 'countText', 'emptyText', 'tally', 'yearOptions', 'monthOptions', 'tipoOptions', 'FUENTES', 'SITIOS']) {
			expect(stateExports).not.toHaveProperty(name)
		}
	})
})

describe('mes (L3-19)', () => {
	// The assertion tests/setup.js's own comment has promised since it was
	// written — "mes() must render 'julio de 2026', never 'July 2026" — and
	// no test ever made.
	it('renders the month in the page\'s locale', () => {
		expect(mes('2026-07')).toBe('julio de 2026')
	})
})
