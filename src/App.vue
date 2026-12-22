<template>
	<NcContent appName="epidemiologia">
		<!--
			aria-label, because the library warns without it and Files sets one
			("Archivos"). Measured on the instance in #26: ours was null, which is
			the one unambiguous defect that ticket found.
		-->
		<NcAppNavigation :aria-label="t('epidemiologia', 'Epidemiología')">
			<!-- `#list`: one flat list and no captions. The panes are screens, and
			     whose an alert is, each entry says itself (ADR-0019). -->
			<template #list>
				<NcAppNavigationItem
					v-for="pane in PANES"
					:key="pane.id"
					:name="paneName(pane.id)"
					:active="current === pane.id"
					@click="current = pane.id">
					<template #icon>
						<component :is="ICONS[pane.icon]" :size="20" />
					</template>
				</NcAppNavigationItem>
			</template>

			<!--
				The footer is what gives the column a bottom. #26 measured four items
				totalling 164px floating in a 562px column, against Files anchoring its
				own with a search field above and settings below — that emptiness, not
				the slot, is what read as "not a Nextcloud app". It carries the source
				attribution for EVERY publisher we read.

				It named only MINSAL until 2026-08-03, while half the app was the ISP's,
				and cited ADR-0004 for the obligation — an ADR about the DEIS REM
				extracts, which this app never fetches. It credits the three
				institutions whose pages the fuentes read: two of MINSAL's, the ISP's
				and the OPS/OMS's (src/pure.js's SITIOS lists each page a reader is
				sent to). The credit is owed whatever the licence: every screen here
				is built out of their work.

				The credit, and not a link beside it: every pane already links to the
				source it came from, on the row that came from it. A second, permanent
				link to the site as a whole is the same fact a fifth time.
			-->
			<template #footer>
				<footer class="epi-nav-footer">
					{{ t('epidemiologia', 'Fuentes: MINSAL, Instituto de Salud Pública y OPS/OMS') }}
				</footer>
			</template>
		</NcAppNavigation>

		<NcAppContent :pageHeading="t('epidemiologia', 'Epidemiología')">
			<div class="epi">
				<!--
					v-show, never v-if — the tablero pane holds an iframe whose Power BI
					report takes 15–20 s to paint; unmounting it on every tab switch would
					re-pay that each time.

					One boundary PER PANE (L3-21): every pane is v-show-mounted together on
					first paint, so a fault while drawing one must not take the others
					down with it — the rest survive any one pane's fault. ErrorBoundary
					renders no wrapper element of its own, so each pane's <section>
					stays a direct child of `.epi`: layout.mjs's `.epi > section` count and
					the `:has()` sizing rule below match unchanged. v-show rides the pane
					component, never the boundary: ErrorBoundary renders its slot as a
					fragment, and Vue silently drops directives on a component whose root
					is not an element (prod strips the warning); on the pane component the
					directive lands on its root <section> — an element — and works. Each
					pane component must keep exactly one element root for this to hold.
				-->
				<ErrorBoundary
					v-for="pane in paneComponents"
					:key="pane.id">
					<!-- `mounted` bound IN-TEMPLATE, not through a v-bind object
					     (F5): nested refs are not unwrapped in v-bind objects,
					     and the tablero's first-open latch would read as
					     always-truthy. The template's render proxy unwraps
					     `tableroSeen` here. `institution`, like `mounted`, is
					     undefined, and so no attribute, on the panes that take none. -->
					<component
						:is="pane.component"
						v-show="current === pane.id"
						:key="pane.id === 'alertas' ? visit : undefined"
						:institution="pane.id === 'alertas' ? institution : undefined"
						:mounted="pane.id === 'tablero' ? tableroSeen : undefined"
						@update:institution="institution = $event"
						@open="open" />
				</ErrorBoundary>
			</div>
		</NcAppContent>
	</NcContent>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import { markRaw, ref, watch } from 'vue'
import NcAppContent from '@nextcloud/vue/components/NcAppContent'
import NcAppNavigation from '@nextcloud/vue/components/NcAppNavigation'
import NcAppNavigationItem from '@nextcloud/vue/components/NcAppNavigationItem'
import NcContent from '@nextcloud/vue/components/NcContent'
import Alert from 'vue-material-design-icons/Alert.vue'
import ChartBellCurve from 'vue-material-design-icons/ChartBellCurve.vue'
import ChartBox from 'vue-material-design-icons/ChartBox.vue'
import Home from 'vue-material-design-icons/Home.vue'
import ShieldAccount from 'vue-material-design-icons/ShieldAccount.vue'
import AlertsPane from './components/AlertsPane.vue'
import EpivigilaPane from './components/EpivigilaPane.vue'
import ErrorBoundary from './components/ErrorBoundary.vue'
import InicioPane from './components/InicioPane.vue'
import ReportPane from './components/ReportPane.vue'
import TableroPane from './components/TableroPane.vue'
import { paneName, PANES } from './panes.js'

