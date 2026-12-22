<!--
	SPDX-FileCopyrightText: 2026 APS Conecta
	SPDX-License-Identifier: AGPL-3.0-or-later
-->
<!--
	The foot of the menu, on every screen: the way into EPIVIGILA, and when each
	institution was last read (#221).

	EPIVIGILA is a door and not a page. What a clinician acts on is who can enter and
	what to do when they can't, and that the password is never typed here. It hands
	over no form: MINSAL's page for them answers nobody (ADR-0014), and the SEREMI has
	its own.

	The readings are also the credit owed to the institutions whose work every screen is
	built out of.
-->
<template>
	<footer class="epi-foot">
		<section class="epi-foot__card">
			<p>
				{{ t('epidemiologia', 'Notificación obligatoria. Solo con conexión a Red MINSAL; si no puedes entrar, notifica a la SEREMI. La clave única se escribe solo en el sitio del MINSAL.') }}
			</p>
			<NcButton
				wide
				href="https://epivigila.minsal.cl/"
				target="_blank"
				rel="noopener noreferrer">
				{{ t('epidemiologia', 'Abrir EPIVIGILA') }} ↗
			</NcButton>
		</section>

		<section>
			<h2 class="epi-foot__title">
				{{ t('epidemiologia', 'Última lectura') }}
			</h2>
			<ul class="epi-foot__readings">
				<li v-for="reading in readings" :key="reading.name">
					<span>{{ reading.name }}</span>
					<span v-if="reading.degraded" class="epi-foot__down">
						<Alert :size="16" />
						{{ t('epidemiologia', 'sin contacto') }}
					</span>
					<NcDateTime v-else-if="reading.fetchedAt" :timestamp="reading.fetchedAt * 1000" relativeTime="short" />
					<span v-else>{{ t('epidemiologia', 'sin fecha') }}</span>
				</li>
			</ul>
		</section>
	</footer>
</template>

<script setup>
import { t } from '@nextcloud/l10n'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcDateTime from '@nextcloud/vue/components/NcDateTime'
import Alert from 'vue-material-design-icons/Alert.vue'
import { lastReadings } from '../pure.js'
import { reports, sectors } from '../state.js'

const readings = lastReadings([...sectors, { id: 'reports', group: 'isp', feed: reports }])
</script>

<style scoped>
.epi-foot {
	display: flex;
	flex-direction: column;
	gap: calc(var(--default-grid-baseline) * 3);
	padding: calc(var(--default-grid-baseline) * 2);
	font-size: var(--font-size-small);
}

.epi-foot p {
	margin: 0 0 calc(var(--default-grid-baseline) * 2);
}

.epi-foot__card {
	padding: calc(var(--default-grid-baseline) * 3);
	border: 1px solid var(--color-border);
	border-radius: var(--border-radius-container);
	background: var(--color-main-background);
}

.epi-foot__title {
	margin: 0 calc(var(--default-grid-baseline) * 2) var(--default-grid-baseline);
	font: inherit;
	font-weight: var(--font-weight-heading);
	color: var(--color-text-maxcontrast);
}

.epi-foot__readings {
	margin: 0;
	padding: 0 calc(var(--default-grid-baseline) * 2);
	list-style: none;
}

.epi-foot__readings li {
	display: flex;
	flex-wrap: wrap;
	justify-content: space-between;
	gap: 0 calc(var(--default-grid-baseline) * 2);
}

.epi-foot__down {
	display: inline-flex;
	align-items: center;
	gap: var(--default-grid-baseline);
	font-weight: var(--font-weight-heading);
	color: var(--color-warning-text);
}
</style>
