/*
 * SPDX-FileCopyrightText: 2026 APS Conecta
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest'
import { pageStarts } from '../../src/fit.js'

describe('pageStarts', () => {
	// Two columns a page, 1000 wide with a gap of 20: columns at 0, 510, 1020, 1530, …
	it('starts a page at the first row past the page before it', () => {
		expect(pageStarts([0, 0, 510, 1020, 1020, 1530, 2040], 1020)).toEqual([0, 3, 6])
	})

	it('is not moved by a subpixel', () => {
		expect(pageStarts([0, 509.99, 1019.98, 1530.01], 1020)).toEqual([0, 2])
	})

	it('answers one page for rows in one column, and for none', () => {
		expect(pageStarts([0, 0, 0], 1020)).toEqual([0])
		expect(pageStarts([], 1020)).toEqual([0])
	})
})
