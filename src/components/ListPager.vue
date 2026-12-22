<!--
	«Anterior», «Página 1 de 10», «Siguiente».

	aria-disabled and not disabled at either end: a button that disables itself drops
	the keyboard's focus to the page, just as the reader arrives at the last one.

	With one page it is hidden and keeps its height on a computer: fit.js measures the
	list beside it, and a pager that came and went would change what fits.
-->
<template>
	<nav class="epi-pager" :class="{ 'epi-pager--single': pages === 1 }" :aria-label="t('epidemiologia', 'Páginas')">
		<NcButton
			variant="tertiary"
			:class="{ 'epi-pager__end': page === 0 }"
			:aria-disabled="page === 0"
			@click="$emit('turn', -1)">
			{{ t('epidemiologia', 'Anterior') }}
		</NcButton>
		<span role="status">{{ t('epidemiologia', 'Página {page} de {pages}', { page: page + 1, pages }) }}</span>
		<NcButton
			variant="tertiary"
			:class="{ 'epi-pager__end': page === pages - 1 }"
			:aria-disabled="page === pages - 1"
			@click="$emit('turn', 1)">
			{{ t('epidemiologia', 'Siguiente') }}
		</NcButton>
	</nav>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import NcButton from '@nextcloud/vue/components/NcButton'

defineProps({
	/** Counted from 0. */
	page: { type: Number, required: true },
	pages: { type: Number, required: true },
})

defineEmits(['turn'])
</script>

<style scoped>
.epi-pager {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: calc(var(--default-grid-baseline) * 4);
	padding-top: calc(var(--default-grid-baseline) * 2);
	font-variant-numeric: tabular-nums;
}

.epi-pager__end {
	opacity: .5;
}

.epi-pager--single {
	visibility: hidden;
}

@media (max-width: 1024px) {
	.epi-pager--single {
		display: none;
	}
}
</style>
