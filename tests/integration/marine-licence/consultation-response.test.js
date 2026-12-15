import {
  getByRole,
  getByText,
  queryByRole,
  queryByText
} from '@testing-library/dom'
import { marineLicenceConsultationDetailsRoutes } from '~/src/server/common/constants/routes.js'
import {
  mockMarineLicence,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage, submitForm } from '~/tests/integration/shared/app-server.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import { consulteeSession } from '~/tests/integration/shared/session-fixtures.js'
import {
  makeGetRequest,
  makePostRequest
} from '~/src/server/test-helpers/server-requests.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { authenticatedPatchRequest } from '~/src/server/common/helpers/authenticated-requests.js'
import { expectInputError } from '~/tests/integration/shared/expect-utils.js'
import { vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { routes } from '#src/server/common/constants/routes.js'
import {
  mockMarineLicenceWithConsultationApplication,
  mockMarineLicenceWithConsultationApplicationNotification
} from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'

vi.mock('~/src/server/common/plugins/auth/utils.js')

describe('Consultation response', () => {
  const getServer = setupTestServer()
  const marineLicenceId = 'test-consultation-id'
  const withId = (route) => route.replace('{marineLicenceId}', marineLicenceId)

  const consultationResponseUrl = withId(
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_RESPONSE
  )
  const consultationDetailsUrl = withId(
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS
  )
  const pageCaption = 'MLA/2026/10003 - Test Marine Project'
  const textareaLabel = 'Your response'
  const responseHint =
    'Write your response in plain language so the applicant can understand it. Explain any technical terms.'
  const closingDateText = 'The closing date for responses is 16 November 2026'

  beforeEach(() => {
    vi.mocked(getUserSession).mockResolvedValue({
      ...consulteeSession,
      contactId:
        mockMarineLicenceWithConsultationApplication.consultation.assignedTo
    })
    mockMarineLicence(mockMarineLicenceWithConsultationApplication)
  })

  test('page elements for application notification', async () => {
    mockMarineLicence(mockMarineLicenceWithConsultationApplicationNotification)

    const document = await loadPage({
      requestUrl: consultationResponseUrl,
      server: getServer()
    })

    expect(getByText(document, pageCaption)).toBeInTheDocument()
    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Respond to this marine licence application'
    )
    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      consultationDetailsUrl
    )

    const textarea = getByRole(document, 'textbox', {
      name: textareaLabel
    })
    expect(getByText(document, closingDateText)).toHaveClass('govuk-body')
    expect(
      getByRole(document, 'heading', { level: 2, name: textareaLabel })
    ).toBeInTheDocument()
    expect(textarea).toHaveAccessibleDescription(responseHint)
    expect(textarea).toHaveValue('')
    expect(textarea).toHaveAttribute('rows', '10')
    expect(
      queryByRole(document, 'heading', { name: 'Advice requested' })
    ).not.toBeInTheDocument()
    expect(getByText(document, 'Help with your response')).toBeInTheDocument()
    expect(
      getByText(
        document,
        'Focus on matters within your area of expertise or responsibility.'
      )
    ).toBeInTheDocument()
    expect(
      queryByText(document, 'Help with providing your advice')
    ).not.toBeInTheDocument()

    getByRole(document, 'heading', {
      level: 2,
      name: 'How we share your response'
    })
    getByText(
      document,
      'We will share a summary of your response with the applicant.'
    )
    getByText(document, /We may publish your response on our public register/)
    getByRole(document, 'button', { name: 'Send response' })
  })

  test('page elements for request for advice', async () => {
    const document = await loadPage({
      requestUrl: consultationResponseUrl,
      server: getServer()
    })

    expect(getByText(document, pageCaption)).toBeInTheDocument()
    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Respond to this request for advice'
    )
    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      consultationDetailsUrl
    )

    const textarea = getByRole(document, 'textbox', {
      name: textareaLabel
    })
    expect(getByText(document, closingDateText)).toHaveClass('govuk-body')
    expect(
      getByRole(document, 'heading', { level: 2, name: textareaLabel })
    ).toBeInTheDocument()
    expect(textarea).toHaveAccessibleDescription(responseHint)
    expect(textarea).toHaveValue('')
    expect(textarea).toHaveAttribute('rows', '10')

    getByRole(document, 'heading', { level: 2, name: 'Advice requested' })
    const advice = document.querySelector('.govuk-inset-text p')
    expect(advice).toHaveTextContent(
      'We would like your advice on the repairs. Tell us about any timing restrictions.'
    )
    expect(advice.querySelector('br')).toBeInTheDocument()

    expect(
      getByText(document, 'Help with providing your advice')
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'You can also tell us about anything else you think we should consider.'
      )
    ).toBeInTheDocument()
    expect(
      queryByText(document, 'Help with your response')
    ).not.toBeInTheDocument()

    getByRole(document, 'heading', {
      level: 2,
      name: 'How we share your response'
    })
    getByText(
      document,
      'We will share a summary of your response with the applicant.'
    )
    getByText(document, /We may publish your response on our public register/)
    getByRole(document, 'button', { name: 'Send response' })
  })

  test('hides the closing date when there is none', async () => {
    const { consultation } = mockMarineLicenceWithConsultationApplication
    mockMarineLicence({ consultation: { ...consultation, closingDate: null } })

    const document = await loadPage({
      requestUrl: consultationResponseUrl,
      server: getServer()
    })

    expect(
      queryByText(document, /The closing date for responses is/)
    ).not.toBeInTheDocument()
  })

  test('returns not found when no consultation is returned', async () => {
    mockMarineLicence({})

    const response = await makeGetRequest({
      url: consultationResponseUrl,
      server: getServer()
    })

    expect(response.statusCode).toBe(statusCodes.notFound)
  })

  test('redirects to consultation details after successful submission', async () => {
    const response = await makePostRequest({
      url: consultationResponseUrl,
      server: getServer(),
      formData: { consultationResponse: 'No objections' }
    })

    expect(response.statusCode).toBe(statusCodes.redirect)
    expect(response.headers.location).toBe(routes.CONSULTATIONS)
  })

  test('shows the response sent banner on the consultations dashboard', async () => {
    const { consultation } = mockMarineLicenceWithConsultationApplication
    mockMarineLicence({
      consultation,
      consultations: [{ ...consultation, id: marineLicenceId }]
    })

    const response = await makePostRequest({
      url: consultationResponseUrl,
      server: getServer(),
      formData: { consultationResponse: 'No objections' }
    })
    const page = await makeGetRequest({
      url: routes.CONSULTATIONS,
      server: getServer(),
      headers: { cookie: response.headers['set-cookie'][0].split(';')[0] }
    })
    const { document } = new JSDOM(page.result).window

    expect(
      document.querySelector('.govuk-notification-banner__heading')
    ).toHaveTextContent(
      'Your response to Test Marine Project (MLA/2026/10003) has been sent'
    )
  })

  describe('when the consultation has already been responded to', () => {
    beforeEach(() => {
      mockMarineLicence({
        consultation: {
          id: marineLicenceId,
          projectName: 'Test Marine Project',
          consultationType: 'REQUEST_FOR_ADVICE',
          consultationStatus: 'RESPONDED'
        }
      })
    })

    test('redirects to the consultations dashboard on page load', async () => {
      const response = await makeGetRequest({
        url: consultationResponseUrl,
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS)
    })

    test('redirects to the consultations dashboard on submission', async () => {
      const response = await makePostRequest({
        url: consultationResponseUrl,
        server: getServer(),
        formData: { consultationResponse: 'No objections' }
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS)
    })
  })

  describe('when the consultation is not assigned to the user', () => {
    beforeEach(() => {
      vi.mocked(getUserSession).mockResolvedValue({
        ...consulteeSession,
        contactId: 'another-contact-id'
      })
    })

    test('redirects to the consultations dashboard on page load', async () => {
      const response = await makeGetRequest({
        url: consultationResponseUrl,
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS)
    })

    test('does not send the response on submission', async () => {
      const response = await makePostRequest({
        url: consultationResponseUrl,
        server: getServer(),
        formData: { consultationResponse: 'No objections' }
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS)
      expect(authenticatedPatchRequest).not.toHaveBeenCalled()
    })
  })

  test('shows a validation error when submitted empty', async () => {
    const { document } = await submitForm({
      requestUrl: consultationResponseUrl,
      server: getServer(),
      formData: { consultationResponse: '' }
    })

    expectInputError({
      document,
      inputLabel: textareaLabel,
      errorMessage: 'Enter your response to the consultation'
    })
  })

  test('shows a validation error and keeps the value when over 1000 characters', async () => {
    const tooLong = 'a'.repeat(1001)

    const { document } = await submitForm({
      requestUrl: consultationResponseUrl,
      server: getServer(),
      formData: { consultationResponse: tooLong }
    })

    expectInputError({
      document,
      inputLabel: textareaLabel,
      errorMessage:
        'Your response to the consultation must be 1000 characters or fewer'
    })
    expect(getByRole(document, 'textbox', { name: textareaLabel })).toHaveValue(
      tooLong
    )
  })
})
