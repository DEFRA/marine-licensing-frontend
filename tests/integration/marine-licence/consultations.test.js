// @vitest-environment jsdom
import { vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { getByRole, queryByRole, within } from '@testing-library/dom'
import { toHaveNoViolations } from 'vitest-axe/matchers'
import { runAxeChecks } from '~/.vite/axe-helper.js'
import { routes } from '~/src/server/common/constants/routes.js'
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
import { authenticatedPostRequest } from '~/src/server/common/helpers/authenticated-requests.js'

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
    assignedTo: { ...SAM }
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
  createMockConsultation('10050', { daysToRespondForConsultees: undefined }),
  createMockConsultation('10001', {
    consultationStartDate: '2026-11-05T09:00:00.000Z'
  }),
  createMockConsultation('10002', { consultationStatus: 'RESPONDED' })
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
      row.querySelectorAll('td')[1].textContent.trim()
    )

  const caption = (document) =>
    document.querySelector('[data-testid="results-caption"]').textContent.trim()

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
      expect(today[1].textContent.trim()).toBe('MLA/2026/10024')
      expect(today[7].textContent.trim()).toBe('Sam Evans')
      expect(cells('MLA/2026/10029')[7].textContent.trim()).toBe('-')
      expect(cells('MLA/2026/10029')[2].innerHTML).toBe(
        'South inshore<br>South West inshore'
      )
      expect(
        today[5].querySelector('.app-contextual-date--red')
      ).toHaveTextContent('20 Nov 2026Closes today')
    })

    test('marks the default sort on Closing date and leaves Assigned to unsortable', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const headers = document.querySelectorAll('thead th')

      expect(headers[5]).toHaveAttribute('aria-sort', 'ascending')
      expect(within(headers[5]).getByRole('link')).toHaveAttribute(
        'href',
        '/consultations?sort=closingDate&order=desc'
      )
      expect(headers[0]).toHaveAttribute('aria-sort', 'none')
      expect(headers[7]).not.toHaveAttribute('aria-sort')
      expect(within(headers[7]).queryByRole('link')).toBeNull()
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
      expect(headers[1]).toHaveAttribute('aria-sort', 'descending')
      expect(headers[5]).toHaveAttribute('aria-sort', 'none')
    })

    test('wraps the table in a focusable, labelled scrollable pane', async () => {
      const document = await loadConsultationsPage(backendResponse())
      const pane = document.querySelector('.moj-scrollable-pane')

      expect(pane).toHaveAttribute('role', 'region')
      expect(pane).toHaveAttribute('tabindex', '0')
      expect(pane).toHaveAttribute('aria-label', 'Open consultations')
      expect(pane.querySelector('table')).not.toBeNull()
    })

    test('shows the empty state when there are no consultations', async () => {
      const document = await loadConsultationsPage(
        backendResponse({ consultations: [], openCount: 0 })
      )

      expect(document.querySelector('table')).toBeNull()
      expect(caption(document)).toBe(
        "0 results found in 'All Consultee Org consultations'"
      )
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
      expect(
        getByRole(show, 'radio', { name: 'Assigned to me' })
      ).not.toBeChecked()
      expect(getByRole(show, 'radio', { name: 'Unassigned' })).not.toBeChecked()

      const type = getByRole(filter, 'group', { name: 'Type' })
      expect(
        getByRole(type, 'checkbox', { name: 'Request for advice' })
      ).not.toBeChecked()
      expect(
        getByRole(type, 'checkbox', { name: 'Application notification' })
      ).not.toBeChecked()

      const closing = getByRole(filter, 'group', { name: 'Closing date' })
      expect(
        getByRole(closing, 'checkbox', { name: 'Closes in the next 7 days' })
      ).not.toBeChecked()

      const area = getByRole(filter, 'group', { name: 'Marine plan area' })
      const details = area.querySelector('details')
      expect(details).not.toHaveAttribute('open')
      expect(details.querySelector('summary')).toHaveTextContent('Select areas')
      expect(area.querySelectorAll('input[name="area"]')).toHaveLength(12)

      expect(caption(document)).toBe(
        "6 results found in 'All Consultee Org consultations'"
      )
      expect(filter.querySelectorAll('.moj-filter__tag')).toHaveLength(0)
    })

    test('hides "Assigned to someone else" when nobody else has an open consultation', async () => {
      const document = await loadConsultationsPage(backendResponse())

      expect(
        queryByRole(document, 'radio', { name: 'Assigned to someone else' })
      ).toBeNull()
    })

    test('lists the other assignees under "Assigned to someone else" in the order given', async () => {
      const document = await loadConsultationsPage(
        backendResponse({ assignees: [ALEX, SAM] })
      )

      expect(
        getByRole(document, 'radio', { name: 'Assigned to someone else' })
      ).toBeInTheDocument()
      expect(
        [...document.querySelectorAll('input[name="assignee"]')].map((input) =>
          input.labels[0].textContent.trim()
        )
      ).toEqual(['Alex Williams', 'Sam Evans'])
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

    test('without JS, saves the filters and redirects to the results, keeping the sort', async () => {
      mockBackend(backendResponse())

      const response = await postFilters({
        show: 'unassigned',
        sort: 'reference',
        order: 'desc'
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(
        '/consultations?sort=reference&order=desc#app-consultation-results'
      )
    })

    test('posts the saved filters to the backend and shows them as selected', async () => {
      const { document } = await applyAndLoad(
        appliedFilters,
        backendResponse({
          consultations: [],
          assignees: [ALEX, SAM],
          appliedFilters
        })
      )

      expect(lastBackendFilters()).toEqual(appliedFilters)

      expect(caption(document)).toBe(
        "0 results found in 'Consultations assigned to Sam Evans'"
      )
      expect(
        document.querySelector('[data-testid="no-consultations"]')
      ).toHaveTextContent('There are no consultations to display.')

      expect(
        getByRole(document, 'radio', { name: 'Assigned to someone else' })
      ).toBeChecked()
      expect(
        getByRole(document, 'checkbox', { name: 'Sam Evans' })
      ).toBeChecked()
      expect(
        getByRole(document, 'checkbox', { name: 'Application notification' })
      ).toBeChecked()
      expect(
        getByRole(document, 'checkbox', { name: 'Closes in the next 7 days' })
      ).toBeChecked()
      expect(document.querySelector('details')).toHaveAttribute('open')
      expect(
        document.querySelector('[data-module="moj-filter"]')
      ).toHaveAttribute('data-start-hidden', 'false')

      const selected = document.querySelector('.moj-filter__selected')
      expect(
        [...selected.querySelectorAll('h3')].map((h) => h.textContent.trim())
      ).toEqual(['Assigned to', 'Type', 'Closing date', 'Marine plan areas'])

      const tags = [...selected.querySelectorAll('.moj-filter__tag')]
      expect(
        tags.map((tag) =>
          tag.textContent.replace('Remove this filter', '').trim()
        )
      ).toEqual([
        'Sam Evans',
        'Application notification',
        'Closes in the next 7 days',
        'South Inshore'
      ])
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

    test('Clear filters removes the saved filters and keeps the sort', async () => {
      const { cookie } = await applyAndLoad(
        { type: ['REQUEST_FOR_ADVICE'] },
        backendResponse()
      )

      const clearResponse = await getWithCookie(
        cookie,
        `${routes.CONSULTATIONS}?sort=reference&order=desc&clear=true`
      )
      expect(clearResponse.statusCode).toBe(statusCodes.redirect)
      expect(clearResponse.headers.location).toBe(
        '/consultations?sort=reference&order=desc'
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
      expect(caption(document)).toBe(
        "1 result found in 'Unassigned consultations'"
      )
      expect(
        document.querySelector('#app-consultation-results tbody tr')
      ).not.toBeNull()
      const tag = document.querySelector(
        '.moj-filter__selected .moj-filter__tag'
      )
      expect(tag).toHaveAttribute('data-field', 'show')
      expect(tag).toHaveAttribute('data-value', 'unassigned')
      expect(document.getElementById('app-filter-options')).not.toBeNull()
    })

    test('an invalid filter redirects without JS', async () => {
      const response = await postFilters({ show: 'everyone' })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(routes.CONSULTATIONS)
    })

    test('an invalid filter returns 400 with JS', async () => {
      const response = await postFilters(
        { type: 'OTHER' },
        { 'x-requested-with': 'XMLHttpRequest' }
      )

      expect(response.statusCode).toBe(statusCodes.badRequest)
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
        backendResponse({ assignees: [ALEX, SAM], appliedFilters: filters })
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
