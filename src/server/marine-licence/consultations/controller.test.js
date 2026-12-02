import { vi } from 'vitest'
import {
  consultationsController,
  CONSULTATIONS_VIEW_ROUTE
} from './controller.js'
import { authenticatedGetRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { apiRoutes } from '#src/server/common/constants/routes.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')

const consultation = (ref, overrides = {}) => ({
  id: `id-${ref}`,
  projectName: `Project ${ref}`,
  applicationReference: `MLA/2026/${ref}`,
  marinePlanAreas: ['South inshore'],
  consultationType: 'REQUEST_FOR_ADVICE',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-11-06T09:00:00.000Z',
  duration: 14,
  ...overrides
})

describe('#consultationsController', () => {
  const authenticatedGetRequestMock = vi.mocked(authenticatedGetRequest)

  const render = async (consultations, query = {}) => {
    authenticatedGetRequestMock.mockResolvedValueOnce({
      payload: { value: { consultations } }
    })
    const h = { view: vi.fn() }
    const request = { query, logger: { error: vi.fn(), warn: vi.fn() } }

    await consultationsController.handler(request, h)

    const [route, context] = h.view.mock.calls[0]
    return { request, route, context }
  }

  const references = (rows) => rows.map((cells) => cells[1].text)

  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-11-20T10:00:00.000Z')
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('Should fetch consultations and render the template', async () => {
    const { request, route, context } = await render([consultation('10001')])

    expect(authenticatedGetRequestMock).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS
    )
    expect(route).toBe(CONSULTATIONS_VIEW_ROUTE)
    expect(context).toEqual({
      pageTitle: 'Consultations',
      heading: 'Consultations',
      openConsultationsPath: '/consultations',
      headings: expect.any(Array),
      consultations: [expect.any(Array)]
    })
  })

  test('Should exclude past, responded and unknown-status consultations', async () => {
    const { context } = await render([
      consultation('10001'),
      consultation('10002', {
        consultationStartDate: '2026-11-05T09:00:00.000Z'
      }),
      consultation('10003', { consultationStatus: 'RESPONDED' }),
      consultation('10004', { consultationStatus: 'SOMETHING_ELSE' }),
      consultation('10005', {
        consultationType: 'APPLICATION_NOTIFICATION',
        consultationStatus: 'NO_RESPONSE_NEEDED'
      })
    ])

    expect(references(context.consultations)).toEqual([
      'MLA/2026/10001',
      'MLA/2026/10005'
    ])
  })

  test('Should keep and log consultations without a duration', async () => {
    const { request, context } = await render([
      consultation('10001', { duration: undefined }),
      consultation('10002')
    ])

    expect(references(context.consultations)).toEqual([
      'MLA/2026/10002',
      'MLA/2026/10001'
    ])
    expect(request.logger.warn).toHaveBeenCalledWith(
      'Open consultations without a closing date: MLA/2026/10001'
    )
  })

  test('Should not log a warning when every consultation has a duration', async () => {
    const { request } = await render([consultation('10001')])

    expect(request.logger.warn).not.toHaveBeenCalled()
  })

  test('Should sort by closing date ascending by default', async () => {
    const { context } = await render([
      consultation('10001', {
        consultationStartDate: '2026-11-10T09:00:00.000Z'
      }),
      consultation('10002')
    ])

    expect(references(context.consultations)).toEqual([
      'MLA/2026/10002',
      'MLA/2026/10001'
    ])
    expect(context.headings[5].ariaSort).toBe('ascending')
  })

  test('Should sort by the requested column and order', async () => {
    const { context } = await render(
      [consultation('10009'), consultation('10010')],
      { sort: 'reference', order: 'desc' }
    )

    expect(references(context.consultations)).toEqual([
      'MLA/2026/10010',
      'MLA/2026/10009'
    ])
    expect(context.headings[1].ariaSort).toBe('descending')
  })

  test('Should log the error and render an empty table when the fetch fails', async () => {
    authenticatedGetRequestMock.mockRejectedValueOnce(new Error('API Error'))
    const h = { view: vi.fn() }
    const request = { query: {}, logger: { error: vi.fn(), warn: vi.fn() } }

    await consultationsController.handler(request, h)

    expect(request.logger.error).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Error fetching consultations'
    )
    expect(h.view).toHaveBeenCalledWith(
      CONSULTATIONS_VIEW_ROUTE,
      expect.objectContaining({ consultations: [] })
    )
  })
})
