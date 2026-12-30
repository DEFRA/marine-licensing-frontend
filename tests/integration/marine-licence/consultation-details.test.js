import {
  getByRole,
  getByTestId,
  getByText,
  queryByRole,
  queryByText
} from '@testing-library/dom'
import {
  marineLicenceConsultationDetailsRoutes,
  marineLicenceRoutes,
  routes
} from '~/src/server/common/constants/routes.js'
import {
  mockMarineLicence,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import { consulteeSession } from '~/tests/integration/shared/session-fixtures.js'
import {
  makeGetRequest,
  makePostRequest
} from '~/src/server/test-helpers/server-requests.js'
import { JSDOM } from 'jsdom'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { vi } from 'vitest'
import { mockMarineLicenceWithConsultationApplication } from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'
import { CONSULTATION_STATUS_CODE } from '#src/server/common/constants/marine-licence.js'

vi.mock('~/src/server/common/plugins/auth/utils.js')

describe('Consultation details', () => {
  const getServer = setupTestServer()
  const marineLicenceId = 'test-consultation-id'
  const withId = (route) => route.replace('{marineLicenceId}', marineLicenceId)

  const notificationOfApplicationUrl = withId(
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_NOTIFICATION_OF_APPLICATION
  )
  const requestForAdviceUrl = withId(
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_REQUEST_FOR_ADVICE
  )
  const consultationResponseUrl = withId(
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_RESPONSE
  )

  const mockConsultation = ({
    consultationType,
    consultationStatus,
    response,
    notes,
    ...overrides
  }) =>
    mockMarineLicence({
      ...mockMarineLicenceWithConsultationApplication,
      consultation: {
        ...mockMarineLicenceWithConsultationApplication.consultation,
        consultationType,
        consultationStatus,
        response,
        notes,
        whoMarineLicenceIsFor: 'Dart Estuary Moorings Ltd',
        projectBackground: 'Works at ***REDACTED***',
        ...overrides
      }
    })

  const responded = {
    consultationStatus: CONSULTATION_STATUS_CODE.RESPONDED,
    response: 'Test response',
    respondedBy: { contactId: 'contact-1', name: 'Jordan Lee' },
    respondedAt: '2026-11-04T12:00:00.000Z',
    isClosed: true
  }

  const expectReadOnly = (document, respondLabel) => {
    expect(queryByRole(document, 'button', { name: respondLabel })).toBeNull()
    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      routes.CONSULTATIONS_CLOSED
    )
    expect(
      document.querySelector('input[name="consultationView"]')
    ).toHaveAttribute('value', 'closed')
  }

  const expectResponseSent = (document) => {
    expect(
      getByRole(document, 'heading', { name: 'Response sent' })
    ).toBeInTheDocument()
    expect(getByTestId(document, 'response-sent-by')).toHaveTextContent(
      'Sent by Jordan Lee on 4 November 2026'
    )
    expect(getByTestId(document, 'response-sent-text')).toHaveTextContent(
      'Test response'
    )
  }

  const INFORMATION_ONLY = /This is for your information only/

  const assignedContactId =
    mockMarineLicenceWithConsultationApplication.consultation.assignedTo

  beforeEach(() => {
    vi.mocked(getUserSession).mockResolvedValue({
      ...consulteeSession,
      contactId: assignedContactId
    })
  })

  describe('Parent page redirects', () => {
    test.each([
      ['APPLICATION_NOTIFICATION', notificationOfApplicationUrl],
      ['REQUEST_FOR_ADVICE', requestForAdviceUrl]
    ])('redirects %s to its page', async (consultationType, expectedUrl) => {
      mockConsultation({ consultationType })

      const response = await makeGetRequest({
        url: withId(
          marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS
        ),
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(expectedUrl)
    })

    test('returns not found for an unknown consultation type', async () => {
      mockConsultation({ consultationType: 'UNKNOWN_TYPE' })

      const response = await makeGetRequest({
        url: withId(
          marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS
        ),
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.notFound)
    })
  })

  describe('Notification of application page', () => {
    test('page elements', async () => {
      mockConsultation({ consultationType: 'APPLICATION_NOTIFICATION' })

      const document = await loadPage({
        requestUrl: notificationOfApplicationUrl,
        server: getServer()
      })

      expect(
        getByText(document, 'MLA/2026/10003 – Test Marine Project')
      ).toBeInTheDocument()
      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'Application notification'
      )
      expect(
        getByText(document, /This is for your information only/)
      ).toBeInTheDocument()
      expect(
        getByRole(document, 'heading', {
          level: 2,
          name: 'About this notification'
        })
      ).toBeInTheDocument()
      expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
        'href',
        routes.CONSULTATIONS
      )

      const viewLink = getByRole(document, 'link', {
        name: 'View the application (opens in new tab)'
      })
      expect(viewLink).toHaveAttribute(
        'href',
        `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${marineLicenceId}`
      )
      expect(viewLink).toHaveAttribute('target', '_blank')
      expect(viewLink).toHaveAttribute('rel', 'noopener noreferrer')

      expect(
        getByRole(document, 'heading', {
          level: 2,
          name: 'If you need to respond'
        })
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          /The closing date for responses is 16 November 2026\./
        )
      ).toBeInTheDocument()
      expect(
        getByRole(document, 'button', { name: 'Respond to this application' })
      ).toHaveAttribute('href', consultationResponseUrl)
      expect(
        queryByRole(document, 'heading', { name: 'Advice requested' })
      ).toBeNull()
    })

    test('shows a redaction label in a redacted application name', async () => {
      mockConsultation({
        consultationType: 'APPLICATION_NOTIFICATION',
        projectName: 'Works at ***REDACTED***',
        projectBackground: 'Replace buoys'
      })

      const document = await loadPage({
        requestUrl: notificationOfApplicationUrl,
        server: getServer()
      })

      expect(
        document.querySelector('#about-application .app-redaction-label')
      ).toHaveTextContent('***REDACTED***')
    })

    test('leaves out the closing date sentence when there is no closing date', async () => {
      mockConsultation({
        consultationType: 'APPLICATION_NOTIFICATION',
        closingDate: null
      })

      const document = await loadPage({
        requestUrl: notificationOfApplicationUrl,
        server: getServer()
      })

      expect(
        getByRole(document, 'heading', { name: 'If you need to respond' })
      ).toBeInTheDocument()
      expect(
        queryByText(document, /The closing date for responses is/)
      ).toBeNull()
      expect(
        getByText(
          document,
          'We will consider any responses we receive when we make our decision.'
        )
      ).toBeInTheDocument()
    })

    test('shows a responded notification read-only, with the response sent', async () => {
      mockConsultation({
        consultationType: 'APPLICATION_NOTIFICATION',
        ...responded
      })

      const document = await loadPage({
        requestUrl: notificationOfApplicationUrl,
        server: getServer()
      })

      expectReadOnly(document, 'Respond to this application')
      expectResponseSent(document)
      expect(getByText(document, 'Responded')).toBeInTheDocument()
      expect(queryByText(document, INFORMATION_ONLY)).toBeNull()
      expect(
        queryByRole(document, 'heading', { name: 'If you need to respond' })
      ).toBeNull()
    })

    test('shows a closed notification that was not responded to read-only', async () => {
      mockConsultation({
        consultationType: 'APPLICATION_NOTIFICATION',
        consultationStatus: CONSULTATION_STATUS_CODE.NO_RESPONSE_NEEDED,
        isClosed: true
      })

      const document = await loadPage({
        requestUrl: notificationOfApplicationUrl,
        server: getServer()
      })

      expectReadOnly(document, 'Respond to this application')
      expect(getByText(document, 'For information')).toBeInTheDocument()
      expect(getByText(document, INFORMATION_ONLY)).toBeInTheDocument()
      expect(
        queryByRole(document, 'heading', { name: 'If you need to respond' })
      ).toBeNull()
      expect(
        queryByRole(document, 'heading', { name: 'Response sent' })
      ).toBeNull()
      expect(
        getByRole(document, 'button', { name: 'Assign' })
      ).toBeInTheDocument()
    })

    test('returns not found when no consultation is returned', async () => {
      mockMarineLicence({})

      const response = await makeGetRequest({
        url: notificationOfApplicationUrl,
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.notFound)
    })

    test('returns not found when the consultation is a request for advice', async () => {
      mockConsultation({ consultationType: 'REQUEST_FOR_ADVICE' })

      const response = await makeGetRequest({
        url: notificationOfApplicationUrl,
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.notFound)
    })
  })

  describe('Request for advice page', () => {
    test('page elements', async () => {
      mockConsultation({
        consultationType: 'REQUEST_FOR_ADVICE',
        consultationStatus: CONSULTATION_STATUS_CODE.RESPONSE_NEEDED,
        notes: 'Please advise on fish stocks'
      })

      const document = await loadPage({
        requestUrl: requestForAdviceUrl,
        server: getServer()
      })

      expect(
        getByText(document, 'MLA/2026/10003 – Test Marine Project')
      ).toBeInTheDocument()
      expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
        'Request for advice'
      )
      expect(
        getByRole(document, 'heading', { level: 2, name: 'About this request' })
      ).toBeInTheDocument()
      expect(
        queryByRole(document, 'heading', { name: 'If you need to respond' })
      ).toBeNull()
      expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
        'href',
        routes.CONSULTATIONS
      )

      const viewLink = getByRole(document, 'link', {
        name: 'View the application (opens in new tab)'
      })
      expect(viewLink).toHaveAttribute(
        'href',
        `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${marineLicenceId}`
      )
      expect(viewLink).toHaveAttribute('target', '_blank')
      expect(viewLink).toHaveAttribute('rel', 'noopener noreferrer')

      expect(
        getByRole(document, 'heading', {
          level: 2,
          name: 'Advice requested'
        })
      ).toBeInTheDocument()
      expect(
        getByText(document, 'Please advise on fish stocks')
      ).toBeInTheDocument()
      expect(
        getByRole(document, 'button', { name: 'Respond to this request' })
      ).toHaveAttribute('href', consultationResponseUrl)

      const aboutConsultation = document.querySelector('#about-consultation')
      expect(aboutConsultation.querySelector('.govuk-tag')).toHaveTextContent(
        'Response needed'
      )
      expect(getByText(aboutConsultation, 'Assigned to')).toBeInTheDocument()

      const aboutApplication = document.querySelector('#about-application')
      expect(
        getByText(aboutApplication, 'Dart Estuary Moorings Ltd')
      ).toBeInTheDocument()
      expect(
        getByText(aboutApplication, 'Site location data')
      ).toBeInTheDocument()
      expect(
        queryByRole(aboutApplication, 'link', { name: /Site location/ })
      ).toBeNull()
      expect(
        aboutApplication.querySelector('.app-redaction-label')
      ).toHaveTextContent('***REDACTED***')
    })

    test('shows a responded request for advice read-only, with the response sent', async () => {
      mockConsultation({
        consultationType: 'REQUEST_FOR_ADVICE',
        ...responded
      })

      const document = await loadPage({
        requestUrl: requestForAdviceUrl,
        server: getServer()
      })

      expect(
        getByRole(document, 'heading', {
          name: 'Advice requested'
        })
      ).toBeInTheDocument()

      expectReadOnly(document, 'Respond to this request')
      expectResponseSent(document)
      expect(
        getByRole(document, 'button', { name: 'Assign' })
      ).toBeInTheDocument()
    })

    test('returns not found when no consultation is returned', async () => {
      mockMarineLicence({})

      const response = await makeGetRequest({
        url: requestForAdviceUrl,
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.notFound)
    })

    test('returns not found when the consultation is a notification of application', async () => {
      mockConsultation({ consultationType: 'APPLICATION_NOTIFICATION' })

      const response = await makeGetRequest({
        url: requestForAdviceUrl,
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.notFound)
    })
  })

  describe('Assign button', () => {
    test.each([
      ['APPLICATION_NOTIFICATION', notificationOfApplicationUrl],
      ['REQUEST_FOR_ADVICE', requestForAdviceUrl]
    ])(
      'posts the consultation id to the assign page from %s',
      async (consultationType, url) => {
        mockConsultation({ consultationType })

        const document = await loadPage({
          requestUrl: url,
          server: getServer()
        })
        const form = document.querySelector(
          `form[action="${marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN}"]`
        )

        expect(getByRole(form, 'button', { name: 'Assign' })).toHaveClass(
          'govuk-button--secondary'
        )
        expect(form.querySelector('input[name="consultationIds"]')).toHaveValue(
          marineLicenceId
        )
      }
    )
  })

  test('shows the success banner after assigning the consultation', async () => {
    const { consultation } = mockMarineLicenceWithConsultationApplication
    mockMarineLicence({
      ...mockMarineLicenceWithConsultationApplication,
      consultation: {
        ...consultation,
        id: marineLicenceId,
        consultationType: 'REQUEST_FOR_ADVICE'
      }
    })
    const assignResponse = await makePostRequest({
      url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
      server: getServer(),
      formData: { consultationIds: marineLicenceId, user: assignedContactId }
    })

    const page = await makeGetRequest({
      url: requestForAdviceUrl,
      server: getServer(),
      headers: { cookie: assignResponse.headers['set-cookie'][0].split(';')[0] }
    })
    const { document } = new JSDOM(page.result).window

    expect(
      document.querySelector('.govuk-notification-banner__heading')
    ).toHaveTextContent(`${consultation.projectName} has been assigned to you`)
  })
})
