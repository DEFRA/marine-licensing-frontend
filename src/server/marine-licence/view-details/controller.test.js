import { vi } from 'vitest'
import Boom from '@hapi/boom'
import { setupTestServer } from '#tests/integration/shared/test-setup-helpers.js'
import { getMarineLicenceService } from '#src/services/marine-licence-service/index.js'
import {
  getCommentPanel,
  viewDetailsController,
  VIEW_DETAILS_VIEW_ROUTE
} from './controller.js'
import { makeGetRequest } from '#src/server/test-helpers/server-requests.js'
import { errorMessages } from '#src/server/common/constants/error-messages.js'
import {
  routes,
  marineLicenceRoutes
} from '#src/server/common/constants/routes.js'
import {
  mockMarineLicenceApplication,
  mockSubmittedMarineLicenceApplication
} from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import { buildSiteData } from '#src/server/common/helpers/marine-licence/site-data.js'
import { buildMarinePlanPoliciesData } from '#src/server/common/helpers/marine-licence/marine-plan-policies-data.js'
import { USER_ROLE_TYPES } from '#src/server/common/constants/user-types.js'

vi.mock('#src/server/common/helpers/marine-licence/site-data.js', () => ({
  buildSiteData: vi
    .fn()
    .mockReturnValue({ coordinatesType: null, summaryData: [] })
}))

vi.mock('#src/services/marine-licence-service/index.js')
vi.mock(
  '#src/server/common/helpers/marine-licence/marine-plan-policies-data.js'
)

const createSubmittedMarineLicence = (overrides = {}) => ({
  ...mockSubmittedMarineLicenceApplication,
  ...overrides
})

const urlReference = 'MLA-2026-10001'

