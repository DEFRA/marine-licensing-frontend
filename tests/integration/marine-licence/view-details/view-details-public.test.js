import { getByRole, getByText, queryByRole } from '@testing-library/dom'
import { marineLicenceRoutes } from '~/src/server/common/constants/routes.js'
import {
  mockMarineLicence,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'
import { authenticatedGetRequest } from '~/src/server/common/helpers/authenticated-requests.js'
import {
  mockSubmittedMarineLicenceApplication,
  mockSubmittedMarineLicenceWithLinkedDocument
} from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  expectedExternalActivityCards,
  expectedWaterFrameworkDirectiveCard
} from './fixtures.js'
import { validateWaterFrameworkDirective } from '#tests/integration/shared/summary-card-validators.js'
import { getCardRow } from './utils.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')

const urlReference =
  mockSubmittedMarineLicenceApplication.applicationReference.replaceAll(
    '/',
    '-'
  )
const publicUrl = `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${urlReference}`

describe('Marine Licence View Details', () => {
  const getServer = setupTestServer()
  let document

  const loadViewDetailsPage = async (
    server,
    marineLicence = mockSubmittedMarineLicenceApplication
  ) => {
    vi.mocked(authenticatedGetRequest).mockReset()
    mockMarineLicence(marineLicence)
    return loadPage({
      requestUrl: publicUrl,
      server
    })
  }

  beforeEach(async () => {
    document = await loadViewDetailsPage(getServer())
  })

  test('shows the comment panel with the consultation closing date', async () => {
    const openDocument = await loadViewDetailsPage(getServer(), {
      ...mockSubmittedMarineLicenceApplication,
      closingDate: '2099-01-31T00:00:00.000Z'
    })

    expect(
      getByText(
        openDocument,
        'You can comment on this application until the consultation closes on 31 January 2099'
      )
    ).toBeInTheDocument()
    expect(
      getByRole(openDocument, 'link', { name: 'Comment on this application' })
    ).toHaveAttribute('href', `/marine-licence/comment/${urlReference}`)
  })

  test('hides the comment panel when the consultation has closed', async () => {
    const closedDocument = await loadViewDetailsPage(getServer(), {
      ...mockSubmittedMarineLicenceApplication,
      closingDate: '2020-01-01T00:00:00.000Z'
    })

    expect(
      queryByRole(closedDocument, 'link', {
        name: 'Comment on this application'
      })
    ).not.toBeInTheDocument()
  })

  test('renders the page in public view', async () => {
    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      mockSubmittedMarineLicenceApplication.projectName
    )
  })

  test('renders Application name as the first row of the project details card', () => {
    const card = document.querySelector('#project-details-card')
    const firstRow = card.querySelector('.govuk-summary-list__row')

    expect(
      firstRow.querySelector('.govuk-summary-list__key').textContent.trim()
    ).toBe('Application name')
    expect(
      firstRow.querySelector('.govuk-summary-list__value').textContent.trim()
    ).toBe(mockSubmittedMarineLicenceApplication.projectName)
  })

  test('renders who the marine licence is for in the application overview', () => {
    const card = document.querySelector('#application-overview-card')
    const row = getCardRow(card, 'Who the marine licence is for')

    expect(
      row.querySelector('.govuk-summary-list__value').textContent.trim()
    ).toBe(mockSubmittedMarineLicenceApplication.whoMarineLicenceIsFor)
  })

  describe('site details', () => {
    test('renders the site location card', () => {
      expect(document.querySelector('#site-location-card')).not.toBeNull()
    })

    test('renders a site card for each site', () => {
      const siteCount = mockSubmittedMarineLicenceApplication.siteDetails.length
      for (let i = 1; i <= siteCount; i++) {
        expect(document.querySelector(`#site-details-${i}`)).not.toBeNull()
      }
    })

    test('does not render the internal-user-only site-details-card', () => {
      expect(document.querySelector('#site-details-card')).toBeNull()
    })
  })

  describe('hidden cards', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('does not render the fee estimate card', () => {
      expect(document.querySelector('#fee-estimate-card')).toBeNull()
    })

    test('does not render the invoicing card', () => {
      expect(document.querySelector('#invoicing-card')).toBeNull()
    })

    test('does not render the public register card', () => {
      expect(document.querySelector('#public-register-card')).toBeNull()
    })
  })

  describe('water framework directive card', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders the water framework directive card', () => {
      validateWaterFrameworkDirective(
        document,
        expectedWaterFrameworkDirectiveCard
      )
    })

    test('does not render a Change link', () => {
      const card = document.querySelector('#water-framework-directive-card')
      const changeLink = card.querySelector('.govuk-summary-card__actions a')

      expect(changeLink).toBeNull()
    })
  })

  describe('marine plan policies card', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(
        getServer(),
        mockSubmittedMarineLicenceWithLinkedDocument
      )
    })

    test('renders the marine plan policies card with the correct title', () => {
      const card = document.querySelector(
        '#marine-plan-policies-card-cross-cutting'
      )
      expect(card).not.toBeNull()
      expect(
        card.querySelector('.govuk-summary-card__title').textContent.trim()
      ).toBe('Marine plan policies – Cross-cutting')
    })

    test('renders the policy code, wording and consideration without supporting documents', () => {
      const card = document.querySelector(
        '#marine-plan-policies-card-cross-cutting'
      )
      expect(card.textContent).toContain('S-CC-1')
      expect(card.textContent).toContain('First policy wording.')
      expect(card.textContent).toContain('My first consideration.')
      expect(card.textContent).toContain(`Applicant's consideration`)
      expect(card.textContent).not.toContain('Supporting documents')
      expect(card.textContent).not.toContain('ecological-assessment.docx')
    })

    test('does not render a Change link for any row', () => {
      const card = document.querySelector(
        '#marine-plan-policies-card-cross-cutting'
      )
      expect(
        card.querySelectorAll('.govuk-summary-list__actions a')
      ).toHaveLength(0)
      expect(card.querySelector('.govuk-summary-card__actions a')).toBeNull()
    })
  })

  describe('site activity details', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders a activity card for each site and activity', () => {
      const siteDetails = mockSubmittedMarineLicenceApplication.siteDetails

      let siteCount = 1
      for (const site of siteDetails) {
        const activityCount = site.activityDetails.length
        for (let a = 1; a <= activityCount; a++) {
          expect(
            document.querySelector(
              `#activity-details-site-${siteCount}-activity-${a}`
            )
          ).not.toBeNull()

          const card = document.querySelector(
            `#activity-details-site-${siteCount}-activity-${a}`
          )

          const rows = card.querySelectorAll('.govuk-summary-list__row')

          const activityIndex = a - 1

          expect(
            rows[0].querySelector('.govuk-summary-list__key').textContent.trim()
          ).toBe(expectedExternalActivityCards[activityIndex].rows[0].key)

          expect(
            rows[0]
              .querySelector('.govuk-summary-list__value')
              .textContent.trim()
          ).toBe(expectedExternalActivityCards[activityIndex].rows[0].value)

          expect(
            rows[1].querySelector('.govuk-summary-list__key').textContent.trim()
          ).toBe(expectedExternalActivityCards[activityIndex].rows[1].key)

          expect(
            rows[1]
              .querySelector('.govuk-summary-list__value')
              .textContent.trim()
          ).toBe(expectedExternalActivityCards[activityIndex].rows[1].value)
        }
        siteCount++
      }
    })
  })

  test('does not render any supporting document cards', () => {
    expect(document.querySelector('#document-card-1')).toBeNull()
  })
})
