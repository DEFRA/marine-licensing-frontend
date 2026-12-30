import { vi } from 'vitest'
import {
  CLOSED_CONSULTATIONS_VIEW_ROUTE,
  closedConsultationsController
} from './controller.js'
import { authenticatedPostRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'
import { apiRoutes } from '#src/server/common/constants/routes.js'
import { createMockConsultation } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  CONSULTATION_ASSIGN_SUCCESS_KEY,
  CONSULTATIONS_ERROR_KEY
} from '#src/server/common/constants/cache.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/plugins/auth/utils.js')
vi.mock(
  '~/src/server/common/helpers/marine-licence/consultation/assignable-users.js'
)

const ALEX_ID = 'alex-id'
const USERS = { [ALEX_ID]: 'Alex Williams' }

const responded = createMockConsultation('10002', {
  projectName: 'Sidmouth beach recharge',
  consultationStatus: 'RESPONDED',
  closingDate: '2026-11-21T00:00:00.000Z',
  assignedTo: ALEX_ID
})

const forInformation = createMockConsultation('10001', {
  projectName: 'Salcombe visitor pontoon replacement',
  consultationType: 'APPLICATION_NOTIFICATION',
  consultationStatus: 'NO_RESPONSE_NEEDED',
  closingDate: '2026-11-17T00:00:00.000Z'
})

const buildRequest = ({ query = {}, flashes = {} } = {}) => ({
  query,
  state: {},
  logger: { error: vi.fn() },
  yar: {
    flash: vi.fn((key) => flashes[key] ?? [])
  }
})

const buildH = () => ({ view: vi.fn() })

const render = async (requestOptions, value) => {
  vi.mocked(authenticatedPostRequest).mockResolvedValueOnce({
    payload: { value }
  })
  const request = buildRequest(requestOptions)
  const h = buildH()

  await closedConsultationsController.handler(request, h)

  const [route, context] = h.view.mock.calls[0]
  return { request, route, context }
}

const closedValue = {
  consultations: [responded, forInformation],
  openCount: 8,
  closedCount: 2,
  assignees: [],
  appliedFilters: {}
}

describe('#closedConsultationsController', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-11-20T10:00:00.000Z')
    })
    vi.mocked(getUserSession).mockResolvedValue({
      organisationId: 'org-1',
      organisationName: 'Natural England',
      contactId: 'me'
    })
    vi.mocked(getConsultationUsers).mockResolvedValue(USERS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('Should fetch the closed consultations without filters and render the page', async () => {
    const { request, route, context } = await render({}, closedValue)

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      { view: 'closed' }
    )
    expect(route).toBe(CLOSED_CONSULTATIONS_VIEW_ROUTE)
    expect(context).toMatchObject({
      pageTitle: 'Closed consultations',
      heading: 'Consultations',
      statusNavigation: [
        { text: 'Open (8)', href: '/consultations', active: false },
        { text: 'Closed (2)', href: '/consultations/closed', active: true }
      ],
      consultationView: 'closed',
      tableCaption: 'Closed consultations',
      assignPath: '/marine-licence/assign-consultation',
      resultsCaption: "2 results found in 'All Natural England consultations'",
      assignSuccess: null
    })
  })

  test('Should show the same columns, with a checkbox and select all, and no countdown', async () => {
    const { context } = await render({}, closedValue)

    expect(context.headings[0]).toEqual({
      html: '<span class="govuk-visually-hidden">Select</span>',
      attributes: { id: 'select-all' }
    })
    expect(context.headings).toHaveLength(9)

    const [firstRow, secondRow] = context.consultations
    expect(firstRow[0].html).toContain('name="consultationIds"')
    expect(firstRow[1].html).toContain('Salcombe visitor pontoon replacement')
    expect(firstRow[5].html).toContain('For information')
    expect(firstRow[6]).toEqual({ text: '17 Nov 2026' })
    expect(firstRow[8]).toEqual({ text: '-' })
    expect(secondRow[5].html).toContain('Responded')
    expect(secondRow[6]).toEqual({ text: '21 Nov 2026' })
    expect(secondRow[8]).toEqual({ text: 'Alex Williams' })
  })

  test('Should sort by closing date ascending by default, as on the open dashboard', async () => {
    const { context } = await render({}, closedValue)

    expect(context.sortState).toEqual({ sort: 'closingDate', order: 'asc' })
    expect(context.consultations.map((row) => row[2].text)).toEqual([
      forInformation.applicationReference,
      responded.applicationReference
    ])
  })

  test('Should sort by the query and link headings to the closed dashboard', async () => {
    const { context } = await render(
      { query: { sort: 'closingDate', order: 'desc' } },
      closedValue
    )

    expect(context.consultations.map((row) => row[2].text)).toEqual([
      responded.applicationReference,
      forInformation.applicationReference
    ])
    expect(context.headings[1].html).toContain(
      'href="/consultations/closed?sort=applicationName&amp;order=asc"'
    )
  })

  test('Should show the assign success banner', async () => {
    const { context } = await render(
      {
        flashes: {
          [CONSULTATION_ASSIGN_SUCCESS_KEY]: {
            ids: ['id-10001', 'id-10002'],
            user: 'me'
          }
        }
      },
      closedValue
    )

    expect(context.assignSuccess).toEqual({
      count: 2,
      projectName: undefined,
      assignee: 'you'
    })
  })

  test('Should show an assign error flashed by the assign page', async () => {
    const error = {
      field: 'consultationIds',
      href: '#consultationIds',
      text: 'Select the consultations you want to assign'
    }
    const { context } = await render(
      { flashes: { [CONSULTATIONS_ERROR_KEY]: [error] } },
      closedValue
    )

    expect(context.errorSummary).toEqual([error])
    expect(context.errors).toEqual({ consultationIds: error })
  })

  test('Should log the error and render an empty table when the fetch fails', async () => {
    vi.mocked(authenticatedPostRequest).mockRejectedValueOnce(
      new Error('API Error')
    )
    const request = buildRequest()
    const h = buildH()

    await closedConsultationsController.handler(request, h)

    expect(request.logger.error).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Error fetching consultations'
    )
    const [, context] = h.view.mock.calls[0]
    expect(context.consultations).toEqual([])
    expect(context.statusNavigation.map(({ text }) => text)).toEqual([
      'Open (0)',
      'Closed (0)'
    ])
  })
})
