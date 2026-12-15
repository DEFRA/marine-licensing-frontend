// @vitest-environment jsdom
import { vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { getByRole, within } from '@testing-library/dom'
import { toHaveNoViolations } from 'vitest-axe/matchers'
import { runAxeChecks } from '~/.vite/axe-helper.js'
import {
  apiRoutes,
  marineLicenceConsultationDetailsRoutes,
  routes
} from '~/src/server/common/constants/routes.js'
import { setupTestServer } from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'
import { createMockConsultation } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  consulteeSession,
  employeeSession
} from '~/tests/integration/shared/session-fixtures.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import {
  makeGetRequest,
  makePostRequest
} from '~/src/server/test-helpers/server-requests.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import {
  authenticatedGetRequest,
  authenticatedPostRequest
} from '~/src/server/common/helpers/authenticated-requests.js'

vi.mock('~/src/server/common/plugins/auth/utils.js')

const NOW = new Date('2026-11-20T10:00:00.000Z')

const SAM = {
  contactId: '3f2a1b7c-5d4e-4f6a-8b9c-0d1e2f3a4b5c',
  name: 'Sam Evans'
}
const ALEX = {
  contactId: '7c6b5a4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d',
  name: 'Alex Williams'
}

const consultations = [
  createMockConsultation('10024', {
    assignedTo: SAM.contactId
  }),
  createMockConsultation('10029', {
    marinePlanAreas: ['South West inshore', 'South inshore'],
    consultationStartDate: '2026-11-07T09:00:00.000Z'
  }),
  createMockConsultation('10027', {
    consultationType: 'APPLICATION_NOTIFICATION',
    consultationStatus: 'NO_RESPONSE_NEEDED',
    consultationStartDate: '2026-11-08T09:00:00.000Z'
  }),
  createMockConsultation('10031', {
    consultationStartDate: '2026-11-09T09:00:00.000Z'
  }),
  createMockConsultation('10041', {
    consultationStartDate: '2026-11-16T09:00:00.000Z'
  }),
  createMockConsultation('10050', { daysToRespondForConsultees: undefined })
]

const backendResponse = (overrides = {}) => ({
  consultations,
  openCount: consultations.length,
  assignees: [],
  appliedFilters: {},
  ...overrides
})

const mockBackend = (value) =>
  vi
    .mocked(authenticatedPostRequest)
    .mockResolvedValue({ payload: { message: 'success', value } })

