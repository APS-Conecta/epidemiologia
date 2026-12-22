import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PANE_IDS, paneName, PANES, SECTORS } from '../../src/panes.js'

/** A repo file as text — the other side of a contract this module cannot import. */
const text = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')

describe('paneName (L3-19)', () => {
	it('names every pane the registry carries', () => {
		for (const id of PANE_IDS) {
			expect(typeof paneName(id)).toBe('string')
			expect(paneName(id)).not.toBe('')
		}
		expect(paneName('informe')).toBe('Circulación de Virus Respiratorios')
		expect(paneName('alertas')).toBe('Alertas')
	})

	it('answers undefined for an unknown id rather than crashing mid-render', () => {
		expect(paneName('no-such-pane')).toBeUndefined()
	})
})

describe('the registry (L3-18)', () => {
	it('holds five panes in navigation order, each with an icon', () => {
		expect(PANE_IDS).toEqual(['inicio', 'alertas', 'informe', 'tablero', 'epivigila'])
		for (const pane of PANES) {
			expect(typeof pane.icon).toBe('string')
		}
	})

	it('holds the six sectors, in the order that decides which copy is kept', () => {
		expect(SECTORS.map((s) => [s.id, s.group])).toEqual([
			['alerts', 'minsal'],
			['epi_alerts', 'minsal'],
			['isp_anamed', 'isp'],
			['isp_pharmacovigilance', 'isp'],
			['isp_cosmetics', 'isp'],
			['paho_alerts', 'ops'],
		])
	})

	// state.js reads a key the page does not carry as degraded (L3-14), so an id
	// misspelled here would render "sin contacto" forever and fail nowhere. The
	// ids are a contract with PHP; this reads PHP's side of it.
	it('spells every sector\'s id the way Service/Sources.php declares it', () => {
		const php = text('lib/Service/Sources.php')
		for (const { id } of SECTORS) {
			expect(php, id).toContain(`= '${id}';`)
		}
	})

	// The registry holds icon NAMES; App.vue maps them to components. A name the
	// map lacks renders no glyph and no error — a blank row among iconed ones.
	it('has a component in App.vue for every icon it names', () => {
		const app = text('src/App.vue')
		for (const { id, icon } of PANES) {
			expect(app, id).toMatch(new RegExp(`^\\t'?${icon}'?: markRaw\\(`, 'm'))
		}
	})
})
