import {
  getByRole,
  getByText,
  queryByRole,
  queryByText
} from '@testing-library/dom'
import {
  apiRoutes,
  marineLicenceConsultationDetailsRoutes,
  routes
} from '~/src/server/common/constants/routes.js'
import {
  mockConsultationAssign,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { authenticatedPatchRequest } from '~/src/server/common/helpers/authenticated-requests.js'
import { submitForm } from '~/tests/integration/shared/app-server.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import { consulteeSession } from '~/tests/integration/shared/session-fixtures.js'
import {
  makeGetRequest,
  makePostRequest
} from '~/src/server/test-helpers/server-requests.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { expectInputError } from '~/tests/integration/shared/expect-utils.js'
import {
  mockConsultation,
  mockConsultations
} from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'

vi.mock('~/src/server/common/plugins/auth/utils.js')

describe('Assign consultation', () => {
  const getServer = setupTestServer()
  const consultationAssignUrl =
    marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN
  const selectLabel = 'Who do you want to assign it to?'
  const userId = crypto.randomUUID()
  const unassignedConsultation = mockConsultations[1]

  beforeEach(() => {
    vi.mocked(getUserSession).mockResolvedValue(consulteeSession)
    mockConsultationAssign({
      consultations: [
        { ...mockConsultation, assignedTo: userId },
        ...mockConsultations
      ],
      users: { [userId]: 'Casey Consultee' }
    })
  })

  test('page elements', async () => {
    const { document } = await submitForm({
      requestUrl: consultationAssignUrl,
      server: getServer(),
      formData: { consultationIds: mockConsultation.id }
    })

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Assign consultation'
    )
    expect(
      getByText(document, 'Only the person assigned can respond.')
    ).toBeInTheDocument()
    expect(
      getByText(document, 'You have selected 1 consultation:')
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'Test Marine Project (MLA/2026/10003) – currently assigned to Casey Consultee'
      )
    ).toBeInTheDocument()
    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      routes.CONSULTATIONS
    )
    expect(getByRole(document, 'link', { name: 'Cancel' })).toHaveAttribute(
      'href',
      routes.CONSULTATIONS
    )
    expect(
      getByRole(document, 'button', { name: 'Assign' })
    ).toBeInTheDocument()

    const select = getByRole(document, 'combobox', { name: selectLabel })
    expect(select).toHaveValue('')
    expect(
      getByRole(select, 'option', { name: 'Casey Consultee' })
    ).toHaveValue(userId)
  })

  test('lists multiple selected consultations', async () => {
    const { document } = await submitForm({
      requestUrl: consultationAssignUrl,
      server: getServer(),
      formData: {
        consultationIds: [mockConsultation.id, unassignedConsultation.id]
      }
    })

    expect(
      getByText(document, 'You have selected 2 consultations:')
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'Slipway extension (MLA/2026/10002) – currently unassigned'
      )
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'combobox', {
        name: 'Who do you want to assign them to?'
      })
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'You can also unassign these consultations. No one will be able to respond until they’re assigned again.'
      )
    ).toBeInTheDocument()
  })

  test('hides unassign when all selected consultations are unassigned', async () => {
    const { document } = await submitForm({
      requestUrl: consultationAssignUrl,
      server: getServer(),
      formData: { consultationIds: unassignedConsultation.id }
    })

    expect(
      queryByRole(document, 'button', { name: 'Unassign' })
    ).not.toBeInTheDocument()
    expect(
      queryByText(document, /You can also unassign/)
    ).not.toBeInTheDocument()
  })

  test('assigns the consultations and redirects', async () => {
    const response = await makePostRequest({
      url: consultationAssignUrl,
      server: getServer(),
      formData: {
        consultationIds: [mockConsultation.id, unassignedConsultation.id],
        user: userId
      }
    })

    expect(authenticatedPatchRequest).toHaveBeenCalledWith(
      expect.anything(),
      apiRoutes.ASSIGN_CONSULTATION,
      { ids: [mockConsultation.id, unassignedConsultation.id], user: userId }
    )
    expect(response.headers.location).toBe(routes.CONSULTATIONS)
  })

  test('unassigns the consultations and redirects', async () => {
    const { document } = await submitForm({
      requestUrl: consultationAssignUrl,
      server: getServer(),
      formData: { consultationIds: mockConsultation.id }
    })

    expect(
      getByText(
        document,
        'You can also unassign this consultation. No one will be able to respond until it’s assigned again.'
      )
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'button', { name: 'Unassign' }).closest('form')
    ).toHaveAttribute(
      'action',
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_UNASSIGN
    )

    const response = await makePostRequest({
      url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_UNASSIGN,
      server: getServer(),
      formData: { consultationIds: mockConsultation.id }
    })

    expect(authenticatedPatchRequest).toHaveBeenCalledWith(
      expect.anything(),
      apiRoutes.ASSIGN_CONSULTATION,
      { ids: [mockConsultation.id], user: null }
    )
    expect(response.headers.location).toBe(routes.CONSULTATIONS)
  })

  describe('from the consultation details page', () => {
    const detailsUrl =
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_REQUEST_FOR_ADVICE.replace(
        '{marineLicenceId}',
        mockConsultation.id
      )

    const openFromDetails = () =>
      makePostRequest({
        url: consultationAssignUrl,
        server: getServer(),
        formData: { consultationIds: mockConsultation.id },
        headers: { referer: `http://localhost${detailsUrl}` }
      })

    test('links back to the consultation details', async () => {
      const response = await openFromDetails()
      const { document } = new JSDOM(response.result).window

      expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
        'href',
        detailsUrl
      )
      expect(getByRole(document, 'link', { name: 'Cancel' })).toHaveAttribute(
        'href',
        detailsUrl
      )
    })

    test('assigns and redirects to the consultation details', async () => {
      const page = await openFromDetails()

      const response = await makePostRequest({
        url: consultationAssignUrl,
        server: getServer(),
        formData: { consultationIds: mockConsultation.id, user: userId },
        headers: {
          cookie: page.headers['set-cookie'][0].split(';')[0],
          referer: `http://localhost${consultationAssignUrl}`
        }
      })

      expect(response.headers.location).toBe(detailsUrl)
    })

    test('unassigns and redirects to consultations', async () => {
      const page = await openFromDetails()

      const response = await makePostRequest({
        url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_UNASSIGN,
        server: getServer(),
        formData: { consultationIds: mockConsultation.id },
        headers: {
          cookie: page.headers['set-cookie'][0].split(';')[0],
          referer: `http://localhost${consultationAssignUrl}`
        }
      })

      expect(response.headers.location).toBe(routes.CONSULTATIONS)
    })
  })

  describe('closed consultations', () => {
    const detailsUrl =
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_REQUEST_FOR_ADVICE.replace(
        '{marineLicenceId}',
        mockConsultation.id
      )

    const postClosed = (url, formData, headers = {}) =>
      makePostRequest({
        url,
        server: getServer(),
        formData: { ...formData, consultationView: 'closed' },
        headers
      })

    test('leaves out the respond note and goes back to the closed dashboard', async () => {
      const response = await postClosed(
        consultationAssignUrl,
        { consultationIds: [mockConsultation.id, unassignedConsultation.id] },
        { referer: `http://localhost${detailsUrl}` }
      )
      const { document } = new JSDOM(response.result).window

      expect(
        queryByText(document, 'Only the person assigned can respond.')
      ).not.toBeInTheDocument()
      expect(
        getByText(document, 'You have selected 2 consultations:')
      ).toBeInTheDocument()
      expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
        'href',
        routes.CONSULTATIONS_CLOSED
      )
      expect(getByRole(document, 'link', { name: 'Cancel' })).toHaveAttribute(
        'href',
        routes.CONSULTATIONS_CLOSED
      )
      const views = [
        ...document.querySelectorAll('input[name="consultationView"]')
      ].map((input) => input.value)
      expect(views).toEqual(['closed', 'closed'])
    })

    test('assigns and returns to the closed dashboard, even from the details page', async () => {
      const response = await postClosed(
        consultationAssignUrl,
        { consultationIds: mockConsultation.id, user: userId },
        { referer: `http://localhost${detailsUrl}` }
      )

      expect(authenticatedPatchRequest).toHaveBeenCalledWith(
        expect.anything(),
        apiRoutes.ASSIGN_CONSULTATION,
        { ids: [mockConsultation.id], user: userId }
      )
      expect(response.headers.location).toBe(routes.CONSULTATIONS_CLOSED)
    })

    test('unassigns and returns to the closed dashboard', async () => {
      const response = await postClosed(
        marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_UNASSIGN,
        { consultationIds: mockConsultation.id }
      )

      expect(response.headers.location).toBe(routes.CONSULTATIONS_CLOSED)
    })

    test('returns to the closed dashboard when nothing is selected', async () => {
      const response = await postClosed(consultationAssignUrl, {})

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS_CLOSED)
    })
  })

  test('shows an error when submitted without a selection', async () => {
    const { document } = await submitForm({
      requestUrl: consultationAssignUrl,
      server: getServer(),
      formData: { consultationIds: mockConsultation.id, user: '' }
    })

    expectInputError({
      document,
      inputLabel: selectLabel,
      errorMessage: 'Select who you want to assign to'
    })
    expect(
      getByRole(document, 'heading', { level: 2, name: selectLabel }).closest(
        '.govuk-form-group'
      )
    ).toHaveClass('govuk-form-group--error')
  })

  test('redirects to consultations when the url is accessed directly', async () => {
    const response = await makeGetRequest({
      url: consultationAssignUrl,
      server: getServer()
    })

    expect(response.statusCode).toBe(statusCodes.redirect)
    expect(response.headers.location).toBe(routes.CONSULTATIONS)
  })
})
