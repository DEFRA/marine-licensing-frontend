import { describe, expect, test } from 'vitest'
import { REDACTION_LABEL } from '#src/server/common/helpers/marine-licence/redaction-label.js'
import { formatPreferredDates, buildSummaryData } from './summary-data.js'
import { invoicingReviewData } from './invoicing/invoicing-review-data.js'
import {
  mockMarineLicenceApplication,
  mockRedactions
} from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'

describe('formatPreferredDates', () => {
  test('returns formatted range when both start and end are present', () => {
    expect(
      formatPreferredDates({
        start: { month: '07', year: '2026' },
        end: { month: '08', year: '2027' }
      })
    ).toBe('July 2026 to August 2027')
  })

  test('returns null when either start and end are absent', () => {
    expect(
      formatPreferredDates({ end: { month: '12', year: '2025' } })
    ).toBeNull()
    expect(
      formatPreferredDates({ start: { month: '12', year: '2025' } })
    ).toBeNull()
  })

  test('returns redacted text unchanged', () => {
    expect(formatPreferredDates(`From ${REDACTION_LABEL}`)).toBe(
      `From ${REDACTION_LABEL}`
    )
  })

  test('returns null when input is null', () => {
    expect(formatPreferredDates(null)).toBeNull()
  })

  test('returns null when month is missing', () => {
    expect(formatPreferredDates({ start: { year: '2025' } })).toBeNull()
  })

  test('returns null when year is missing', () => {
    expect(formatPreferredDates({ start: { month: '06' } })).toBeNull()
  })
})

describe('buildSummaryData', () => {
  test('formats preferredDates and spreads remaining marine licence fields', () => {
    const result = buildSummaryData(mockMarineLicenceApplication)

    expect(result).toMatchObject({
      ...mockMarineLicenceApplication,
      preferredDates: 'July 2026 to August 2027',
      invoicing: invoicingReviewData(mockMarineLicenceApplication.invoicing)
    })
  })

  test('passes redactions through untouched', () => {
    const result = buildSummaryData({
      ...mockMarineLicenceApplication,
      redactions: mockRedactions
    })

    expect(result).toMatchObject({
      preferredDates: 'July 2026 to August 2027',
      redactions: mockRedactions
    })
  })
})
