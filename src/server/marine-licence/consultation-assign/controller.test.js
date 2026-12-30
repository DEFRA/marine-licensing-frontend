import { vi } from 'vitest'
import {
  consultationAssignSubmitController,
  consultationUnassignSubmitController
} from '#src/server/marine-licence/consultation-assign/controller.js'
import {
  authenticatedGetRequest,
  authenticatedPatchRequest,
  authenticatedPostRequest
} from '#src/server/common/helpers/authenticated-requests.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import {
  getCachedUsers,
  setCachedUsers
} from '#src/server/common/helpers/users-cache/users-cache.js'
import {
  mockAssignableUsers,
  mockConsultation,
  mockConsultations
} from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  createMockRequest,
  createMockH
} from '#src/server/test-helpers/mocks/helpers.js'
import { apiRoutes, routes } from '#src/server/common/constants/routes.js'
import {
  ASSIGN_ACTION,
  CONSULTATION_ASSIGN_SUCCESS_KEY,
  CONSULTATIONS_ERROR_KEY
} from '#src/server/common/constants/cache.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/plugins/auth/utils.js')
vi.mock('~/src/server/common/helpers/users-cache/users-cache.js')

describe('#consultationAssignSubmitController', () => {
  const cachedUsers = { 'owner-contact-id': 'Owner Name' }

  const mockApi = (users) => {
    vi.mocked(authenticatedGetRequest).mockResolvedValue({
      payload: { value: users }
    })
    vi.mocked(authenticatedPostRequest).mockResolvedValue({
      payload: {
        value: { consultations: [mockConsultation, ...mockConsultations] }
      }
    })
  }

  const buildRequest = (payload) => createMockRequest({ payload })

  beforeEach(() => {
    mockApi(mockAssignableUsers)
    vi.mocked(getUserSession).mockResolvedValue({ organisationId: 'org-1' })
    vi.mocked(getCachedUsers).mockResolvedValue(cachedUsers)
  })

  test('redirects to consultations when no selected id belongs to the organisation', async () => {
    const h = createMockH()

    await consultationAssignSubmitController.handler(
      buildRequest({ consultationIds: ['unknown-id'] }),
      h
    )

    expect(h.view).not.toHaveBeenCalled()
    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS)
  })

  test('replaces the users cache with the assignable users', async () => {
    const request = buildRequest({ consultationIds: [mockConsultation.id] })

    await consultationAssignSubmitController.handler(request, createMockH())

    expect(setCachedUsers).toHaveBeenCalledWith(
      request,
      'org-1',
      mockAssignableUsers
    )
  })

  test('redirects to consultations when no ids are submitted', async () => {
    const h = createMockH()

    await consultationAssignSubmitController.handler(buildRequest({}), h)

    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS)
  })

  test('does not cache when the api returns no users', async () => {
    mockApi(undefined)

    await consultationAssignSubmitController.handler(
      buildRequest({ consultationIds: [mockConsultation.id] }),
      createMockH()
    )

    expect(setCachedUsers).not.toHaveBeenCalled()
  })

  test('does not cache an empty user list', async () => {
    mockApi({})

    await consultationAssignSubmitController.handler(
      buildRequest({ consultationIds: [mockConsultation.id] }),
      createMockH()
    )

    expect(setCachedUsers).not.toHaveBeenCalled()
  })

  test('reads the error and redirects to consultations when none are selected', async () => {
    const request = buildRequest({})
    const h = createMockH()
    const { error } =
      consultationAssignSubmitController.options.validate.payload.validate(
        request.payload
      )

    await consultationAssignSubmitController.options.validate.failAction(
      request,
      h,
      error
    )

    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATIONS_ERROR_KEY,
      [
        {
          field: ['consultationIds'],
          href: '#consultationIds',
          text: 'Select the consultations you want to assign'
        }
      ],
      true
    )
    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS)
    expect(h.view).not.toHaveBeenCalled()
  })

  test('sends a single consultation id to the api as an array', async () => {
    const request = buildRequest({
      consultationIds: mockConsultation.id,
      user: '3f9c2a1e-0000-4000-8000-000000000001'
    })

    await consultationAssignSubmitController.handler(request, createMockH())

    expect(authenticatedPatchRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.ASSIGN_CONSULTATION,
      {
        ids: [mockConsultation.id],
        user: '3f9c2a1e-0000-4000-8000-000000000001'
      }
    )
  })

  test('stores the assigned ids as a success message without looking up a project name', async () => {
    const ids = [mockConsultation.id, mockConsultations[0].id]
    const request = buildRequest({ consultationIds: ids, user: 'user-1' })

    await consultationAssignSubmitController.handler(request, createMockH())

    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATION_ASSIGN_SUCCESS_KEY,
      { ids, user: 'user-1', action: ASSIGN_ACTION.ASSIGN },
      true
    )
    expect(authenticatedPostRequest).not.toHaveBeenCalled()
  })

  test('stores the project name with a single assigned id', async () => {
    const request = buildRequest({
      consultationIds: mockConsultation.id,
      user: 'user-1'
    })

    await consultationAssignSubmitController.handler(request, createMockH())

    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATION_ASSIGN_SUCCESS_KEY,
      {
        ids: [mockConsultation.id],
        user: 'user-1',
        action: ASSIGN_ACTION.ASSIGN,
        projectName: mockConsultation.projectName
      },
      true
    )
  })

  test('assigns before looking up the project name', async () => {
    const request = buildRequest({
      consultationIds: mockConsultation.id,
      user: 'user-1'
    })

    await consultationAssignSubmitController.handler(request, createMockH())

    expect(
      vi.mocked(authenticatedPatchRequest).mock.invocationCallOrder[0]
    ).toBeLessThan(
      vi.mocked(authenticatedPostRequest).mock.invocationCallOrder[0]
    )
  })

  test('still assigns and redirects when the project name lookup fails', async () => {
    const error = new Error('Consultations unavailable')
    vi.mocked(authenticatedPostRequest).mockRejectedValue(error)
    const request = buildRequest({
      consultationIds: mockConsultation.id,
      user: 'user-1'
    })
    const h = createMockH()

    await consultationAssignSubmitController.handler(request, h)

    expect(authenticatedPatchRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.ASSIGN_CONSULTATION,
      { ids: [mockConsultation.id], user: 'user-1' }
    )
    expect(request.logger.error).toHaveBeenCalledWith(
      { err: error },
      'Error fetching the assigned consultation name'
    )
    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATION_ASSIGN_SUCCESS_KEY,
      {
        ids: [mockConsultation.id],
        user: 'user-1',
        action: ASSIGN_ACTION.ASSIGN,
        projectName: undefined
      },
      true
    )
    expect(h.redirect).toHaveBeenCalled()
  })
})

