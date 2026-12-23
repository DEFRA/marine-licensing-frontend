// @vitest-environment jsdom
import { vi } from 'vitest'
import { getByRole, getByTestId, within } from '@testing-library/dom'
import { toHaveNoViolations } from 'vitest-axe/matchers'
import { runAxeChecks } from '~/.vite/axe-helper.js'
import { apiRoutes, routes } from '~/src/server/common/constants/routes.js'
import { setupTestServer } from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'
import { createMockConsultation } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  consulteeSession,
  employeeSession
} from '~/tests/integration/shared/session-fixtures.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import { makeGetRequest } from '~/src/server/test-helpers/server-requests.js'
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

const consultations = [
  createMockConsultation('10012', {
    projectName: 'Salcombe visitor pontoon replacement',
    consultationType: 'APPLICATION_NOTIFICATION',
    consultationStatus: 'NO_RESPONSE_NEEDED',
    closingDate: '2026-11-17T00:00:00.000Z'
  }),
  createMockConsultation('09987', {
    projectName: 'Sidmouth beach recharge',
    consultationStatus: 'RESPONDED',
    closingDate: '2026-11-21T00:00:00.000Z',
    assignedTo: SAM.contactId
  })
]

const backendResponse = (overrides = {}) => ({
  consultations,
  openCount: 8,
  closedCount: consultations.length,
  assignees: [],
  appliedFilters: {},
  ...overrides
})

describe('Closed consultations', () => {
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
                ? { [SAM.contactId]: SAM.name }
                : {}
          }
        })
    )
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const loadClosedPage = (value, query = '') => {
    vi.mocked(authenticatedPostRequest).mockResolvedValue({
      payload: { message: 'success', value }
    })
    return loadPage({
      requestUrl: `${routes.CONSULTATIONS_CLOSED}${query}`,
      server: getServer()
    })
  }

  const cells = (document, reference) =>
    [...document.querySelectorAll('tbody tr')]
      .find((row) => row.textContent.includes(reference))
      .querySelectorAll('td')

  test('asks the backend for the closed view', async () => {
    await loadClosedPage(backendResponse())

    expect(authenticatedPostRequest).toHaveBeenCalledWith(
      expect.anything(),
      apiRoutes.GET_CONSULTATIONS,
      { view: 'closed' }
    )
  })

  test('shows both counts, with Closed current and Open linking to the open dashboard', async () => {
    const document = await loadClosedPage(backendResponse())

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Consultations'
    )
    const subNav = document.querySelector('.moj-sub-navigation')
    const openLink = within(subNav).getByRole('link', { name: 'Open (8)' })
    expect(openLink).toHaveAttribute('href', routes.CONSULTATIONS)
    expect(openLink).not.toHaveAttribute('aria-current')
    expect(
      within(subNav).getByRole('link', { name: 'Closed (2)' })
    ).toHaveAttribute('aria-current', 'page')
  })

  test('shows the same columns as the open dashboard', async () => {
    const document = await loadClosedPage(backendResponse())

    expect(
      [...document.querySelectorAll('thead th')].map((th) =>
        th.textContent.trim()
      )
    ).toEqual([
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
    expect(getByTestId(document, 'results-caption')).toHaveTextContent(
      "2 results found in 'All"
    )
  })

  test('shows Responded or For information, and never the countdown', async () => {
    const document = await loadClosedPage(backendResponse())

    const forInformation = cells(document, 'MLA/2026/10012')
    expect(forInformation[5]).toHaveTextContent('For information')
    expect(forInformation[6]).toHaveTextContent('17 Nov 2026')
    expect(forInformation[8]).toHaveTextContent('-')

    const responded = cells(document, 'MLA/2026/09987')
    expect(responded[5]).toHaveTextContent('Responded')
    expect(responded[6].textContent.trim()).toBe('21 Nov 2026')
    expect(responded[8]).toHaveTextContent(SAM.name)
    expect(document.querySelector('.app-contextual-date')).toBeNull()
  })

  test('sorts by closing date ascending by default, with sort links on the closed dashboard', async () => {
    const document = await loadClosedPage(backendResponse())
    const headers = document.querySelectorAll('thead th')

    expect(headers[6]).toHaveAttribute('aria-sort', 'ascending')
    expect(within(headers[6]).getByRole('link')).toHaveAttribute(
      'href',
      '/consultations/closed?sort=closingDate&order=desc'
    )
    expect(
      [...document.querySelectorAll('tbody tr')].map((row) =>
        row.querySelectorAll('td')[2].textContent.trim()
      )
    ).toEqual(['MLA/2026/10012', 'MLA/2026/09987'])
  })

  test('has a checkbox per row, select all, and an Assign button for the closed view', async () => {
    const document = await loadClosedPage(backendResponse())

    expect(
      document.querySelector('table[data-module="moj-multi-select"]')
    ).not.toBeNull()
    expect(
      document.querySelectorAll('tbody input[name="consultationIds"]')
    ).toHaveLength(2)

    const form = document.getElementById('app-assign-consultations-form')
    expect(form).toHaveAttribute(
      'action',
      '/marine-licence/assign-consultation'
    )
    expect(
      form.querySelector('input[name="consultationView"]')
    ).toHaveAttribute('value', 'closed')
    expect(getByRole(document, 'button', { name: 'Assign' })).toHaveAttribute(
      'form',
      'app-assign-consultations-form'
    )
  })

  test('has no filter panel', async () => {
    const document = await loadClosedPage(backendResponse())

    expect(document.querySelector('[data-module="moj-filter"]')).toBeNull()
  })

  test('redirects users who are not consultees', async () => {
    vi.mocked(getUserSession).mockResolvedValue(employeeSession)

    const response = await makeGetRequest({
      url: routes.CONSULTATIONS_CLOSED,
      server: getServer()
    })

    expect(response.statusCode).toBe(statusCodes.redirect)
    expect(response.headers.location).toBe(routes.SERVICE_HOME)
  })

  test('has no axe violations', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      ...consulteeSession,
      shouldShowOrgOrUserName: false
    })
    const document = await loadClosedPage(backendResponse())

    await runAxeChecks(document.documentElement)
  })
})