describe('marine-licence view details controller', () => {
  const getServer = setupTestServer()
  let mockMarineLicenceService

  beforeEach(() => {
    mockMarineLicenceService = {
      getMarineLicenceById: vi
        .fn()
        .mockResolvedValue(mockSubmittedMarineLicenceApplication),
      getPublicMarineLicenceByReference: vi
        .fn()
        .mockResolvedValue(mockSubmittedMarineLicenceApplication)
    }

    vi.mocked(getMarineLicenceService).mockReturnValue(mockMarineLicenceService)
  })

  describe('#getCommentPanel', () => {
    test('returns the formatted closing date and comment link', () => {
      expect(
        getCommentPanel(
          { closingDate: '2099-01-31T00:00:00.000Z' },
          urlReference
        )
      ).toEqual({
        closingDate: '31 January 2099',
        commentLink: `/marine-licence/comment/${urlReference}`
      })
    })

    test.each([
      ['the consultation has closed', '2020-01-01T00:00:00.000Z'],
      ['there is no closing date', null]
    ])('returns null when %s', (_, closingDate) => {
      expect(getCommentPanel({ closingDate }, urlReference)).toBeNull()
    })
  })

  describe(`GET /marine-licence/view-details/{marineLicenceId}`, () => {
    describe('successful scenarios', () => {
      test('should return 200 for a valid submitted marine licence', async () => {
        const { statusCode } = await makeGetRequest({
          url: `/marine-licence/view-details/${mockMarineLicenceApplication.id}`,
          server: getServer()
        })

        expect(statusCode).toBe(200)
      })

      test('should call the service with the correct ID', async () => {
        await makeGetRequest({
          url: `/marine-licence/view-details/${mockMarineLicenceApplication.id}`,
          server: getServer()
        })

        expect(getMarineLicenceService).toHaveBeenCalledWith(expect.any(Object))
        expect(
          mockMarineLicenceService.getMarineLicenceById
        ).toHaveBeenCalledWith(mockMarineLicenceApplication.id)
      })
    })

    describe('error scenarios', () => {
      test('should return 404 when ID is missing from URL', async () => {
        const { statusCode } = await makeGetRequest({
          url: '/marine-licence/view-details/',
          server: getServer()
        })

        expect(statusCode).toBe(404)
      })

      test('should propagate Boom errors from the service', async () => {
        mockMarineLicenceService.getMarineLicenceById.mockRejectedValue(
          Boom.forbidden('Forbidden')
        )

        const { statusCode } = await makeGetRequest({
          url: `/marine-licence/view-details/${mockMarineLicenceApplication.id}`,
          server: getServer()
        })

        expect(statusCode).toBe(403)
      })

      test('should propagate Boom notFound errors from the service', async () => {
        mockMarineLicenceService.getMarineLicenceById.mockRejectedValue(
          Boom.notFound('Not found')
        )

        const { statusCode } = await makeGetRequest({
          url: `/marine-licence/view-details/${mockMarineLicenceApplication.id}`,
          server: getServer()
        })

        expect(statusCode).toBe(404)
      })
    })

    describe('controller unit tests', () => {
      test('should call view with correct data structure', async () => {
        const marineLicence = createSubmittedMarineLicence()
        const mockServiceInstance = {
          getMarineLicenceById: vi.fn().mockResolvedValue(marineLicence)
        }
        vi.mocked(getMarineLicenceService).mockReturnValue(mockServiceInstance)
        vi.mocked(buildSiteData).mockReturnValue({
          coordinatesType: 'coordinates',
          summaryData: [{ siteNumber: 1, siteName: 'Test Site' }]
        })

        const mockRequest = {
          path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockMarineLicenceApplication.id}`,
          params: { marineLicenceId: mockMarineLicenceApplication.id },
          logger: { error: vi.fn() }
        }
        const mockH = { view: vi.fn() }

        await viewDetailsController.handler(mockRequest, mockH)

        expect(buildSiteData).toHaveBeenCalledWith(marineLicence)
        expect(mockH.view).toHaveBeenCalledWith(
          VIEW_DETAILS_VIEW_ROUTE,
          expect.objectContaining({
            pageTitle: marineLicence.projectName,
            pageCaption: marineLicence.applicationReference,
            backLink: routes.DASHBOARD,
            commentPanel: null,
            coordinatesType: 'coordinates',
            summaryData: [{ siteNumber: 1, siteName: 'Test Site' }],
            harbourAuthority: marineLicence.harbourAuthority
          })
        )
      })

      test('passes marine plan policies data to the view', async () => {
        const mockPolicies = [
          {
            policyCode: 'S-CC-1',
            wording: 'Wording',
            response: 'Consideration',
            changeHref: '/marine-licence/marine-plan-policy/S-CC-1'
          }
        ]
        vi.mocked(buildMarinePlanPoliciesData).mockReturnValue(mockPolicies)

        const marineLicence = createSubmittedMarineLicence()
        const mockServiceInstance = {
          getMarineLicenceById: vi.fn().mockResolvedValue(marineLicence)
        }
        vi.mocked(getMarineLicenceService).mockReturnValue(mockServiceInstance)

        const mockRequest = {
          path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockMarineLicenceApplication.id}`,
          params: { marineLicenceId: mockMarineLicenceApplication.id },
          logger: { error: vi.fn() }
        }
        const mockH = { view: vi.fn() }

        await viewDetailsController.handler(mockRequest, mockH)

        expect(buildMarinePlanPoliciesData).toHaveBeenCalledWith(
          marineLicence,
          true
        )
        expect(mockH.view).toHaveBeenCalledWith(
          VIEW_DETAILS_VIEW_ROUTE,
          expect.objectContaining({ marinePlanPolicySections: mockPolicies })
        )
      })

      test('should log and throw 403 when marine licence is in Draft status', async () => {
        const draftMarineLicence = createSubmittedMarineLicence({
          status: 'Draft'
        })
        const mockServiceInstance = {
          getMarineLicenceById: vi.fn().mockResolvedValue(draftMarineLicence)
        }

        vi.mocked(getMarineLicenceService).mockReturnValue(mockServiceInstance)

        const mockRequest = {
          path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockMarineLicenceApplication.id}`,
          params: { marineLicenceId: mockMarineLicenceApplication.id },
          logger: { error: vi.fn() }
        }
        const mockH = { view: vi.fn() }

        await expect(
          viewDetailsController.handler(mockRequest, mockH)
        ).rejects.toMatchObject({ isBoom: true, output: { statusCode: 403 } })

        expect(mockRequest.logger.error).toHaveBeenCalledWith(
          {
            tenant: {
              message: `id: ${mockMarineLicenceApplication.id}, status: Draft, hasApplicationReference: true`
            }
          },
          errorMessages.MARINE_LICENCE_NOT_SUBMITTED
        )
      })

      test('should log and throw 500 for unexpected errors', async () => {
        const mockServiceInstance = {
          getMarineLicenceById: vi
            .fn()
            .mockRejectedValue(new Error('Unexpected'))
        }

        vi.mocked(getMarineLicenceService).mockReturnValue(mockServiceInstance)

        const mockRequest = {
          path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockMarineLicenceApplication.id}`,
          params: { marineLicenceId: mockMarineLicenceApplication.id },
          logger: { error: vi.fn() }
        }
        const mockH = { view: vi.fn() }

        await expect(
          viewDetailsController.handler(mockRequest, mockH)
        ).rejects.toMatchObject({ isBoom: true, output: { statusCode: 500 } })

        expect(mockRequest.logger.error).toHaveBeenCalledWith(
          expect.any(Error),
          'Error displaying marine licence details'
        )
      })
    })
  })

  describe(`GET /marine-licence/view-public-details/{applicationReference}`, () => {
    describe('successful scenarios', () => {
      test('should return 200 for a valid submitted marine licence', async () => {
        const { statusCode } = await makeGetRequest({
          url: `/marine-licence/view-public-details/${urlReference}`,
          server: getServer()
        })

        expect(statusCode).toBe(200)
      })

      test('should call getPublicMarineLicenceByReference not getMarineLicenceById', async () => {
        await makeGetRequest({
          url: `/marine-licence/view-public-details/${urlReference}`,
          server: getServer()
        })

        expect(
          mockMarineLicenceService.getPublicMarineLicenceByReference
        ).toHaveBeenCalledWith(urlReference)
        expect(
          mockMarineLicenceService.getMarineLicenceById
        ).not.toHaveBeenCalled()
      })
    })

    describe('controller unit tests', () => {
      test('should call view with backLink null and the application reference caption for public view', async () => {
        const marineLicence = createSubmittedMarineLicence({
          closingDate: '2099-01-31T00:00:00.000Z'
        })
        const mockServiceInstance = {
          getPublicMarineLicenceByReference: vi
            .fn()
            .mockResolvedValue(marineLicence)
        }

        vi.mocked(getMarineLicenceService).mockReturnValue(mockServiceInstance)

        const mockRequest = {
          path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${urlReference}`,
          params: { applicationReference: urlReference },
          logger: { error: vi.fn() }
        }
        const mockH = { view: vi.fn() }

        await viewDetailsController.handler(mockRequest, mockH)

        expect(
          mockServiceInstance.getPublicMarineLicenceByReference
        ).toHaveBeenCalledWith(urlReference)
        expect(mockH.view).toHaveBeenCalledWith(
          VIEW_DETAILS_VIEW_ROUTE,
          expect.objectContaining({
            pageTitle: marineLicence.projectName,
            pageCaption: marineLicence.applicationReference,
            backLink: null,
            commentPanel: {
              closingDate: '31 January 2099',
              commentLink: `/marine-licence/comment/${urlReference}`
            }
          })
        )
      })

      test('passes marine plan policies data to the view for the public route', async () => {
        const mockPolicies = [
          {
            policyCode: 'S-CC-1',
            wording: 'Wording',
            response: 'Consideration',
            changeHref: '/marine-licence/marine-plan-policy/S-CC-1'
          }
        ]
        vi.mocked(buildMarinePlanPoliciesData).mockReturnValue(mockPolicies)

        const marineLicence = createSubmittedMarineLicence()
        const mockServiceInstance = {
          getPublicMarineLicenceByReference: vi
            .fn()
            .mockResolvedValue(marineLicence)
        }

        vi.mocked(getMarineLicenceService).mockReturnValue(mockServiceInstance)

        const mockRequest = {
          path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${urlReference}`,
          params: { applicationReference: urlReference },
          logger: { error: vi.fn() }
        }
        const mockH = { view: vi.fn() }

        await viewDetailsController.handler(mockRequest, mockH)

        expect(buildMarinePlanPoliciesData).toHaveBeenCalledWith(
          marineLicence,
          false
        )
        expect(mockH.view).toHaveBeenCalledWith(
          VIEW_DETAILS_VIEW_ROUTE,
          expect.objectContaining({ marinePlanPolicySections: mockPolicies })
        )
      })
    })

    describe('consultee view', () => {
      test('should call getConsultationMarineLicenceById and render the non-applicant view', async () => {
        const marineLicence = createSubmittedMarineLicence()
        const mockServiceInstance = {
          getConsultationMarineLicenceById: vi
            .fn()
            .mockResolvedValue(marineLicence)
        }

        vi.mocked(getMarineLicenceService).mockReturnValue(mockServiceInstance)

        const mockRequest = {
          path: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockMarineLicenceApplication.id}`,
          params: { marineLicenceId: mockMarineLicenceApplication.id },
          auth: {
            credentials: { userRoleType: USER_ROLE_TYPES.CONSULTEE }
          },
          logger: { error: vi.fn() }
        }
        const mockH = { view: vi.fn() }

        await viewDetailsController.handler(mockRequest, mockH)

        expect(
          mockServiceInstance.getConsultationMarineLicenceById
        ).toHaveBeenCalledWith(mockMarineLicenceApplication.id)
        expect(mockH.view).toHaveBeenCalledWith(
          VIEW_DETAILS_VIEW_ROUTE,
          expect.objectContaining({
            pageCaption: marineLicence.applicationReference,
            backLink: null,
            isApplicantView: false
          })
        )
      })
    })

    describe('error scenarios', () => {
      test('should propagate 403 when public endpoint returns forbidden', async () => {
        mockMarineLicenceService.getPublicMarineLicenceByReference.mockRejectedValue(
          Boom.forbidden('Forbidden')
        )

        const { statusCode } = await makeGetRequest({
          url: `/marine-licence/view-public-details/${urlReference}`,
          server: getServer()
        })

        expect(statusCode).toBe(403)
      })

      test('should return 403 without calling the service for a malformed reference', async () => {
        const { statusCode } = await makeGetRequest({
          url: '/marine-licence/view-public-details/not-a-reference',
          server: getServer()
        })

        expect(statusCode).toBe(403)
        expect(
          mockMarineLicenceService.getPublicMarineLicenceByReference
        ).not.toHaveBeenCalled()
      })
    })
  })
})
