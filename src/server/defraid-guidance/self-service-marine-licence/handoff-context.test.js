import { describe, expect, test, vi } from 'vitest'
import {
  getHandoffContext,
  isHandoffAttempt,
  saveHandoffContext
} from './handoff-context.js'
import {
  cacheMcmsContextFromQueryParams,
  clearMcmsContextCache,
  getMcmsContextFromCache
} from '#src/server/common/helpers/mcms-context/cache-mcms-context.js'
import { mcmsAnswersDownloadUrl } from '#src/server/test-helpers/mocks/mcms.js'

const createRequest = (query, store = new Map()) => ({
  query,
  url: new URL(
    `http://localhost:3000/guidance/self-service-marine-licence?${new URLSearchParams(query)}`
  ),
  logger: { info: vi.fn(), warn: vi.fn() },
  yar: {
    get: (key) => store.get(key),
    set: (key, value) => store.set(key, value),
    clear: (key) => store.delete(key)
  }
})

const validQuery = {
  FAST_TRACK: 'true',
  outcomeType: 'WO_FAST_TRACK_MLA',
  pdfDownloadUrl: mcmsAnswersDownloadUrl,
  ACTIVITY_TYPE: 'DREDGE'
}

describe('self-service marine licence hand-off', () => {
  test('saves a valid hand-off', () => {
    const request = createRequest(validQuery)

    expect(saveHandoffContext(request)).toBe(true)
    expect(getHandoffContext(request)).toEqual({
      activityType: 'DREDGE',
      pdfDownloadUrl: mcmsAnswersDownloadUrl,
      iatQueryString: request.url.search
    })
  })

  test.each([
    ['FAST_TRACK missing', { FAST_TRACK: undefined }],
    ['FAST_TRACK not true', { FAST_TRACK: 'false' }],
    ['FAST_TRACK repeated', { FAST_TRACK: ['true', 'true'] }],
    ['ACTIVITY_TYPE missing', { ACTIVITY_TYPE: undefined }],
    ['ACTIVITY_TYPE unknown', { ACTIVITY_TYPE: 'OTHER' }],
    ['pdfDownloadUrl missing', { pdfDownloadUrl: undefined }],
    [
      'pdfDownloadUrl repeated',
      { pdfDownloadUrl: [mcmsAnswersDownloadUrl, mcmsAnswersDownloadUrl] }
    ],
    [
      'pdfDownloadUrl on another host',
      {
        pdfDownloadUrl:
          'https://example.com/path/journey/self-service/outcome-document/abc'
      }
    ],
    [
      'pdfDownloadUrl with a script scheme',
      { pdfDownloadUrl: 'javascript:alert(1)' }
    ]
  ])(
    'rejects a hand-off with %s and keeps the earlier one',
    (_name, change) => {
      const store = new Map()
      const earlierRequest = createRequest(
        {
          ...validQuery,
          ACTIVITY_TYPE: 'DEPOSIT',
          pdfDownloadUrl: `${mcmsAnswersDownloadUrl}-earlier`
        },
        store
      )
      expect(saveHandoffContext(earlierRequest)).toBe(true)
      const earlier = getHandoffContext(earlierRequest)
      const request = createRequest({ ...validQuery, ...change }, store)

      expect(saveHandoffContext(request)).toBe(false)
      expect(getHandoffContext(request)).toEqual(earlier)
      expect(request.logger.warn).toHaveBeenCalledTimes(1)
      expect(request.logger.warn).toHaveBeenCalledWith(
        {
          event: {
            action: 'self-service-marine-licence:handoff-rejected',
            outcome: 'failure',
            reason: expect.any(String)
          }
        },
        'Self-service marine licence hand-off rejected'
      )
    }
  )

  test.each([
    [
      'comma-separated',
      'CLEARANCE_DREDGING_HERITAGE,CLEARANCE_DREDGING_OPERATIONAL'
    ],
    [
      'repeated',
      ['CLEARANCE_DREDGING_HERITAGE', 'CLEARANCE_DREDGING_OPERATIONAL']
    ]
  ])('accepts %s mapped answers', (_name, value) => {
    const request = createRequest({
      ...validQuery,
      CLEARANCE_DREDGING_ACTIVITIES: value
    })

    expect(saveHandoffContext(request)).toBe(true)
  })

  test('replaces an earlier hand-off', () => {
    const store = new Map()
    saveHandoffContext(createRequest(validQuery, store))
    const request = createRequest(
      { ...validQuery, ACTIVITY_TYPE: 'DEPOSIT' },
      store
    )
    saveHandoffContext(request)

    expect(getHandoffContext(request).activityType).toBe('DEPOSIT')
  })

  test('returns null when nothing is saved', () => {
    expect(getHandoffContext(createRequest({}))).toBeNull()
  })

  test.each([
    [{ FAST_TRACK: 'x' }, true],
    [{ pdfDownloadUrl: 'x' }, true],
    [{}, false],
    [{ utm_source: 'x' }, false]
  ])('isHandoffAttempt(%o) is %s', (query, expected) => {
    expect(isHandoffAttempt(query)).toBe(expected)
  })

  test('keeps exemption and self-service hand-offs apart', () => {
    const store = new Map()
    const arriveOnExemption = (activityType, article) => {
      const exemptionRequest = createRequest(
        {
          ACTIVITY_TYPE: activityType,
          ARTICLE: article,
          pdfDownloadUrl: mcmsAnswersDownloadUrl
        },
        store
      )
      exemptionRequest.raw = {
        req: {
          url: exemptionRequest.url.pathname + exemptionRequest.url.search
        }
      }
      cacheMcmsContextFromQueryParams(exemptionRequest)
    }
    arriveOnExemption('CON', '17')
    const request = createRequest(validQuery, store)
    saveHandoffContext(request)
    const saved = getHandoffContext(request)

    expect(getMcmsContextFromCache(request)).toMatchObject({
      activityType: 'CON',
      article: '17'
    })

    arriveOnExemption('DEPOSIT', '25')

    expect(getMcmsContextFromCache(request)).toMatchObject({
      activityType: 'DEPOSIT',
      article: '25'
    })
    expect(getHandoffContext(request)).toEqual(saved)

    clearMcmsContextCache(request)

    expect(getHandoffContext(request).activityType).toBe('DREDGE')
  })
})
