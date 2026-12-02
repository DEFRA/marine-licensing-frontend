// @vitest-environment jsdom
import { vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { toHaveNoViolations } from 'vitest-axe/matchers'
import { within } from '@testing-library/dom'
import { runAxeChecks } from '~/.vite/axe-helper.js'
import { routes } from '~/src/server/common/constants/routes.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { USER_ROLE_TYPES } from '~/src/server/common/constants/user-types.js'
import { makeGetRequest } from '~/src/server/test-helpers/server-requests.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import { postloginUserSession } from '~/src/server/common/helpers/defraid-login/session-cache.js'
import {
  mockMarineLicence,
  setupTestServer
} from '../shared/test-setup-helpers.js'
import { consulteeSession } from '../shared/session-fixtures.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/helpers/defraid-login/session-cache.js')
vi.mock('~/src/server/common/plugins/auth/utils.js', () => ({
  getUserSession: vi.fn()
}))

const NOW = new Date('2026-11-20T10:00:00.000Z')

const consultation = (ref, overrides = {}) => ({
  id: `id-${ref}`,
  projectName: `Project ${ref}`,
  applicationReference: `MLA/2026/${ref}`,
  marinePlanAreas: ['South inshore'],
  consultationType: 'REQUEST_FOR_ADVICE',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-11-06T09:00:00.000Z',
  duration: 14,
  ...overrides
})

const consultations = [
  consultation('10024'),
  consultation('10029', {
    marinePlanAreas: ['South West inshore', 'South inshore'],
    consultationStartDate: '2026-11-07T09:00:00.000Z'
  }),
  consultation('10027', {
    consultationType: 'APPLICATION_NOTIFICATION',
    consultationStatus: 'NO_RESPONSE_NEEDED',
    consultationStartDate: '2026-11-08T09:00:00.000Z'
  }),
  consultation('10031', { consultationStartDate: '2026-11-09T09:00:00.000Z' }),
  consultation('10041', { consultationStartDate: '2026-11-16T09:00:00.000Z' }),
  consultation('10050', { duration: undefined }),
  consultation('10001', { consultationStartDate: '2026-11-05T09:00:00.000Z' }),
  consultation('10002', { consultationStatus: 'RESPONDED' })
]

describe('Open consultations page', () => {
  const getServer = setupTestServer()

  beforeAll(() => {
    expect.extend(toHaveNoViolations)
  })

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    vi.mocked(postloginUserSession.get).mockResolvedValue('organisation')
    vi.mocked(getUserSession).mockResolvedValue(consulteeSession)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const loadPage = async (items, query = '') => {
    mockMarineLicence({ consultations: items })
    const response = await makeGetRequest({
      url: `${routes.CONSULTATIONS}${query}`,
      server: getServer(),
      auth: { credentials: { userRoleType: USER_ROLE_TYPES.CONSULTEE } }
    })
    expect(response.statusCode).toBe(statusCodes.ok)
    return new JSDOM(response.result).window.document
  }

  const rowReferences = (document) =>
    [...document.querySelectorAll('tbody tr')].map((row) =>
      row.querySelectorAll('td')[1].textContent.trim()
    )

  test('shows only open consultations, by closing date, with the count in the sub-navigation', async () => {
    const document = await loadPage(consultations)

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
      within(subNav).getByRole('link', { name: 'Open (6)' })
    ).toHaveAttribute('aria-current', 'page')
  })

  test('renders each column as in the prototype', async () => {
    const document = await loadPage(consultations)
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
    expect(today[5].querySelector('.app-contextual-date--red')).not.toBeNull()
    expect(today[5]).toHaveTextContent('20 Nov 2026Closes today')
    expect(today[6]).toHaveTextContent('6 Nov 2026')
    expect(today[7]).toHaveTextContent('-')

    const twoAreas = cells('MLA/2026/10029')
    expect(twoAreas[2].innerHTML).toBe('South inshore<br>South West inshore')
    expect(twoAreas[5]).toHaveTextContent('Closes tomorrow')

    const notification = cells('MLA/2026/10027')
    expect(notification[3]).toHaveTextContent('Application notification')
    expect(notification[4]).toHaveTextContent('For information')
    expect(notification[5].textContent.trim()).toBe('22 Nov 2026')
    expect(notification[5].querySelector('strong')).toBeNull()

    expect(cells('MLA/2026/10031')[5]).toHaveTextContent('Closes in 3 days')
    expect(
      cells('MLA/2026/10031')[5].querySelector('.app-contextual-date--orange')
    ).not.toBeNull()
    expect(cells('MLA/2026/10041')[5].textContent.trim()).toBe('30 Nov 2026')
    expect(cells('MLA/2026/10050')[5].textContent.trim()).toBe('-')
  })

  test('marks the default sort on Closing date and leaves Assigned to unsortable', async () => {
    const document = await loadPage(consultations)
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
    const document = await loadPage(consultations, '?sort=reference&order=desc')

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

  test('ignores an unknown sort column', async () => {
    const document = await loadPage(
      consultations,
      '?sort=assignedTo&order=desc'
    )

    expect(document.querySelectorAll('thead th')[5]).toHaveAttribute(
      'aria-sort',
      'ascending'
    )
  })

  test('wraps the table in a focusable, labelled scrollable pane', async () => {
    const document = await loadPage(consultations)
    const pane = document.querySelector('.moj-scrollable-pane')

    expect(pane).toHaveAttribute('role', 'region')
    expect(pane).toHaveAttribute('tabindex', '0')
    expect(pane).toHaveAttribute('aria-label', 'Open consultations')
    expect(pane.querySelector('table')).not.toBeNull()
  })

  test('shows an empty state when there are no open consultations', async () => {
    const document = await loadPage([
      consultation('10002', { consultationStatus: 'RESPONDED' })
    ])

    expect(document.querySelector('table')).toBeNull()
    expect(
      document.querySelector('[data-testid="no-open-consultations"]')
    ).toHaveTextContent('There are no open consultations.')
    expect(
      within(document.querySelector('.moj-sub-navigation')).getByRole('link', {
        name: 'Open (0)'
      })
    ).toBeInTheDocument()
  })

  test('has no accessibility violations with results', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      ...consulteeSession,
      shouldShowOrgOrUserName: false
    })
    const document = await loadPage(consultations)
    await runAxeChecks(document.documentElement)
  })

  test('has no accessibility violations when empty', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      ...consulteeSession,
      shouldShowOrgOrUserName: false
    })
    const document = await loadPage([])
    await runAxeChecks(document.documentElement)
  })
})
