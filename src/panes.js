import { t } from '@nextcloud/l10n'

/**
 * The pane registry (L3-18): id → name, icon, order — one place.
 *
 * App.vue renders the navigation and the panes from it, layout.mjs derives its
 * count from its ids, and the suites walk it. Icons are NAMES, not imports —
 * this module stays loadable by plain node, which is the property layout.mjs and
 * the tests consume.
 *
 * A pane is a screen, not a publisher: every alert sector is read on the one
 * Alertas pane, and each entry there says whose it is (ADR-0019).
 */
export const PANES = [
	{ id: 'inicio', icon: 'home' },
	{ id: 'alertas', icon: 'alert' },
	{ id: 'informe', icon: 'chart-bell-curve' },
	{ id: 'tablero', icon: 'chart-box' },
	{ id: 'epivigila', icon: 'shield-account' },
]

/**
 * The alert sectors: the backend id (Service/Sources.php) of each list, and its
 * publisher by the key FUENTES uses (src/pure.js). Alertas merges them in this
 * order, so of a document two sectors list, the first one here is the one kept.
 */
export const SECTORS = [
	{ id: 'alerts', group: 'minsal' },
	{ id: 'epi_alerts', group: 'minsal' },
	{ id: 'isp_anamed', group: 'isp' },
	{ id: 'isp_pharmacovigilance', group: 'isp' },
	{ id: 'isp_cosmetics', group: 'isp' },
	{ id: 'paho_alerts', group: 'ops' },
]

const PANE_NAMES = {
	inicio: () => t('epidemiologia', 'Inicio'),
	alertas: () => t('epidemiologia', 'Alertas'),
	informe: () => t('epidemiologia', 'Circulación de Virus Respiratorios'),
	tablero: () => t('epidemiologia', 'Tablero ETI e IRAG'),
	epivigila: () => t('epidemiologia', 'EPIVIGILA'),
}

const SECTOR_NAMES = {
	alerts: () => t('epidemiologia', 'Alertas vigentes'),
	epi_alerts: () => t('epidemiologia', 'Departamento de Epidemiología'),
	isp_anamed: () => t('epidemiologia', 'Medicamentos (ANAMED)'),
	isp_pharmacovigilance: () => t('epidemiologia', 'Farmacovigilancia'),
	isp_cosmetics: () => t('epidemiologia', 'Vigilancia de cosméticos'),
	paho_alerts: () => t('epidemiologia', 'Alertas y actualizaciones'),
}

/**
 * Thunks rather than plain strings: `t()` needs the l10n bundle loaded. An
 * unknown id answers undefined (F2) — the registry has no entry for it, and
 * crashing mid-render over a typo'd id is the caller's fault, named as such
 * by the unit pin.
 *
 * @param id
 */
export function paneName(id) {
	return PANE_NAMES[id]?.()
}

/**
 * @param id
 */
export function sectorName(id) {
	return SECTOR_NAMES[id]?.()
}

/** The registry's ids, in order — what layout.mjs counts and the tests walk. */
export const PANE_IDS = PANES.map((pane) => pane.id)
