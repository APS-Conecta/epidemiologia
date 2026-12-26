<!--
	Shared by every pane that shows a list. Extracted rather than duplicated
	because this is the only signal a clinician gets that the list in front of them
	may be incomplete — two copies of that wording would eventually disagree.

	It used to name MINSAL in its own template, which is exactly why the ISP pane
	wrote a second copy and Inicio a third and fourth. The fuente is a prop now, and
	the sentence lives in pure.js so there is one of it.
-->
<template>
	<NcNoteCard type="warning">
		<strong>{{ t('epidemiologia', 'Problemas técnicos.') }}</strong>
		{{ degradedText(names, sources.every((s) => s.kept)) }}
		<span v-if="sources.length > 1" class="epi-notice__sites">{{ t('epidemiologia', 'Sitios oficiales:') }}</span>
		<template v-for="{ name, url } in sources" :key="url">
			<!-- eslint-disable-next-line vue/no-useless-mustaches -- a bare space here is dropped, and inside the link it is underlined -->
			{{ ' ' }}<a
				class="epi-notice__link"
				:href="url"
				target="_blank"
				rel="noopener noreferrer">{{ sources.length === 1 ? t('epidemiologia', 'Ver en el sitio oficial') : name }} ↗</a>
		</template>
	</NcNoteCard>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import { computed } from 'vue'
import NcNoteCard from '@nextcloud/vue/components/NcNoteCard'
import { degradedText } from '../pure.js'

const props = defineProps({
	/** Who could not be reached, named mid-sentence ("MINSAL", "el ISP"), their page, and whether a last copy is shown: [{ name, url, kept }]. */
	sources: { type: Array, required: true },
})

/** "el ISP y la OPS/OMS": one sentence, however many failed, in Spanish like the names it joins. */
const names = computed(() => new Intl.ListFormat('es').format(props.sources.map((s) => s.name)))
</script>

<style scoped>
.epi-notice__sites {
	margin-inline-end: var(--default-grid-baseline);
}

/* Nextcloud gives a link the colour of its text and no underline. */
.epi-notice__link {
	text-decoration: underline;
	margin-inline-end: calc(var(--default-grid-baseline) * 3);
}
</style>
