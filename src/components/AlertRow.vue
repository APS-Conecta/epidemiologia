<!--
	One row in a list of alerts.

	It exists because the ISP's and MINSAL's panes once DIVERGED. The ISP pane rendered its own row
	so titles wrap; the MINSAL pane used NcListItem, which truncates its name to one
	line no matter what — `one-line` does not gate it, the base rule carries nowrap,
	and there is no `name` slot to render into. So at 360px the MINSAL pane showed
	21 characters of a 252-character oficio and six rows read as six identical ones.

	Both fuentes put the useful half at the END of the title — MINSAL after the
	oficio number, the ISP after the product — which is the reasoning #35 already
	recorded for one of them and this applies to both.

	The date is a column of its own, the day over its month, so the eye runs down it.
-->
<template>
	<div class="epi-alert">
		<!-- The parts are for the eye; a screen reader is given the date in one piece. -->
		<div class="epi-alert__date">
			<span class="hidden-visually">{{ fecha(alert.date) || mes(alert.month) }}</span>
			<b v-if="when.day" aria-hidden="true">{{ when.day }}</b>
			<span aria-hidden="true">{{ when.month }}</span>
			<span v-if="when.year" aria-hidden="true">{{ when.year }}</span>
		</div>
		<div class="epi-alert__body">
			<p class="epi-alert__meta">
				<b>{{ FUENTES[alert.group].caption }}</b>
				<template v-if="alert.label">
					· {{ alert.label }}
				</template>
			</p>
			<a
				class="epi-alert__title"
				:href="alert.url"
				:title="alert.title"
				target="_blank"
				rel="noopener noreferrer">{{ alert.short }}</a>
		</div>
	</div>
</template>

<script setup>
import { computed } from 'vue'
import { dateParts, fecha, FUENTES, mes } from '../pure.js'

const props = defineProps({
	/** One entry of state.js's `alerts`. The link's tooltip keeps the title whole. */
	alert: { type: Object, required: true },
})

const when = computed(() => dateParts(props.alert, new Date().getFullYear()))
</script>

<style scoped>
.epi-alert {
	display: grid;
	grid-template-columns: calc(var(--default-grid-baseline) * 10) minmax(0, 1fr);
	gap: calc(var(--default-grid-baseline) * 3);
	padding: calc(var(--default-grid-baseline) * 1.5) calc(var(--default-grid-baseline) * 2);
	border-bottom: 1px solid var(--color-border);
	border-radius: var(--border-radius-element);
}

.epi-alert:hover {
	background: var(--color-background-hover);
}

/*
	Wraps in FULL, on every viewport. No max-width, no clamp, no ellipsis — and
	that is a decision, not an omission.

	Measured with the 75 real alerts: full titles cost 18 screens at 360px against
	12 with a two-line clamp, and on a desktop the difference is under 1% because
	the titles already fit in two lines there. So the clamp is nearly free and was
	proposed on exactly those grounds.

	Rejected 2026-08-03: what is being abbreviated is the subject of an oficio that
	instructs a clinic on what to do about a disease. Someone has to be able to read
	what was issued, not a prefix of it. A list that is long because the content is
	long is honest; a list that is short because it hid the disease name is not.

	What did come down is the boilerplate, not the subject: the publisher's repeated
	opening is the entry's label, and the link's tooltip keeps the title whole.

	overflow-wrap: anywhere, and it is load-bearing. MINSAL titles carry tokens
	like B27_N_1709_REFUERZA_VACUNACION_CONTRA_SARAMPION_2025 — 52 characters with
	no break opportunity in them — so min-content for this row was 505px and the
	pane overflowed a 360px phone by 225. NcListItem never showed that because its
	nowrap + ellipsis hid it; wrapping is what makes it visible.

	`anywhere` rather than `break-word`: only the former shrinks the intrinsic
	minimum, and the intrinsic minimum is precisely what was overflowing.
	Caught by scripts/layout.sh before this reached a commit.
*/
.epi-alert__title {
	color: var(--color-main-text);
	text-decoration: none;
	font-weight: var(--font-weight-heading);
	overflow-wrap: anywhere;
}

.epi-alert__title:hover,
.epi-alert__title:focus-visible {
	text-decoration: underline;
}

.epi-alert__date {
	display: flex;
	flex-direction: column;
	color: var(--color-text-maxcontrast);
	font-size: var(--font-size-small);
	line-height: 1.2;
	font-variant-numeric: tabular-nums;
}

.epi-alert__date b {
	font-size: 1.5em;
	line-height: 1.1;
	color: var(--color-main-text);
}

.epi-alert__meta {
	margin: 0;
	color: var(--color-text-maxcontrast);
	font-size: var(--font-size-small);
}

.epi-alert__meta b {
	color: var(--color-primary-element);
}
</style>
