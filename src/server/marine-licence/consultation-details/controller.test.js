import { vi } from 'vitest'
import {
  consultationDetailsController,
  notificationOfApplicationController,
  requestForAdviceController,
  notificationOfApplicationViewRoute,
  requestForAdviceViewRoute
} from './controller.js'
import { authenticatedGetRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { apiRoutes, routes } from '#src/server/common/constants/routes.js'
import { statusCodes } from '#src/server/common/constants/status-codes.js'
import { mockMarineLicenceWithConsultationApplication } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { createMockRequest } from '#src/server/test-helpers/mocks/helpers.js'
import { CONSULTATION_ASSIGN_SUCCESS_KEY } from '#src/server/common/constants/cache.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'
import { buildConsultationDetailsViewModel } from './utils.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/plugins/auth/utils.js')
vi.mock(
  '~/src/server/common/helpers/marine-licence/consultation/assignable-users.js'
)
vi.mock('./utils.js')

describe('#consultation-details', () => {
  const authenticatedGetRequestMock = vi.mocked(authenticatedGetRequest)
  const { consultation } = mockMarineLicenceWithConsultationApplication
  const marineLicenceId = consultation.id
  const request = createMockRequest({ params: { marineLicenceId } })

  const mockGetConsultation = (consultationType, overrides = {}) =>
    authenticatedGetRequestMock.mockResolvedValueOnce({
      payload: {
        value: {
          consultation: { ...consultation, consultationType, ...overrides }
        }
      }
    })

  const viewModel = { heading: 'Page heading', pageCaption: 'Page caption' }

  beforeEach(() => {
    vi.mocked(getUserSession).mockResolvedValue({
      contactId: consultation.assignedTo
    })
    vi.mocked(buildConsultationDetailsViewModel).mockReturnValue(viewModel)
  })

  describe('#consultationDetailsController', () => {
    test.each([
      [
        'APPLICATION_NOTIFICATION',
        `/marine-licence/notification-of-application/${marineLicenceId}`
      ],
      [
        'REQUEST_FOR_ADVICE',
        `/marine-licence/request-for-advice/${marineLicenceId}`
      ]
    ])(
      'Should fetch the consultation and redirect %s to %s',
      async (consultationType, expected) => {
        mockGetConsultation(consultationType)
        const h = { redirect: vi.fn() }

        await consultationDetailsController.handler(request, h)

        expect(authenticatedGetRequestMock).toHaveBeenCalledWith(
          request,
          apiRoutes.GET_CONSULTATION.replace(
            '{marineLicenceId}',
            marineLicenceId
          )
        )
        expect(h.redirect).toHaveBeenCalledWith(expected)
      }
    )
  })

  test.each([
    [
      'APPLICATION_NOTIFICATION',
      notificationOfApplicationController,
      notificationOfApplicationViewRoute
    ],
    [
      'REQUEST_FOR_ADVICE',
      requestForAdviceController,
      requestForAdviceViewRoute
    ]
  ])(
    'Should fetch the consultation and render the %s template',
    async (consultationType, controller, viewRoute) => {
      mockGetConsultation(consultationType)
      const h = { view: vi.fn() }

      await controller.handler(request, h)

      expect(authenticatedGetRequestMock).toHaveBeenCalledWith(
        request,
        apiRoutes.GET_CONSULTATION.replace('{marineLicenceId}', marineLicenceId)
      )
      expect(h.view).toHaveBeenCalledWith(viewRoute, {
        ...viewModel,
        pageTitle: 'Page heading',
        consultationId: marineLicenceId,
        canRespond: true,
        consultationView: 'open',
        viewApplicationLink: `/marine-licence/view-details/${marineLicenceId}`,
        responseLink: `/marine-licence/consultation-response/${marineLicenceId}`,
        assignPath: '/marine-licence/assign-consultation',
        backLink: routes.CONSULTATIONS,
        assignSuccess: null
      })
    }
  )

  test('Should return not found for an unknown consultation type', async () => {
    mockGetConsultation('UNKNOWN_TYPE')

    await expect(
      consultationDetailsController.handler(request, {})
    ).rejects.toMatchObject({ output: { statusCode: statusCodes.notFound } })
  })

  test.each([
    ['notification', 'REQUEST_FOR_ADVICE', notificationOfApplicationController],
    ['notification', undefined, notificationOfApplicationController],
    ['advice', 'APPLICATION_NOTIFICATION', requestForAdviceController],
    ['advice', undefined, requestForAdviceController]
  ])(
    'Should return not found on the %s page when the type is %s',
    async (_page, consultationType, controller) => {
      mockGetConsultation(consultationType)

      await expect(controller.handler(request, {})).rejects.toMatchObject({
        output: { statusCode: statusCodes.notFound }
      })
    }
  )

  test.each([
    ['assigned to someone else', { contactId: 'another-contact-id' }],
    ['the user has no contact id', {}]
  ])(
    'Should not let the user respond when %s',
    async (_description, userSession) => {
      vi.mocked(getUserSession).mockResolvedValue(userSession)
      mockGetConsultation('REQUEST_FOR_ADVICE')
      const h = { view: vi.fn() }

      await requestForAdviceController.handler(request, h)

      expect(h.view).toHaveBeenCalledWith(
        requestForAdviceViewRoute,
        expect.objectContaining({ canRespond: false })
      )
    }
  )

  test.each([
    ['REQUEST_FOR_ADVICE', requestForAdviceController],
    ['APPLICATION_NOTIFICATION', notificationOfApplicationController]
  ])(
    'Should render a closed %s read-only, going back to the closed dashboard',
    async (consultationType, controller) => {
      vi.mocked(buildConsultationDetailsViewModel).mockReturnValue({
        ...viewModel,
        isClosed: true
      })
      mockGetConsultation(consultationType, { isClosed: true })
      const h = { view: vi.fn() }

      await controller.handler(request, h)

      expect(h.view.mock.calls[0][1]).toMatchObject({
        canRespond: false,
        consultationView: 'closed',
        backLink: '/consultations/closed'
      })
    }
  )

  test('Should show the assign success banner from the cache', async () => {
    request.yar.flash.mockReturnValue({
      ids: [consultation.id],
      user: consultation.assignedTo
    })
    mockGetConsultation('REQUEST_FOR_ADVICE')
    const h = { view: vi.fn() }

    await requestForAdviceController.handler(request, h)

    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATION_ASSIGN_SUCCESS_KEY
    )
    expect(h.view).toHaveBeenCalledWith(
      requestForAdviceViewRoute,
      expect.objectContaining({
        assignSuccess: {
          count: 1,
          projectName: consultation.projectName,
          assignee: 'you'
        }
      })
    )
  })

  test('Should name another assignee in the success banner', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      contactId: 'me',
      organisationId: 'org-1'
    })

    const users = {
      'user-1': 'Casey Consultee',
      [consultation.assignedTo]: 'Jordan Lee'
    }
    vi.mocked(getConsultationUsers).mockResolvedValue(users)

    request.yar.flash.mockReturnValue({
      ids: [consultation.id],
      user: 'user-1'
    })

    mockGetConsultation('REQUEST_FOR_ADVICE')

    const h = { view: vi.fn() }

    await requestForAdviceController.handler(request, h)

    expect(getConsultationUsers).toHaveBeenCalledWith(request, 'org-1', [
      consultation.assignedTo
    ])

    expect(h.view).toHaveBeenCalledWith(
      requestForAdviceViewRoute,
      expect.objectContaining({
        assignSuccess: {
          count: 1,
          projectName: consultation.projectName,
          assignee: 'Casey Consultee'
        }
      })
    )
    expect(buildConsultationDetailsViewModel).toHaveBeenCalledWith(
      { ...consultation, consultationType: 'REQUEST_FOR_ADVICE' },
      users
    )
  })
})
