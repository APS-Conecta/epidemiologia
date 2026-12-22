<!--
	Every sector's alerts as one list, newest first (ADR-0019).

	The six sectors were a pane each, so "what is new?" took six visits and a note
	the ISP files twice was met twice. Merging, order and one-entry-per-URL are
	pure.js's; this pane narrows the result and says whose each alert is.
-->
<template>
	<section class="epi-fill">
		<PaneHeader :title="paneName('alertas')" />

		<DegradedNotice v-if="down.length" :sources="down" />

		<FilterBar
			:query="query"
			:count="countLabel"
			:fetchedAt="fetchedAt"
			:active="activeFilters"
			@update:query="query = $event"
			@clear="clearFilter">
			<NcRadioGroup
				class="epi-institutions"
				:label="t('epidemiologia', 'Institución')"
				hideLabel
				:modelValue="institution ?? ALL"
				@update:modelValue="$emit('update:institution', $event === ALL ? null : $event)">
				<NcRadioGroupButton :label="t('epidemiologia', 'Todas')" :value="ALL" />
				<NcRadioGroupButton
					v-for="(fuente, group) in FUENTES"
					:key="group"
					:label="fuente.caption"
					:value="group" />
			</NcRadioGroup>
			<FilterMenu
				:label="t('epidemiologia', 'Año')"
				radioName="alertas-year"
				:anyLabel="t('epidemiologia', 'Todos los años')"
				:options="years"
				:modelValue="year"
				@update:modelValue="year = $event">
				<template #icon>
					<CalendarRange :size="18" />
				</template>
			</FilterMenu>
			<FilterMenu
				:label="t('epidemiologia', 'Mes')"
				radioName="alertas-month"
				:anyLabel="t('epidemiologia', 'Todos los meses')"
				:options="months"
				:modelValue="month"
				@update:modelValue="month = $event">
				<template #icon>
					<CalendarMonthOutline :size="18" />
				</template>
			</FilterMenu>
			<!-- Not drawn for MINSAL alone, whose page gives no kind. -->
			<FilterMenu
				v-if="tipos.length"
				:label="t('epidemiologia', 'Tipo')"
				radioName="alertas-tipo"
				:anyLabel="t('epidemiologia', 'Todos los tipos')"
				:options="tipos"
				:modelValue="tipo"
				@update:modelValue="tipo = $event">
				<template #icon>
					<ShapeOutline :size="18" />
				</template>
			</FilterMenu>
		</FilterBar>

		<ul v-show="shown.length" ref="list" class="epi-list">
			<li v-for="alert in visible" :key="alert.url" class="epi-list__row">
				<!-- Inside the row, so a month's heading never ends a column alone. -->
				<h3 v-if="alert.opens" class="epi-month">
					{{ alert.opens }}
				</h3>
				<AlertRow :title="alert.short" :original="alert.title" :url="alert.url">
					<template #meta>
						<span class="epi-alert__when">
							<b>{{ FUENTES[alert.group].caption }}</b>
							<template v-if="alert.label"> · {{ alert.label }}</template>
							<!-- The month alone where the publisher gives no day: its heading
							     may be a column or a page away. -->
							· {{ fecha(alert.date) || mes(alert.month) }}
						</span>
					</template>
				</AlertRow>
			</li>
		</ul>
		<ListPager
			:page="page"
			:pages="pages"
			@turn="turn" />

		<!--
			Three emptinesses, and telling them apart is the whole point. Items that no
			filter lets through are the reader's search, not the publisher's silence.
			Zero items, answered, is the publisher saying zero. Zero items, NOT answered,
			is neither: the warning above is the whole truth, and a "Sin alertas" beside
			it would be the claim L3-14 exists to refuse. layout.mjs check 11 holds it.
		-->
		<NcEmptyContent
			v-if="!shown.length && items.length"
			:name="t('epidemiologia', 'Sin coincidencias')"
			:description="t('epidemiologia', 'Nada en esta lista coincide con esos filtros.')">
			<template #icon>
				<Magnify :size="20" />
			</template>
		</NcEmptyContent>
		<NcEmptyContent
			v-else-if="!items.length && !down.length"
			:name="t('epidemiologia', 'Sin alertas')"
			:description="institution ? emptyText(FUENTES[institution].name) : undefined">
			<template #icon>
				<Magnify :size="20" />
			</template>
		</NcEmptyContent>
	</section>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import { computed, ref, watch } from 'vue'