const getSessionCookie = (response) =>
  []
    .concat(response.headers['set-cookie'] ?? [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ')

const toDocument = (response) => new JSDOM(response.result).window.document

describe('Consultations', () => {
  const getServer = setupTestServer()

  beforeAll(() => {
    expect.extend(toHaveNoViolations)
  })

  beforeEach(() => {
    vi.mocked(getUserSession).mockResolvedValue(consulteeSession)
    vi.mocked(authenticatedGetRequest).mockImplementation(
      (_request, endpoint) =>
        Promise.resolve({
          payload: {
            value:
              endpoint === apiRoutes.GET_CONSULTATION_USERS
                ? { [SAM.contactId]: SAM.name, [ALEX.contactId]: ALEX.name }
                : {}
          }
        })
    )
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const loadConsultationsPage = (value, query = '') => {
    mockBackend(value)
    return loadPage({
      requestUrl: `${routes.CONSULTATIONS}${query}`,
      server: getServer()
    })
  }

  const postFilters = (formData, headers = {}) =>
    makePostRequest({
      url: routes.CONSULTATIONS,
      server: getServer(),
      formData,
      headers
    })

  const getWithCookie = (cookie, url = routes.CONSULTATIONS) =>
    makeGetRequest({ url, server: getServer(), headers: { cookie } })

  const lastBackendFilters = () =>
    vi.mocked(authenticatedPostRequest).mock.calls.at(-1)[2]

  const rowReferences = (document) =>
    [...document.querySelectorAll('tbody tr')].map((row) =>
      row.querySelectorAll('td')[2].textContent.trim()
    )

  test('page heading', async () => {
    const document = await loadConsultationsPage(backendResponse())

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Consultations'
    )
  })

  test('redirects users who are not consultees', async () => {
    vi.mocked(getUserSession).mockResolvedValue(employeeSession)
    mockBackend(backendResponse())

    const response = await makeGetRequest({
      url: routes.CONSULTATIONS,
      server: getServer()
    })

    expect(response.statusCode).toBe(statusCodes.redirect)
    expect(response.headers.location).toBe(routes.SERVICE_HOME)
  })

  describe('Open consultations table', () => {
    test('shows the consultations by closing date, with the open count in the sub-navigation', async () => {
      const document = await loadConsultationsPage(
        backendResponse({ openCount: 9 })
      )

      expect(rowReferences(document)).toEqual([
        'MLA/2026/10024',
        'MLA/2026/10029',
        'MLA/2026/10027',
        'MLA/2026/10031',
        'MLA/2026/10041',
        'MLA/2026/10050'
      ])

      const subNav = document.querySelector('.moj-sub-navigation')
      expect(
        within(subNav).getByRole('link', { name: 'Open (9)' })
      ).toHaveAttribute('aria-current', 'page')
    })

    test('renders the column headers and cell markup', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const headers = [...document.querySelectorAll('thead th')].map((th) =>
        th.textContent.trim()
      )
      expect(headers).toEqual([
        'Select',
        'Application name',
        'Reference',
        'Marine plan area',
        'Type',
        'Status',
        'Closing date',
        'Received',
        'Assigned to'
      ])

      const cells = (ref) =>
        [...document.querySelectorAll('tbody tr')]
          .find((row) => row.textContent.includes(ref))
          .querySelectorAll('td')

      const today = cells('MLA/2026/10024')
      expect(today[2].textContent.trim()).toBe('MLA/2026/10024')
      expect(cells('MLA/2026/10029')[3].innerHTML).toBe(
        'South inshore<br>South West inshore'
      )
      expect(
        today[6].querySelector('.app-contextual-date--red')
      ).toHaveTextContent('20 Nov 2026Closes today')
    })

    test('marks the default sort on Closing date', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const headers = document.querySelectorAll('thead th')

      expect(headers[6]).toHaveAttribute('aria-sort', 'ascending')
      expect(within(headers[6]).getByRole('link')).toHaveAttribute(
        'href',
        '/consultations?sort=closingDate&order=desc'
      )
      expect(headers[1]).toHaveAttribute('aria-sort', 'none')
      expect(headers[8]).toHaveAttribute('aria-sort', 'none')
    })

    test('sorts by the column in the query string', async () => {
      const document = await loadConsultationsPage(
        backendResponse(),
        '?sort=reference&order=desc'
      )

      expect(rowReferences(document)).toEqual([
        'MLA/2026/10050',
        'MLA/2026/10041',
        'MLA/2026/10031',
        'MLA/2026/10029',
        'MLA/2026/10027',
        'MLA/2026/10024'
      ])
      const headers = document.querySelectorAll('thead th')
      expect(headers[2]).toHaveAttribute('aria-sort', 'descending')
      expect(headers[6]).toHaveAttribute('aria-sort', 'none')
    })

    test('wraps the table in a focusable, labelled scrollable pane', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const pane = document.querySelector('.moj-scrollable-pane')

      expect(pane).toHaveAttribute('role', 'region')
      expect(pane).toHaveAttribute('tabindex', '0')
      expect(pane).toHaveAttribute('aria-label', 'Open consultations')
      expect(pane.querySelector('table')).not.toBeNull()
    })

    test('posts the selected consultations to the assign page', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const form = document.querySelector(
        `form[action="${marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN}"]`
      )

      const assignButton = within(
        document.querySelector('.moj-action-bar')
      ).getByRole('button', { name: 'Assign' })

      expect(assignButton).toHaveClass('govuk-button--secondary')
      expect(assignButton).toHaveAttribute('form', form.id)
      expect(
        within(form).getByRole('checkbox', { name: 'Select Project 10024' })
      ).toHaveAttribute('value', 'id-10024')
      expect(form.querySelector('table')).toHaveAttribute(
        'data-module',
        'moj-multi-select'
      )
    })

    test('shows an error when assign is clicked without a selection', async () => {
      mockBackend(backendResponse())
      const response = await makePostRequest({
        url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
        server: getServer()
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS)

      const page = await makeGetRequest({
        url: routes.CONSULTATIONS,
        server: getServer(),
        headers: { cookie: response.headers['set-cookie'][0].split(';')[0] }
      })
      const { document } = new JSDOM(page.result).window

      expect(
        within(document.querySelector('.govuk-error-summary')).getByRole(
          'link',
          { name: 'Select the consultations you want to assign' }
        )
      ).toHaveAttribute('href', '#consultationIds')
      expect(document.querySelector('#consultationIds')).toHaveAttribute(
        'value',
        'id-10024'
      )
      expect(
        document.querySelector('.govuk-form-group--error table')
      ).not.toBeNull()
    })

    test('shows the success banner after assigning consultations', async () => {
      const contactId = crypto.randomUUID()
      vi.mocked(getUserSession).mockResolvedValue({
        ...consulteeSession,
        contactId
      })
      mockBackend(backendResponse())
      const assignResponse = await makePostRequest({
        url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
        server: getServer(),
        formData: { consultationIds: ['id-10024', 'id-10029'], user: contactId }
      })

      const page = await makeGetRequest({
        url: routes.CONSULTATIONS,
        server: getServer(),
        headers: {
          cookie: assignResponse.headers['set-cookie'][0].split(';')[0]
        }
      })
      const { document } = new JSDOM(page.result).window

      expect(
        document.querySelector('.govuk-notification-banner__heading')
      ).toHaveTextContent('2 consultations have been assigned to you')
    })

    test('shows the empty state when there are no consultations', async () => {
      const document = await loadConsultationsPage(
        backendResponse({ consultations: [], openCount: 0 })
      )

      expect(document.querySelector('table')).toBeNull()
      expect(
        document.querySelector('[data-testid="no-consultations"]')
      ).toHaveTextContent('There are no consultations to display.')
      expect(
        within(document.querySelector('.moj-sub-navigation')).getByRole(
          'link',
          { name: 'Open (0)' }
        )
      ).toBeInTheDocument()
    })
  })

  describe('Filter pane', () => {
    test('is a POST form with the CSRF token and the current sort', async () => {
      const document = await loadConsultationsPage(
        backendResponse(),
        '?sort=reference&order=desc'
      )
      const form = document.querySelector('form.app-filter-form')

      expect(form).toHaveAttribute('method', 'post')
      expect(form.querySelector('input[name="csrfToken"]')).not.toBeNull()
      expect(form.querySelector('input[name="sort"]')).toHaveValue('reference')
      expect(form.querySelector('input[name="order"]')).toHaveValue('desc')
    })

    test('renders the no-JS markup: pane, Apply filters and a standalone Clear filters, with no toggle button', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const filter = document.querySelector('[data-module="moj-filter"]')

      expect(
        getByRole(filter, 'heading', { name: 'Filter' })
      ).toBeInTheDocument()
      expect(
        getByRole(filter, 'button', { name: 'Apply filters' })
      ).toBeInTheDocument()
      expect(filter.querySelector('.moj-filter__clear')).toHaveAttribute(
        'href',
        '/consultations?clear=true'
      )
      expect(document.querySelector('.moj-filter__toggle')).toBeNull()
      expect(filter).toHaveAttribute('data-start-hidden', 'true')
      expect(filter).toHaveAttribute('data-default-show', 'all-consultations')
    })

    test('shows the default options with nothing selected', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const filter = document.querySelector('[data-module="moj-filter"]')

      const show = getByRole(filter, 'group', { name: 'Show' })
      expect(
        getByRole(show, 'radio', { name: 'All Consultee Org consultations' })
      ).toBeChecked()
      expect(getByRole(filter, 'group', { name: 'Type' })).toBeInTheDocument()
      expect(
        getByRole(filter, 'group', { name: 'Closing date' })
      ).toBeInTheDocument()

      const area = getByRole(filter, 'group', { name: 'Marine plan area' })
      const details = area.querySelector('details')
      expect(details).not.toHaveAttribute('open')
      expect(details.querySelector('summary')).toHaveTextContent('Select areas')
    })
  })

  describe('Applying filters', () => {
    const appliedFilters = {
      show: 'assigned-to-someone-else',
      assignee: [SAM.contactId],
      type: ['APPLICATION_NOTIFICATION'],
      closingSoon: true,
      area: ['South Inshore']
    }

    const applyAndLoad = async (filters, value) => {
      mockBackend(value)
      const postResponse = await postFilters(filters)
      const cookie = getSessionCookie(postResponse)
      const getResponse = await getWithCookie(cookie)
      return { postResponse, cookie, document: toDocument(getResponse) }
    }

    test('posts the saved filters to the backend and shows them as selected', async () => {
      const { document } = await applyAndLoad(
        appliedFilters,
        backendResponse({
          consultations: [],
          assignees: [ALEX.contactId, SAM.contactId],
          appliedFilters
        })
      )

      expect(lastBackendFilters()).toEqual(appliedFilters)

      expect(
        getByRole(document, 'radio', { name: 'Assigned to someone else' })
      ).toBeChecked()
      expect(document.querySelector('details')).toHaveAttribute('open')
      expect(
        document.querySelector('[data-module="moj-filter"]')
      ).toHaveAttribute('data-start-hidden', 'false')

      const tags = [
        ...document.querySelectorAll('.moj-filter__selected .moj-filter__tag')
      ]
      expect(tags).toHaveLength(4)
      for (const tag of tags) {
        const id = tag.getAttribute('href').slice(1)
        expect(document.getElementById(id)).toBeChecked()
      }
    })

    test('keeps the filters when the table is sorted', async () => {
      const { cookie } = await applyAndLoad(
        { type: ['REQUEST_FOR_ADVICE'] },
        backendResponse()
      )

      await getWithCookie(cookie, `${routes.CONSULTATIONS}?sort=reference`)

      expect(lastBackendFilters()).toEqual({ type: ['REQUEST_FOR_ADVICE'] })
    })

    test('Clear filters removes the saved filters', async () => {
      const { cookie } = await applyAndLoad(
        { type: ['REQUEST_FOR_ADVICE'] },
        backendResponse()
      )

      const clearResponse = await getWithCookie(
        cookie,
        `${routes.CONSULTATIONS}?sort=reference&order=desc&clear=true`
      )

      await getWithCookie(
        getSessionCookie(clearResponse) || cookie,
        `${routes.CONSULTATIONS}?sort=reference&order=desc`
      )
      expect(lastBackendFilters()).toEqual({})
    })

    test('with JS, returns only the results, selected filters and options', async () => {
      mockBackend(
        backendResponse({
          consultations: consultations.slice(0, 1),
          appliedFilters: { show: 'unassigned' }
        })
      )

      const response = await postFilters(
        { show: 'unassigned' },
        { 'x-requested-with': 'XMLHttpRequest' }
      )

      expect(response.statusCode).toBe(statusCodes.ok)
      const document = toDocument(response)
      expect(document.querySelector('h1')).toBeNull()
      expect(
        document.querySelector('#app-consultation-results tbody tr')
      ).not.toBeNull()
      const selected = document.querySelector('.moj-filter__selected')
      expect(selected.querySelector('h3')).toHaveTextContent('Assigned to')
      const tag = selected.querySelector('.moj-filter__tag')
      expect(tag).toHaveTextContent('Unassigned')
      expect(tag).toHaveAttribute('href', '#filter-show-unassigned')
      expect(
        document.querySelector('.moj-filter__heading-action a')
      ).toHaveAttribute('href', `${routes.CONSULTATIONS}?clear=true`)
      expect(document.getElementById('app-filter-options')).not.toBeNull()
    })

    test('an invalid filter redirects without JS', async () => {
      const response = await postFilters({ show: 'everyone' })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS)
    })
  })

  describe('Accessibility', () => {
    beforeEach(() => {
      vi.mocked(getUserSession).mockResolvedValue({
        ...consulteeSession,
        shouldShowOrgOrUserName: false
      })
    })

    test('has no axe violations with filters applied', async () => {
      const filters = {
        show: 'assigned-to-someone-else',
        assignee: [SAM.contactId],
        type: ['REQUEST_FOR_ADVICE'],
        area: ['South Inshore']
      }
      mockBackend(
        backendResponse({
          assignees: [ALEX.contactId, SAM.contactId],
          appliedFilters: filters
        })
      )
      const postResponse = await postFilters(filters)
      const response = await getWithCookie(getSessionCookie(postResponse))

      await runAxeChecks(toDocument(response).documentElement)
    })

    test('has no axe violations in the empty state', async () => {
      const document = await loadConsultationsPage(
        backendResponse({ consultations: [], openCount: 0 })
      )

      await runAxeChecks(document.documentElement)
    })
  })
})
