<!--
	SPDX-FileCopyrightText: 2026 APS Conecta
	SPDX-License-Identifier: AGPL-3.0-or-later
-->
<!--
	The latest weekly reports in a row, each opening its PDF. The slot takes what a
	screen puts after them.
-->
<template>
	<section class="epi-weeks">
		<h2 class="epi-weeks__title">
			{{ t('epidemiologia', 'Virus respiratorios') }}
		</h2>
		<ul v-if="reports.items.length" class="epi-weeks__list" :class="{ 'epi-weeks__list--brief': brief }">
			<li v-for="report in reports.items.slice(0, LATEST_WEEKS)" :key="report.url">
				<!-- The number needs the word: "49" alone reads as a day. The report's own
				     title is added as hidden text, never as an aria-label, which would
				     replace the words a voice user sees (WCAG 2.5.3). -->
				<a
					class="epi-week"
					:href="report.url"
					target="_blank"
					rel="noopener noreferrer">
					{{ t('epidemiologia', 'Semana') }} <b>{{ report.se || '—' }}</b>
					<span class="hidden-visually">{{ report.title }} (PDF)</span>
				</a>
			</li>
		</ul>
		<!-- Only of a publisher who answered: of one nobody could read, the notice speaks (L3-16). -->
		<p v-else-if="!reports.degraded" class="epi-weeks__none">
			{{ t('epidemiologia', 'El ISP no trae informes en este momento.') }}
		</p>
		<slot />
	</section>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import { LATEST_WEEKS } from '../pure.js'
import { reports } from '../state.js'

defineProps({
	/** Three weeks on a phone, where the screen offers all of them elsewhere. */
	brief: { type: Boolean, default: false },
})
</script>

<style scoped>
.epi-weeks {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: calc(var(--default-grid-baseline) * 2) calc(var(--default-grid-baseline) * 5);
}

.epi-weeks__title,
.epi-weeks__none {
	margin: 0;
}

.epi-weeks__title {
	font-size: 1.2em;
	line-height: 1.3;
}

.epi-weeks__list {
	flex: 1 1 280px;
	min-width: 0;
	display: flex;
	flex-wrap: wrap;
	gap: calc(var(--default-grid-baseline) * 2);
	margin: 0;
	padding: 0;
	list-style: none;
}

.epi-weeks__list li {
	flex: 1 1 calc(var(--default-grid-baseline) * 19);
	min-width: 0;
}

.epi-week {
	display: flex;
	flex-wrap: wrap;
	align-items: baseline;
	justify-content: center;
	gap: 0 calc(var(--default-grid-baseline) * 1.5);
	min-height: var(--default-clickable-area);
	padding: var(--default-grid-baseline);
	border-radius: var(--border-radius-element);
	background: var(--color-background-dark);
	color: var(--color-main-text);
	font-size: var(--font-size-small);
	text-decoration: none;
}

/* One row, whatever its width: here the height belongs to the alerts. */
.epi-weeks__list--brief {
	flex-wrap: nowrap;
}

/* The current week is the first one; the tint only repeats it. */
.epi-weeks__list li:first-child .epi-week {
	background: var(--color-primary-element-light);
	color: var(--color-primary-element-light-text);
}

.epi-week:hover,
.epi-week:focus-visible {
	text-decoration: underline;
}

.epi-week b {
	font-size: 1.5em;
	font-variant-numeric: tabular-nums;
}

/* Three weeks are what a phone's width holds in one row. */
@media (max-width: 1024px) {
	.epi-weeks__list--brief li:nth-child(n + 4) {
		display: none;
	}
}
</style>
