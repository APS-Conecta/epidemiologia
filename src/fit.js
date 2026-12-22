/*
 * SPDX-FileCopyrightText: 2026 APS Conecta
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

/**
 * The index of the first row of each page.
 *
 * @param {number[]} lefts - each row's distance from the list's left edge, all rows laid out
 * @param {number} stride - one page's width plus the gap to the next one
 * @return {number[]} Always starts at 0, rows or none.
 */
export function pageStarts(lefts, stride) {
	const starts = [0]
	let current = 0
	lefts.forEach((left, i) => {
		// The tenth absorbs subpixel rounding: columns sit at whole fractions of a page.
		const page = Math.floor(left / stride + 0.1)
		if (page > current) {
			current = page
			starts.push(i)
		}
	})
	return starts
}

/**
 * A list cut into pages of the rows that fit whole in it.
 *
 * The browser does the packing: the list is a CSS multi-column box of fixed height
 * whose rows don't break, so with every row in it the ones that don't fit flow into
 * columns off to the right, and where a row landed says its page. All rows are in
 * the document only while they are measured, before anything is painted; after that
 * only the page's are, so the keyboard cannot reach a hidden one.
 *
 * Where the stylesheet gives the list no fixed height (a phone), nothing flows
 * sideways and there is one page: the breakpoint lives in the CSS alone.
 *
 * @param {import('vue').Ref<Array>} rows - every row, in order
 * @param {import('vue').Ref<HTMLElement>} list - the element whose children they are
 * @return {object} `{ visible, fits, page, pages, turn }`; `page` counts from 0
 */
export function useFitPages(rows, list) {
	const starts = ref([0])
	const page = ref(0)
	const measuring = ref(true)
	/** Whether the first row fits whole: a list with a floor of its own never needs to ask. */
	const fits = ref(true)

	const visible = computed(() => (measuring.value
		? rows.value
		: rows.value.slice(starts.value[page.value], starts.value[page.value + 1])))

	/** Hidden, the list has no width to measure: it stays pending until it shows. */
	async function measure() {
		measuring.value = true
		fits.value = true
		await nextTick()
		const box = list.value
		if (!box?.clientWidth) {
			return
		}
		const { left } = box.getBoundingClientRect()
		const stride = box.clientWidth + (Number.parseFloat(getComputedStyle(box).columnGap) || 0)
		// A new size keeps the reader at the row they were on, not at the page number.
		const first = starts.value[page.value]
		starts.value = pageStarts([...box.children].map((row) => row.getBoundingClientRect().left - left), stride)
		page.value = starts.value.findLastIndex((start) => start <= first)
		fits.value = !box.children[0] || (box.children[0].getClientRects().length === 1 && box.children[0].offsetHeight <= box.clientHeight)
		measuring.value = false
	}

	watch(rows, () => {
		starts.value = [0]
		page.value = 0
		measure()
	})

	// The size changes with the window and when the pane shows; a font that arrives
	// late changes the rows inside a list that keeps its size.
	const observer = new ResizeObserver(measure)
	onMounted(() => {
		// A screen may leave the list out altogether, when it has nothing to put in it.
		if (list.value) {
			observer.observe(list.value)
		}
		document.fonts.addEventListener('loadingdone', measure)
	})
	onBeforeUnmount(() => {
		observer.disconnect()
		document.fonts.removeEventListener('loadingdone', measure)
	})

	const pages = computed(() => starts.value.length)

	/**
	 * @param {number} step - 1 for the next page, -1 for the one before
	 */
	function turn(step) {
		page.value = Math.min(Math.max(page.value + step, 0), pages.value - 1)
	}

	return { visible, fits, page, pages, turn }
}
