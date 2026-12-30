import { vi } from 'vitest'
import {
  consultationsController,
  consultationsPostController,
  CONSULTATIONS_RESULTS_VIEW_ROUTE,
  CONSULTATIONS_VIEW_ROUTE
} from './controller.js'
import { authenticatedPostRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { apiRoutes } from '#src/server/common/constants/routes.js'
import { createMockConsultation } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  CONSULTATIONS_ERROR_KEY,
  CONSULTATIONS_FILTER_SESSION_KEY
} from '#src/server/common/constants/cache.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/plugins/auth/utils.js')
vi.mock(
  '~/src/server/common/helpers/marine-licence/consultation/assignable-users.js'
)

const ALEX_ID = 'alex-id'
const USERS = { [ALEX_ID]: 'Alex Williams' }

const mockBackend = (value) =>
  vi.mocked(authenticatedPostRequest).mockResolvedValueOnce({
    payload: { value }
  })

const buildRequest = ({
  query = {},
  payload,
  sessionFilters,
  headers = {}
} = {}) => ({
  query,
  payload,
  headers,
  state: {},
  logger: { error: vi.fn() },
  yar: {
    get: vi.fn().mockReturnValue(sessionFilters),
    set: vi.fn(),
    clear: vi.fn(),
    flash: vi.fn().mockReturnValue([])
  }
})

const buildH = () => ({
  view: vi.fn(),
  redirect: vi.fn().mockReturnValue('redirected'),
  response: vi.fn()
})

