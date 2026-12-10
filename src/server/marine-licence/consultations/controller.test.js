import { vi } from 'vitest'
import {
  consultationsController,
  CONSULTATIONS_VIEW_ROUTE
} from './controller.js'
import { authenticatedGetRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { apiRoutes } from '#src/server/common/constants/routes.js'
import { createMockConsultation } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import { CONSULTATIONS_ERROR_KEY } from '#src/server/common/constants/cache.js'
import { createMockRequest } from '#src/server/test-helpers/mocks/helpers.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/plugins/auth/utils.js')
vi.mock(
  '~/src/server/common/helpers/marine-licence/consultation/assignable-users.js'
)

describe('#consultationsController', () => {
  const authenticatedGetRequestMock = vi.mocked(authenticatedGetRequest)

  const render = async (consultations, flashed = []) => {
    authenticatedGetRequestMock.mockResolvedValueOnce({
      payload: { value: { consultations } }
    })
    const h = { view: vi.fn() }
    const request = createMockRequest()
    request.yar.flash.mockReturnValue(flashed)

    await consultationsController.handler(request, h)

    const [route, context] = h.view.mock.calls[0]
    return { request, route, context }
  }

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
    const { request, route, context } = await render([
      createMockConsultation('10001')
    ])

    expect(authenticatedGetRequestMock).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS
    )
    expect(route).toBe(CONSULTATIONS_VIEW_ROUTE)
    expect(context).toEqual({
      pageTitle: 'Consultations',
      heading: 'Consultations',
      openConsultationsPath: '/consultations',
      assignPath: '/marine-licence/assign-consultation',
      headings: expect.any(Array),
      consultations: [expect.any(Array)],
      assignSuccess: null
    })
  })

  test('Should show assignee names for the listed consultations', async () => {
    vi.mocked(getUserSession).mockResolvedValue({ organisationId: 'org-1' })
    vi.mocked(getConsultationUsers).mockResolvedValue({
      'user-1': 'Casey Consultee'
    })

    const { request, context } = await render([
      createMockConsultation('10001', { assignedTo: 'user-1' })
    ])

    expect(getConsultationUsers).toHaveBeenCalledWith(request, 'org-1', [
      'user-1'
    ])
    expect(context.consultations[0].at(-1)).toEqual({
      text: 'Casey Consultee'
    })
  })

  test('Should name another assignee in the success banner', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      organisationId: 'org-1',
      contactId: 'me'
    })

    vi.mocked(getConsultationUsers).mockResolvedValue({
      'user-1': 'Casey Consultee'
    })

    const { context } = await render([createMockConsultation('10001')], {
      ids: ['id-10001'],
      user: 'user-1'
    })

    expect(context.assignSuccess).toEqual({
      count: 1,
      projectName: 'Project 10001',
      assignee: 'Casey Consultee'
    })
  })

  test('Should log the error and render an empty table when the fetch fails', async () => {
    authenticatedGetRequestMock.mockRejectedValueOnce(new Error('API Error'))
    const h = { view: vi.fn() }
    const request = createMockRequest()
    request.yar.flash.mockReturnValue([])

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

  test('Should log the error and show no assignees when the users fetch fails', async () => {
    vi.mocked(getConsultationUsers).mockRejectedValueOnce(
      new Error('API Error')
    )

    const { request, context } = await render([
      createMockConsultation('10001', { assignedTo: 'user-1' })
    ])

    expect(request.logger.error).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      'Error fetching consultation users'
    )
    expect(context.consultations[0].at(-1)).toEqual({ text: '-' })
  })

  test('Should show the yar flash error from the assign page', async () => {
    const error = {
      field: ['consultationIds'],
      href: '#consultationIds',
      text: 'Select the consultations you want to assign'
    }

    const { request, context } = await render(
      [createMockConsultation('10001')],
      [error]
    )

    expect(request.yar.flash).toHaveBeenCalledWith(CONSULTATIONS_ERROR_KEY)
    expect(context).toEqual(
      expect.objectContaining({
        errorSummary: [error],
        errors: { consultationIds: error }
      })
    )
  })
})