import NcEmptyContent from '@nextcloud/vue/components/NcEmptyContent'
import NcRadioGroup from '@nextcloud/vue/components/NcRadioGroup'
import NcRadioGroupButton from '@nextcloud/vue/components/NcRadioGroupButton'
import CalendarMonthOutline from 'vue-material-design-icons/CalendarMonthOutline.vue'
import CalendarRange from 'vue-material-design-icons/CalendarRange.vue'
import Magnify from 'vue-material-design-icons/Magnify.vue'
import ShapeOutline from 'vue-material-design-icons/ShapeOutline.vue'
import AlertRow from './AlertRow.vue'
import DegradedNotice from './DegradedNotice.vue'
import FilterBar from './FilterBar.vue'
import FilterMenu from './FilterMenu.vue'
import ListPager from './ListPager.vue'
import PaneHeader from './PaneHeader.vue'
import { useFilters } from '../filters.js'
import { useFitPages } from '../fit.js'
import { paneName, SECTORS } from '../panes.js'
import { countText, emptyText, fecha, FUENTES, mergeSectors, mes, openMonths, tipoOptions, unreachable } from '../pure.js'
import { source } from '../state.js'

const props = defineProps({
	/** The institution shown, by its key in FUENTES; null for all. */
	institution: { type: [String, null], default: null },
})

defineEmits(['update:institution'])

/** A radio's value is a string, so "every institution" needs one of its own. */
const ALL = 'all'

const sectors = SECTORS.map((sector) => ({ ...sector, feed: source(sector.id) }))
const everything = mergeSectors(sectors)

const chosen = computed(() => sectors.filter((s) => !props.institution || s.group === props.institution))
const items = computed(() => everything.filter((a) => !props.institution || a.group === props.institution))
const down = computed(() => unreachable(chosen.value))

/** The oldest reading among the lists shown: the page is as fresh as its stalest part. */
const fetchedAt = computed(() => {
	const read = chosen.value.map((s) => s.feed.fetched_at).filter(Boolean)
	return read.length ? Math.min(...read) : null
})

const { query, year, month, years, months, matches, active, clear } = useFilters(items, {
	yearOf: (a) => a.year,
	monthOf: (a) => a.month,
	textOf: (a) => a.title,
})

// The Tipo is this pane's own predicate, composed on the shared three (useFilters' docblock).
const tipo = ref(null)
const tipos = computed(() => tipoOptions(items.value))
watch(tipos, (options) => {
	if (tipo.value && !options.some((o) => o.id === tipo.value)) {
		tipo.value = null
	}
})

const shown = computed(() => matches.value.filter((a) => !tipo.value || a.kind === tipo.value))

const list = ref(null)
const { visible, page, pages, turn } = useFitPages(computed(() => openMonths(shown.value)), list)

/** The shared tokens, plus the Tipo's — worded as its menu words it. */
const activeFilters = computed(() => (tipo.value
	? [...active.value, { id: 'tipo', label: tipos.value.find((o) => o.id === tipo.value)?.label ?? tipo.value }]
	: active.value))

/**
 * @param {string} id - which token was dismissed
 */
function clearFilter(id) {
	if (id === 'tipo') {
		tipo.value = null
	} else {
		// Anything else is useFilters', which ignores ids it does not own.
		clear(id)
	}
}

const countLabel = computed(() => countText(chosen.value.map((s) => s.feed), everything.length, shown.value.length))
</script>

<style scoped>
.epi-institutions {
	flex: 0 1 auto;
}

/* At 360px the four buttons are 6px wider than the pane at the default size. */
@media (max-width: 480px) {
	.epi-institutions {
		font-size: var(--font-size-small);
	}
}

/*
	Two columns of whole rows, as tall as the window leaves: fit.js reads where each
	row landed. Space between rows is padding, never margin: a column break swallows a
	margin, and a page would then hold other rows than the ones measured.
*/
.epi-list {
	flex: 1;
	/* Taller than the longest title in the narrowest column. In a window too low for
	   it the pane outgrows the window and scrolls; no row is ever cut. */
	min-height: calc(var(--default-clickable-area) * 8);
	margin: 0;
	padding: 0;
	list-style: none;
	columns: 2;
	column-gap: calc(var(--default-grid-baseline) * 8);
	column-fill: auto;
	overflow: clip;
}

.epi-list__row {
	break-inside: avoid;
}

/* One column that scrolls with the pane, on the app's one breakpoint. */
@media (max-width: 1024px) {
	.epi-list {
		flex: none;
		min-height: 0;
		columns: auto;
	}
}

.epi-month {
	margin: 0;
	padding: calc(var(--default-grid-baseline) * 3) calc(var(--default-grid-baseline) * 2) var(--default-grid-baseline);
	font-size: inherit;
	color: var(--color-text-maxcontrast);
}

.epi-month::first-letter {
	text-transform: uppercase;
}

.epi-alert__when {
	color: var(--color-text-maxcontrast);
	font-size: var(--font-size-small);
	font-variant-numeric: tabular-nums;
}
</style>
