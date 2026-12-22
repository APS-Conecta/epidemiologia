<!--
	The "leído + NcDateTime" provenance fragment, once (L3-22).

	This renders the fragment alone: "leído <NcDateTime…>"; the caller places it after its own
	text and owns whether there is anything to show.
-->
<template>
	<template v-if="fetchedAt">
		· {{ t('epidemiologia', 'leído') }}
		<NcDateTime :timestamp="fetchedAt * 1000" relativeTime="long" />
	</template>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import NcDateTime from '@nextcloud/vue/components/NcDateTime'

defineProps({
	/** Epoch seconds, the wire's unit — the component multiplies once, here. */
	fetchedAt: { type: Number, default: null },
})
</script>
