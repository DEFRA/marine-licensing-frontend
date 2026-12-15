import { vi } from 'vitest'
import { getByRole, within } from '@testing-library/dom'
import {
  marineLicenceConsultationDetailsRoutes,
  routes
} from '~/src/server/common/constants/routes.js'
import {
  mockMarineLicence,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'
import {
  createMockConsultation,
  mockConsultations
} from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  consulteeSession,
  employeeSession
} from '~/tests/integration/shared/session-fixtures.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import {
  makeGetRequest,
  makePostRequest
} from '~/src/server/test-helpers/server-requests.js'
import { JSDOM } from 'jsdom'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'

vi.mock('~/src/server/common/plugins/auth/utils.js')

const NOW = new Date('2026-11-20T10:00:00.000Z')

const consultations = [
  createMockConsultation('10024'),
  createMockConsultation('10029', {
    marinePlanAreas: ['South West inshore', 'South inshore'],
    consultationStartDate: '2026-11-07T09:00:00.000Z',
    closingDate: '2026-11-21T00:00:00.000Z'
  }),
  createMockConsultation('10027', {
    consultationType: 'APPLICATION_NOTIFICATION',
    consultationStatus: 'NO_RESPONSE_NEEDED',
    consultationStartDate: '2026-11-08T09:00:00.000Z',
    closingDate: '2026-11-22T00:00:00.000Z'
  }),
  createMockConsultation('10031', {
    consultationStartDate: '2026-11-09T09:00:00.000Z',
    closingDate: '2026-11-23T00:00:00.000Z'
  }),
  createMockConsultation('10041', {
    consultationStartDate: '2026-11-16T09:00:00.000Z',
    closingDate: '2026-11-30T00:00:00.000Z'
  }),
  createMockConsultation('10050', { closingDate: null }),
  createMockConsultation('10001', {
    consultationStartDate: '2026-11-05T09:00:00.000Z',
    closingDate: '2026-11-19T00:00:00.000Z'
  }),
  createMockConsultation('10002', { consultationStatus: 'RESPONDED' })
]

describe('Consultations', () => {
  const getServer = setupTestServer()

  beforeEach(() => {
    vi.mocked(getUserSession).mockResolvedValue(consulteeSession)
  })

  const loadConsultationsPage = (query = '') =>
    loadPage({
      requestUrl: `${routes.CONSULTATIONS}${query}`,
      server: getServer()
    })

  test('page heading', async () => {
    mockMarineLicence({ consultations: mockConsultations })

    const document = await loadConsultationsPage()

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Consultations'
    )
  })

  test('redirects users who are not consultees', async () => {
    vi.mocked(getUserSession).mockResolvedValue(employeeSession)
    mockMarineLicence({ consultations: mockConsultations })

    const response = await makeGetRequest({
      url: routes.CONSULTATIONS,
      server: getServer()
    })

    expect(response.statusCode).toBe(statusCodes.redirect)
    expect(response.headers.location).toBe(routes.SERVICE_HOME)
  })

  describe('Open consultations', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    const loadOpenConsultations = (items, query) => {
      mockMarineLicence({ consultations: items })
      return loadConsultationsPage(query)
    }

    const rowReferences = (document) =>
      [...document.querySelectorAll('tbody tr')].map((row) =>
        row.querySelectorAll('td')[2].textContent.trim()
      )

    test('shows only open consultations, by closing date, with the count in the sub-navigation', async () => {
      const document = await loadOpenConsultations(consultations)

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

    test('renders the column headers and cell markup', async () => {
      const document = await loadOpenConsultations(consultations)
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
      const document = await loadOpenConsultations(consultations)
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
      const document = await loadOpenConsultations(
        consultations,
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
      const document = await loadOpenConsultations(consultations)
      const pane = document.querySelector('.moj-scrollable-pane')

      expect(pane).toHaveAttribute('role', 'region')
      expect(pane).toHaveAttribute('tabindex', '0')
      expect(pane).toHaveAttribute('aria-label', 'Open consultations')
      expect(pane.querySelector('table')).not.toBeNull()
    })

    test('posts the selected consultations to the assign page', async () => {
      const document = await loadOpenConsultations(consultations)
      const form = document.querySelector(
        `form[action="${marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN}"]`
      )

      expect(within(form).getByRole('button', { name: 'Assign' })).toHaveClass(
        'govuk-button--secondary'
      )
      expect(
        within(form).getByRole('checkbox', { name: 'Select Project 10024' })
      ).toHaveAttribute('value', 'id-10024')
      expect(form.querySelector('table')).toHaveAttribute(
        'data-module',
        'moj-multi-select'
      )
    })

    test('shows an error when assign is clicked without a selection', async () => {
      mockMarineLicence({ consultations })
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
      mockMarineLicence({ consultations })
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

    test('shows the success banner after unassigning consultations', async () => {
      mockMarineLicence({ consultations })
      const unassignResponse = await makePostRequest({
        url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_UNASSIGN,
        server: getServer(),
        formData: { consultationIds: ['id-10024', 'id-10029'] }
      })

      const page = await makeGetRequest({
        url: routes.CONSULTATIONS,
        server: getServer(),
        headers: {
          cookie: unassignResponse.headers['set-cookie'][0].split(';')[0]
        }
      })
      const { document } = new JSDOM(page.result).window

      expect(
        document.querySelector('.govuk-notification-banner__heading')
      ).toHaveTextContent('2 consultations have been unassigned')
    })

    test('shows an empty state when there are no open consultations', async () => {
      const document = await loadOpenConsultations([
        createMockConsultation('10002', { consultationStatus: 'RESPONDED' })
      ])

      expect(document.querySelector('table')).toBeNull()
      expect(
        document.querySelector('[data-testid="no-open-consultations"]')
      ).toHaveTextContent('There are no open consultations.')
      expect(
        within(document.querySelector('.moj-sub-navigation')).getByRole(
          'link',
          {
            name: 'Open (0)'
          }
        )
      ).toBeInTheDocument()
    })
  })
})