const current = ref('inicio')

// Latches on first open and never resets, so the iframe mounts exactly once.
const tableroSeen = ref(false)
watch(current, (pane) => {
	if (pane === 'tablero') {
		tableroSeen.value = true
	}
})

/** The institution Alertas shows, null for all: Inicio's links choose it (ADR-0019). */
const institution = ref(null)

/** Alertas' key: a link opens it anew, so a search left there cannot hide what the link promised. */
const visit = ref(0)

/**
 * The registry's icon names → the icon components (names, so panes.js stays
 * node-loadable — L3-18). A name missing here renders no glyph and no error,
 * so panes.test.js reads this map for every name the registry uses.
 */
const ICONS = {
	home: markRaw(Home),
	alert: markRaw(Alert),
	'chart-box': markRaw(ChartBox),
	'chart-bell-curve': markRaw(ChartBellCurve),
	'shield-account': markRaw(ShieldAccount),
}

/*
 * The panes the content area renders, in registry order: the registry cannot
 * hold `.vue` imports and stay node-loadable, so the component map lives here
 * and the panes div walks this list through per-pane boundaries (L3-21).
 */
const COMPONENTS = {
	inicio: markRaw(InicioPane),
	alertas: markRaw(AlertsPane),
	informe: markRaw(ReportPane),
	tablero: markRaw(TableroPane),
	epivigila: markRaw(EpivigilaPane),
}

const paneComponents = PANES.map(({ id }) => ({ id, component: COMPONENTS[id] }))

/**
 * Open a pane by name, and Alertas on one institution when a link names it.
 *
 * @param {string} pane - the pane's registry id
 * @param {string|null} group - the institution's key in FUENTES, or none for all
 */
function open(pane, group = null) {
	if (pane === 'alertas') {
		institution.value = group
		visit.value++
	}
	current.value = pane
}
</script>

<style scoped>
/*
	No font sizes and no raw pixels. core/css/styles.scss already sets body to
	--default-font-size with --default-line-height, and apps.scss sets h2 to 1.8em;
	the old stylesheet fought both, which is why the app looked wrong beside
	official ones. Everything here is a token or a multiple of the grid baseline.
*/
/*
	The left inset clears the navigation toggle, and that is the whole reason it is
	not a round number.

	`.app-navigation-toggle-wrapper` is `position: absolute; left: 308px` INSIDE the
	navigation, so the button floats over the first ~42px of the content area — and
	it is not a child of `main`, so nothing in a pane can push it out of the way.
	At 32px of inset it sat on top of the first letter of every pane heading:
	`elementFromPoint` at the "I" of "Informe" returned the toggle's icon, not the
	text. Files leaves the same corner clear, which is why its toolbar begins after
	the hamburger rather than under it.

	One clickable area plus FOUR baselines, not two: two clears the button by a
	single pixel, which both looks cramped and would collide again the moment the
	platform nudges that wrapper. Four leaves ~9px of air.
*/
.epi {
	max-width: 1100px;
	padding: calc(var(--default-grid-baseline) * 6) calc(var(--default-grid-baseline) * 8)
		calc(var(--default-grid-baseline) * 10)
		calc(var(--default-clickable-area) + var(--default-grid-baseline) * 4);
}

/* Inicio takes the pane's whole width for its board of tiles. Not its height:
   it used to be held to the viewport so the board never scrolled, and with six
   tiles that squeezed cards shorter than their text, which then ran over the
   card below (#20 measured the same below 1024px). It scrolls
   now — see InicioPane's .epi-inicio. */
.epi:has(> .epi-inicio:not([style*="display: none"])) {
	max-width: none;
	padding-bottom: calc(var(--default-grid-baseline) * 6);
}

/* A pane that fills the window is as tall as the content area and scrolls nothing,
   until the window is too low for its list's own minimum (ADR-0019). */
@media (min-width: 1025px) {
	.epi:has(> .epi-fill:not([style*="display: none"])) {
		box-sizing: border-box;
		height: 100%;
		max-width: none;
		padding-bottom: calc(var(--default-grid-baseline) * 3);
	}

	.epi-fill {
		display: flex;
		flex-direction: column;
		height: 100%;
	}
}

.epi-nav-footer {
	padding: calc(var(--default-grid-baseline) * 3) calc(var(--default-grid-baseline) * 4);
	border-top: 1px solid var(--color-border);
	color: var(--color-text-maxcontrast);
	font-size: var(--font-size-small);
}
</style>
