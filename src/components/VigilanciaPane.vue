<!--
	SPDX-FileCopyrightText: 2026 APS Conecta
	SPDX-License-Identifier: AGPL-3.0-or-later
-->
<!--
	Respiratory viruses in one window: the ISP's weekly reports in a row, and MINSAL's
	tablero in all the height left (#220).
-->
<template>
	<section class="epi-fill epi-fill--always">
		<PaneHeader :title="paneName('vigilancia')" />

		<DegradedNotice
			v-if="reports.degraded"
			class="epi-vigilancia__notice"
			:sources="[{ name: FUENTES.isp.name, url: SITIOS.reports, kept: reports.items.length > 0 }]" />

		<WeekStrip>
			<NcActions
				v-if="older.length"
				:menuName="t('epidemiologia', 'Más semanas')"
				variant="tertiary"
				forceMenu>
				<template #icon>
					<CalendarRange :size="20" />
				</template>
				<NcActionLink
					v-for="report in older"
					:key="report.url"
					:href="report.url"
					target="_blank"
					rel="noopener noreferrer">
					<template #icon>
						<FilePdfBox :size="20" />
					</template>
					{{ t('epidemiologia', 'Semana {se} · {mes}', { se: report.se || '—', mes: mes(report.month) }) }}
				</NcActionLink>
			</NcActions>
		</WeekStrip>

		<header class="epi-tablero__head">
			<h2>{{ t('epidemiologia', 'Tablero ETI e IRAG') }}</h2>
			<NcButton
				v-if="tablero"
				variant="tertiary"
				:href="tablero"
				target="_blank"
				rel="noopener noreferrer">
				{{ t('epidemiologia', 'Abrir en una pestaña nueva') }} ↗
			</NcButton>
		</header>

		<!--
			v-if on the iframe, never on the pane: the pane is v-show in App.vue precisely
			so this element survives a change of screen. With v-if on the pane the iframe
			would unmount every time and re-pay Power BI's 15–20 s paint.

			referrerpolicy: without it the full intranet URL goes to Microsoft on every
			load. The CSP frame domain lives in PageController.
		-->
		<iframe
			v-if="mounted && tablero"
			class="epi-frame"
			:src="tablero"
			:title="t('epidemiologia', 'Situación Epidemiológica Vigilancia ETI e IRAG')"
			loading="lazy"
			referrerpolicy="no-referrer"
			allowfullscreen />

		<!-- The URL never reached the page (L3-15): a blank iframe "looks to
		     everyone like MINSAL being down" — the exact sentence smoke.sh's
		     CSP check was written against. Named, not blank. -->
		<NcEmptyContent
			v-else-if="mounted"
			:name="t('epidemiologia', 'Tablero no disponible')"
			:description="t('epidemiologia', 'La dirección del tablero no llegó a la página. Recargar suele resolverlo.')">
			<template #icon>
				<ChartBox :size="20" />
			</template>
		</NcEmptyContent>
	</section>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import NcActionLink from '@nextcloud/vue/components/NcActionLink'
import NcActions from '@nextcloud/vue/components/NcActions'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcEmptyContent from '@nextcloud/vue/components/NcEmptyContent'
import CalendarRange from 'vue-material-design-icons/CalendarRange.vue'
import ChartBox from 'vue-material-design-icons/ChartBox.vue'
import FilePdfBox from 'vue-material-design-icons/FilePdfBox.vue'
import DegradedNotice from './DegradedNotice.vue'
import PaneHeader from './PaneHeader.vue'
import WeekStrip from './WeekStrip.vue'
import { paneName } from '../panes.js'
import { FUENTES, LATEST_WEEKS, mes, SITIOS } from '../pure.js'
import { reports, tablero } from '../state.js'

// Latches true on first open and never resets, so the report paints exactly once.
defineProps({
	mounted: { type: Boolean, default: false },
})

const older = reports.items.slice(LATEST_WEEKS)
</script>

<style scoped>
.epi-vigilancia__notice {
	margin-block: 0 calc(var(--default-grid-baseline) * 3);
}

.epi-tablero__head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0 calc(var(--default-grid-baseline) * 4);
	margin-block: calc(var(--default-grid-baseline) * 2);
}

.epi-tablero__head h2 {
	margin: 0;
	font-size: 1.35em;
	line-height: 1.3;
}

/* All the height left, down to the least the report can be read in. */
.epi-frame {
	flex: 1 0 calc(var(--default-clickable-area) * 10);
	box-sizing: border-box;
	width: 100%;
	border: 1px solid var(--color-border);
	border-radius: var(--border-radius-container);
	background: var(--color-main-background);
}
</style>