describe('#consultationsController', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-11-20T10:00:00.000Z')
    })
    vi.mocked(getUserSession).mockResolvedValue({
      organisationName: 'Natural England'
    })
    vi.mocked(getConsultationUsers).mockResolvedValue(USERS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const render = async (requestOptions, value) => {
    mockBackend(value)
    const request = buildRequest(requestOptions)
    const h = buildH()

    await consultationsController.handler(request, h)

    const [route, context] = h.view.mock.calls[0]
    return { request, route, context }
  }

  test('Should post the session filters to the backend and render the page', async () => {
    const sessionFilters = { type: ['REQUEST_FOR_ADVICE'] }
    const { request, route, context } = await render(
      { sessionFilters },
      {
        consultations: [createMockConsultation('10001')],
        openCount: 5,
        closedCount: 2,
        assignees: [ALEX_ID],
        appliedFilters: sessionFilters
      }
    )

    expect(request.yar.get).toHaveBeenCalledWith(
      CONSULTATIONS_FILTER_SESSION_KEY
    )
    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      { ...sessionFilters, view: 'open' }
    )
    expect(route).toBe(CONSULTATIONS_VIEW_ROUTE)
    expect(context).toMatchObject({
      pageTitle: 'Consultations',
      heading: 'Consultations',
      statusNavigation: [
        { text: 'Open (5)', href: '/consultations', active: true },
        { text: 'Closed (2)', href: '/consultations/closed', active: false }
      ],
      consultationView: 'open',
      tableCaption: 'Open consultations',
      assignPath: '/marine-licence/assign-consultation',
      assignSuccess: null,
      organisationName: 'Natural England',
      resultsCaption: "1 result found in 'All Natural England consultations'",
      filters: sessionFilters,
      isFilterApplied: true,
      clearHref: '/consultations?clear=true',
      consultations: [expect.any(Array)]
    })
    expect(context.filterCategories.map(({ heading }) => heading.text)).toEqual(
      ['Type']
    )
    expect(context.showOptions.map(({ value }) => value)).toContain(
      'assigned-to-someone-else'
    )
  })

  test('Should post an empty filter when the session has none', async () => {
    const { request, context } = await render(
      {},
      { consultations: [], openCount: 0, assignees: [], appliedFilters: {} }
    )

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      { view: 'open' }
    )
    expect(context).toMatchObject({
      isFilterApplied: false,
      filterCategories: []
    })
    expect(context.showOptions.map(({ value }) => value)).not.toContain(
      'assigned-to-someone-else'
    )
  })

  test('Should use the filters the backend applied, not the session copy', async () => {
    const { context } = await render(
      {
        sessionFilters: {
          show: 'assigned-to-someone-else',
          assignee: ['gone']
        }
      },
      {
        consultations: [],
        openCount: 0,
        assignees: [],
        appliedFilters: {}
      }
    )

    expect(context.filters).toEqual({})
    expect(context.resultsCaption).toBe(
      "0 results found in 'All Natural England consultations'"
    )
  })

  test('Should keep the sort in the clear link', async () => {
    const { context } = await render(
      { query: { sort: 'reference', order: 'desc' } },
      { consultations: [], openCount: 0, assignees: [], appliedFilters: {} }
    )

    expect(context.clearHref).toBe(
      '/consultations?sort=reference&order=desc&clear=true'
    )
    expect(context.sortState).toEqual({ sort: 'reference', order: 'desc' })
  })

  test('Should clear the session filters and redirect, keeping the sort', async () => {
    const request = buildRequest({
      query: { clear: 'true', sort: 'reference', order: 'desc' }
    })
    const h = buildH()

    const result = await consultationsController.handler(request, h)

    expect(request.yar.clear).toHaveBeenCalledWith(
      CONSULTATIONS_FILTER_SESSION_KEY
    )
    expect(h.redirect).toHaveBeenCalledWith(
      '/consultations?sort=reference&order=desc'
    )
    expect(result).toBe('redirected')
    expect(authenticatedPostRequest).not.toHaveBeenCalled()
  })

  test('Should keep the session filters when clear is not "true"', async () => {
    const request = buildRequest({ query: { clear: 'false' } })
    const h = buildH()

    await consultationsController.handler(request, h)

    expect(request.yar.clear).not.toHaveBeenCalled()
    expect(h.redirect).not.toHaveBeenCalled()
    expect(h.view).toHaveBeenCalled()
  })

  test('Should resolve assignee names for the table and the filter', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      organisationId: 'org-1',
      organisationName: 'Natural England'
    })

    const { request, context } = await render(
      {},
      {
        consultations: [
          createMockConsultation('10001', { assignedTo: ALEX_ID })
        ],
        openCount: 1,
        assignees: [ALEX_ID],
        appliedFilters: {}
      }
    )

    expect(getConsultationUsers).toHaveBeenCalledWith(request, 'org-1', [
      ALEX_ID,
      ALEX_ID
    ])
    expect(context.consultations[0].at(-1)).toEqual({ text: 'Alex Williams' })
    expect(context.assigneeOptions).toEqual([
      expect.objectContaining({ value: ALEX_ID, text: 'Alex Williams' })
    ])
  })

  test('Should show the success banner when the filters hide the assigned consultation', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      organisationName: 'Natural England',
      contactId: 'me'
    })
    mockBackend({
      consultations: [],
      openCount: 1,
      assignees: [ALEX_ID],
      appliedFilters: { show: 'unassigned' }
    })
    const request = buildRequest()
    request.yar.flash.mockReturnValue({
      ids: ['id-10001'],
      user: ALEX_ID,
      projectName: 'Project 10001'
    })
    const h = buildH()

    await consultationsController.handler(request, h)

    expect(h.view.mock.calls[0][1].assignSuccess).toEqual({
      count: 1,
      projectName: 'Project 10001',
      assignee: 'Alex Williams'
    })
  })

  test('Should show the yar flash error from the assign page', async () => {
    const error = {
      field: ['consultationIds'],
      href: '#consultationIds',
      text: 'Select the consultations you want to assign'
    }
    mockBackend({
      consultations: [createMockConsultation('10001')],
      openCount: 1,
      assignees: [],
      appliedFilters: {}
    })
    const request = buildRequest()
    request.yar.flash.mockImplementation((key) =>
      key === CONSULTATIONS_ERROR_KEY ? [error] : []
    )
    const h = buildH()

    await consultationsController.handler(request, h)

    expect(request.yar.flash).toHaveBeenCalledWith(CONSULTATIONS_ERROR_KEY)
    expect(h.view.mock.calls[0][1]).toEqual(
      expect.objectContaining({
        errorSummary: [error],
        errors: { consultationIds: error }
      })
    )
  })

  test('Should log the error and render an empty table when the fetch fails', async () => {
    vi.mocked(authenticatedPostRequest).mockRejectedValueOnce(
      new Error('API Error')
    )
    const request = buildRequest({ sessionFilters: { show: 'unassigned' } })
    const h = buildH()

    await consultationsController.handler(request, h)

    expect(request.logger.error).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Error fetching consultations'
    )
    expect(h.view).toHaveBeenCalledWith(
      CONSULTATIONS_VIEW_ROUTE,
      expect.objectContaining({
        consultations: [],
        statusNavigation: [
          expect.objectContaining({ text: 'Open (0)' }),
          expect.objectContaining({ text: 'Closed (0)' })
        ],
        filters: { show: 'unassigned' }
      })
    )
  })
})

