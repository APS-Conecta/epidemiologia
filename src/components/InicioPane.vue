<!--
	What is new, in one window (#219): MINSAL's latest alerta vigente, the others in
	force under it, the latest of the ISP and the OPS/OMS by date beside them, and the
	weekly reports along the bottom.

	It holds to the window at every size. A list shows the entries that fit whole and
	leaves the rest to Alertas; an earlier board squeezed its cards instead, and their
	text overlapped (#20, ADR-0019).
-->
<template>
	<section class="epi-fill epi-fill--always epi-inicio">
		<PaneHeader :title="paneName('inicio')" />

		<!-- The Departamento de Epidemiología is not in it: it has never answered this
		     server, and a notice that never leaves is one nobody reads. Alertas names it. -->
		<DegradedNotice v-if="down.length" class="epi-inicio__notice" :sources="down" />

		<div class="epi-inicio__board">
			<div class="epi-inicio__column">
				<article v-if="lead" class="epi-lead">
					<p class="epi-lead__when">
						<b>{{ t('epidemiologia', 'Última alerta vigente del MINSAL') }}</b> · {{ fecha(lead.date) || mes(lead.month) }}
					</p>
					<h2 class="epi-lead__title">
						{{ lead.title }}
					</h2>
					<NcButton
						:href="lead.url"
						target="_blank"
						rel="noopener noreferrer">
						{{ t('epidemiologia', 'Abrir el documento') }} ↗
					</NcButton>
				</article>
				<!-- Said of the one page that answered: the Departamento's may not have. -->
				<p v-else-if="!vigentes.degraded" class="epi-inicio__none">
					{{ t('epidemiologia', 'La página de alertas vigentes del MINSAL no trae ninguna en este momento.') }}
				</p>

				<section v-if="minsal.length > 1" class="epi-inicio__list epi-inicio__also">
					<header class="epi-inicio__head">
						<h2>{{ t('epidemiologia', 'También vigentes') }}</h2>
						<NcButton variant="tertiary" @click="$emit('open', 'alertas', 'minsal')">
							{{ t('epidemiologia', 'Ver las {cuantas} del MINSAL', { cuantas: minsal.length }) }}
						</NcButton>
					</header>
					<ul ref="alsoList" class="epi-inicio__rows">
						<li v-for="alert in alsoFits ? also : []" :key="alert.url">
							<AlertRow :alert="alert" />
						</li>
					</ul>
				</section>
			</div>

			<section class="epi-inicio__list">
				<header class="epi-inicio__head">
					<h2>{{ t('epidemiologia', 'Lo último del ISP y la OPS/OMS') }}</h2>
					<NcButton variant="tertiary" @click="$emit('open', 'alertas')">
						{{ t('epidemiologia', 'Ver todas las alertas') }}
					</NcButton>
				</header>
				<ul ref="latestList" class="epi-inicio__rows epi-inicio__latest" :class="{ 'epi-inicio__latest--one': !latestFits }">
					<li v-for="alert in latestFits ? latest : latest.slice(0, 1)" :key="alert.url">
						<AlertRow :alert="alert" />
					</li>
				</ul>
			</section>
		</div>

		<WeekStrip brief class="epi-inicio__weeks" />
	</section>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import { ref } from 'vue'
import NcButton from '@nextcloud/vue/components/NcButton'
import AlertRow from './AlertRow.vue'
import DegradedNotice from './DegradedNotice.vue'
import PaneHeader from './PaneHeader.vue'
import WeekStrip from './WeekStrip.vue'
import { useFitPages } from '../fit.js'
import { paneName } from '../panes.js'
import { fecha, mes, unreachable } from '../pure.js'
import { alerts, reports, sectors, source } from '../state.js'

defineEmits(['open'])

/** More rows than any window shows: the rest are never laid out here, only on Alertas. */
const ENOUGH = 20

const vigentes = source('alerts')
const minsal = alerts.filter((a) => a.group === 'minsal')
const lead = minsal[0]

const alsoList = ref(null)
const { visible: also, fits: alsoFits } = useFitPages(ref(minsal.slice(1, ENOUGH)), alsoList)

const latestList = ref(null)
const { visible: latest, fits: latestFits } = useFitPages(ref(alerts.filter((a) => a.group !== 'minsal').slice(0, ENOUGH)), latestList)

const down = unreachable([
	...sectors.filter((s) => s.id !== 'epi_alerts'),
	{ id: 'reports', group: 'isp', feed: reports },
])
</script>

<style scoped>
.epi-inicio__notice {
	margin-block: 0 calc(var(--default-grid-baseline) * 3);
}

.epi-inicio__board {
	flex: 1 0 auto;
	display: grid;
	grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
	gap: calc(var(--default-grid-baseline) * 8);
}

.epi-inicio__column,
.epi-inicio__list {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.epi-inicio__column {
	gap: calc(var(--default-grid-baseline) * 3);
}

.epi-inicio__also {
	flex: 1;
}

.epi-inicio__head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0 calc(var(--default-grid-baseline) * 4);
}

.epi-inicio__head h2 {
	margin: 0;
	font-size: 1.35em;
	line-height: 1.3;
}

.epi-inicio__none {
	margin: 0;
}

/* One column of whole rows; what does not fit flows into a second one, off to the
   right, and fit.js leaves it out. height: 0 so the rows never make the board
   taller: it is the board that says how many of them show. */
.epi-inicio__rows {
	flex: 1;
	height: 0;
	margin: 0;
	padding: 0;
	list-style: none;
	columns: 1;
	column-gap: calc(var(--default-grid-baseline) * 8);
	column-fill: auto;
	overflow: clip;
}

.epi-inicio__rows > li {
	break-inside: avoid;
}

/* Room for one entry of three lines, so the pane scrolls before this list empties. */
.epi-inicio__latest {
	min-height: calc(var(--default-clickable-area) * 3);
}

/* The newest title is longer than the room left: it is shown whole and the pane scrolls. */
.epi-inicio__latest--one {
	flex: none;
	height: auto;
}

.epi-inicio__weeks {
	margin-top: calc(var(--default-grid-baseline) * 3);
	padding-top: calc(var(--default-grid-baseline) * 3);
	border-top: 1px solid var(--color-border);
}

.epi-lead {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: calc(var(--default-grid-baseline) * 2.5);
	padding: calc(var(--default-grid-baseline) * 4) calc(var(--default-grid-baseline) * 5);
	border-radius: var(--border-radius-container);
	background: var(--color-primary-element);
	color: var(--color-primary-element-text);
}

.epi-lead__when,
.epi-lead__title {
	margin: 0;
	color: inherit;
}

/* Whole, however long: it tells the clinic what to do. A phone with a notice is the exception, below. */
.epi-lead__title {
	font-size: 1.3em;
	line-height: 1.3;
	overflow-wrap: anywhere;
}

/* «También vigentes» is one press away on Alertas; a phone keeps what is newest. */
@media (max-width: 1024px) {
	.epi-lead {
		gap: calc(var(--default-grid-baseline) * 1.5);
		padding: calc(var(--default-grid-baseline) * 2.5) calc(var(--default-grid-baseline) * 4);
	}

	.epi-lead__title {
		font-size: 1.1em;
	}

	/* Beside a notice, only what a phone's window has room for: Alertas has the title whole. */
	.epi-inicio__notice + .epi-inicio__board .epi-lead__title {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 4;
		overflow: hidden;
	}

	/* Its longest heading takes one line on a phone. */
	.epi-inicio__head h2 {
		font-size: 1.15em;
	}

	.epi-inicio__weeks {
		margin-top: calc(var(--default-grid-baseline) * 2);
		padding-top: calc(var(--default-grid-baseline) * 2);
	}

	.epi-inicio__board {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		gap: calc(var(--default-grid-baseline) * 3);
	}

	.epi-inicio__also {
		display: none;
	}
}
</style>