describe('#consultationUnassignSubmitController', () => {
  test('unassigns the consultations with a null user and stores an unassign success', async () => {
    const ids = [mockConsultation.id]
    const request = createMockRequest({ payload: { consultationIds: ids } })
    const h = createMockH()

    await consultationUnassignSubmitController.handler(request, h)

    expect(authenticatedPatchRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.ASSIGN_CONSULTATION,
      { ids, user: null }
    )
    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATION_ASSIGN_SUCCESS_KEY,
      { ids, user: null, action: ASSIGN_ACTION.UNASSIGN },
      true
    )
    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS)
  })
})

describe('#consultationUnassignSubmitController', () => {
  test('unassigns the consultations with a null user and stores an unassign success', async () => {
    const ids = [mockConsultation.id]
    const request = createMockRequest({ payload: { consultationIds: ids } })
    const h = createMockH()

    await consultationUnassignSubmitController.handler(request, h)

    expect(authenticatedPatchRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.ASSIGN_CONSULTATION,
      { ids, user: null }
    )
    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATION_ASSIGN_SUCCESS_KEY,
      { ids, user: null, action: ASSIGN_ACTION.UNASSIGN },
      true
    )
    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS)
  })
})

describe('assigning closed consultations', () => {
  const closedIds = [mockConsultation.id, mockConsultations[0].id]

  beforeEach(() => {
    vi.mocked(authenticatedGetRequest).mockResolvedValue({
      payload: { value: mockAssignableUsers }
    })
    vi.mocked(authenticatedPostRequest).mockResolvedValue({
      payload: {
        value: { consultations: [mockConsultation, ...mockConsultations] }
      }
    })
    vi.mocked(getUserSession).mockResolvedValue({ organisationId: 'org-1' })
  })

  const closedRequest = (payload) =>
    createMockRequest({ payload: { ...payload, consultationView: 'closed' } })

  test('shows the open page with the respond note and the open view', async () => {
    const h = createMockH()

    await consultationAssignSubmitController.handler(
      createMockRequest({
        payload: { consultationIds: [mockConsultation.id] }
      }),
      h
    )

    expect(h.view.mock.calls[0][1]).toMatchObject({
      showRespondNote: true,
      consultationView: 'open',
      backLink: routes.CONSULTATIONS
    })
  })

  test.each([
    ['one consultation', [mockConsultation.id]],
    ['several consultations', closedIds]
  ])(
    'looks up %s in the closed list and leaves out the respond note',
    async (_description, consultationIds) => {
      const request = closedRequest({ consultationIds })
      const h = createMockH()

      await consultationAssignSubmitController.handler(request, h)

      expect(authenticatedPostRequest).toHaveBeenCalledWith(
        request,
        apiRoutes.GET_CONSULTATIONS,
        { view: 'closed' }
      )
      expect(h.view.mock.calls[0][1]).toMatchObject({
        showRespondNote: false,
        consultationView: 'closed',
        backLink: routes.CONSULTATIONS_CLOSED,
        consultationIds
      })
    }
  )

  test('returns to the closed dashboard after assigning', async () => {
    const h = createMockH()

    await consultationAssignSubmitController.handler(
      closedRequest({ consultationIds: closedIds, user: 'user-1' }),
      h
    )

    expect(authenticatedPatchRequest).toHaveBeenCalledWith(
      expect.anything(),
      apiRoutes.ASSIGN_CONSULTATION,
      { ids: closedIds, user: 'user-1' }
    )
    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS_CLOSED)
  })

  test('returns to the closed dashboard after unassigning', async () => {
    const h = createMockH()

    await consultationUnassignSubmitController.handler(
      closedRequest({ consultationIds: closedIds }),
      h
    )

    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS_CLOSED)
  })

  test('returns to the closed dashboard when none of the ids is closed', async () => {
    const h = createMockH()

    await consultationAssignSubmitController.handler(
      closedRequest({ consultationIds: ['unknown-id'] }),
      h
    )

    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS_CLOSED)
  })

  test('shows the error on the closed dashboard when none are selected', async () => {
    const request = closedRequest({})
    const h = createMockH()
    const { error } =
      consultationAssignSubmitController.options.validate.payload.validate(
        request.payload
      )

    await consultationAssignSubmitController.options.validate.failAction(
      request,
      h,
      error
    )

    expect(request.yar.flash).toHaveBeenCalledWith(
      CONSULTATIONS_ERROR_KEY,
      expect.any(Array),
      true
    )
    expect(h.redirect).toHaveBeenCalledWith(routes.CONSULTATIONS_CLOSED)
  })

  test('treats an unknown view as open', async () => {
    const request = createMockRequest({
      payload: { consultationIds: [mockConsultation.id], consultationView: 'x' }
    })

    await consultationAssignSubmitController.handler(request, createMockH())

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_CONSULTATIONS,
      { view: 'open' }
    )
  })
})