describe('#consultationsPostController', () => {
  beforeEach(() => {
    vi.mocked(getUserSession).mockResolvedValue({
      organisationName: 'Natural England'
    })
    vi.mocked(getConsultationUsers).mockResolvedValue(USERS)
  })

  const payload = {
    show: 'unassigned',
    type: ['REQUEST_FOR_ADVICE'],
    sort: 'reference',
    order: 'desc'
  }

  test('Should save the filters to the session and redirect to the results, keeping the sort', async () => {
    const request = buildRequest({ payload })
    const h = buildH()

    await consultationsPostController.handler(request, h)

    expect(request.yar.set).toHaveBeenCalledWith(
      CONSULTATIONS_FILTER_SESSION_KEY,
      { show: 'unassigned', type: ['REQUEST_FOR_ADVICE'] }
    )
    expect(h.redirect).toHaveBeenCalledWith(
      '/consultations?sort=reference&order=desc#app-consultation-results'
    )
    expect(authenticatedPostRequest).not.toHaveBeenCalled()
  })

  test('Should redirect without a sort when none was posted', async () => {
    const request = buildRequest({ payload: { show: 'unassigned' } })
    const h = buildH()

    await consultationsPostController.handler(request, h)

    expect(h.redirect).toHaveBeenCalledWith(
      '/consultations#app-consultation-results'
    )
  })

  test('Should render the results partial for a client-side fetch', async () => {
    mockBackend({
      consultations: [createMockConsultation('10001')],
      openCount: 3,
      assignees: [],
      appliedFilters: { show: 'unassigned', type: ['REQUEST_FOR_ADVICE'] }
    })
    const request = buildRequest({
      payload,
      headers: { 'x-requested-with': 'XMLHttpRequest' }
    })
    const h = buildH()

    await consultationsPostController.handler(request, h)

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      { show: 'unassigned', type: ['REQUEST_FOR_ADVICE'], view: 'open' }
    )
    expect(h.view).toHaveBeenCalledWith(
      CONSULTATIONS_RESULTS_VIEW_ROUTE,
      expect.objectContaining({
        resultsCaption: "1 result found in 'Unassigned consultations'",
        sortState: { sort: 'reference', order: 'desc' }
      })
    )
  })

  describe('failAction', () => {
    const { failAction } = consultationsPostController.options.validate

    test('Should return 400 for a client-side fetch', () => {
      const takeover = vi.fn().mockReturnValue('taken-over')
      const code = vi.fn().mockReturnValue({ takeover })
      const h = { response: vi.fn().mockReturnValue({ code }) }
      const request = buildRequest({
        headers: { 'x-requested-with': 'XMLHttpRequest' }
      })

      expect(failAction(request, h, new Error('bad'))).toBe('taken-over')
      expect(code).toHaveBeenCalledWith(400)
      expect(request.logger.error).toHaveBeenCalled()
    })

    test('Should redirect back to the page otherwise', () => {
      const takeover = vi.fn().mockReturnValue('taken-over')
      const h = { redirect: vi.fn().mockReturnValue({ takeover }) }
      const request = buildRequest()

      expect(failAction(request, h, new Error('bad'))).toBe('taken-over')
      expect(h.redirect).toHaveBeenCalledWith('/consultations')
    })
  })
})
