import { getByRole, within } from '@testing-library/dom'
import { marineLicenceRoutes } from '~/src/server/common/constants/routes.js'
import {
  mockMarineLicence,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'
import {
  makeGetRequest,
  makePostRequest
} from '~/src/server/test-helpers/server-requests.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import {
  mockFileUploadMarineLicence,
  mockManualCoordinatesMarineLicence,
  mockCircularMarineLicence,
  mockPolygonMarineLicence,
  withReadyToSend
} from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'
import * as marineLicenceService from '~/src/services/marine-licence-service/index.js'
import { validateWaterFrameworkDirective } from '~/tests/integration/shared/summary-card-validators.js'
import {
  getPublicRegisterCardRows,
  publicRegisterCardScenarios
} from '~/tests/integration/shared/public-register-card-scenarios.js'
import {
  NAUTICAL_MILE_HEADING,
  EXCLUDED_ACTIVITIES_HEADING,
  FILE_UPLOAD_HEADING
} from '~/src/server/common/helpers/marine-licence/water-framework-directive/water-framework-review-data.js'
import { mockLinkedMarinePlanPolicyDocument } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'

vi.mock('~/src/services/marine-licence-service/index.js')

const expectedWfdContent = {
  waterFrameworkDirective: {
    [NAUTICAL_MILE_HEADING]: 'Yes',
    [EXCLUDED_ACTIVITIES_HEADING]: 'No',
    [FILE_UPLOAD_HEADING]: 'test-upload-id'
  }
}

describe('Marine Licence Check Your Answers - site and activity cards', () => {
  const getServer = setupTestServer()

  const loadCyaPage = async (marineLicence) => {
    mockMarineLicence(marineLicence)
    vi.mocked(marineLicenceService.getMarineLicenceService).mockReturnValue({
      getMarineLicenceById: vi
        .fn()
        .mockResolvedValue(withReadyToSend(marineLicence))
    })
    return loadPage({
      requestUrl: marineLicenceRoutes.MARINE_LICENCE_CHECK_YOUR_ANSWERS,
      server: getServer()
    })
  }

  describe('file-upload licence', () => {
    let document

    beforeEach(async () => {
      document = await loadCyaPage(mockFileUploadMarineLicence)
    })

    test('renders the page heading', () => {
      expect(
        getByRole(document, 'heading', {
          level: 2,
          name: 'Check your answers before sending your information'
        })
      ).toBeInTheDocument()
    })

    test('renders "Providing the site location" card with File upload method', () => {
      expect(
        getByRole(document, 'heading', {
          level: 2,
          name: 'Providing the site location'
        })
      ).toBeInTheDocument()

      const card = document.querySelector('#site-location-card')
      expect(card).toBeTruthy()
      expect(card.textContent).toContain('Method of providing site location')
      expect(card.textContent).toContain('File upload')
    })

    test('renders a Site 1 card with a Change link', () => {
      expect(
        getByRole(document, 'heading', { level: 2, name: 'Site 1' })
      ).toBeInTheDocument()

      const siteCard = document.querySelector('#site-details-1')
      expect(siteCard).toBeTruthy()
      const changeLink = siteCard.querySelector(
        '.govuk-summary-card__actions a'
      )
      expect(changeLink).toBeTruthy()
      expect(changeLink.textContent).toContain('Change')
      expect(changeLink.getAttribute('href')).toContain(
        '?from=check-your-answers'
      )
    })

    test('renders the water framework directive card with a Change link', () => {
      const wfdCard = document.querySelector('#water-framework-directive-card')
      expect(wfdCard).toBeTruthy()

      const changeLink = wfdCard.querySelector('.govuk-summary-card__actions a')
      expect(changeLink).toBeTruthy()
      expect(changeLink.textContent).toContain('Change')
      expect(changeLink.getAttribute('href')).toBe(
        `${marineLicenceRoutes.MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_REVIEW_YOUR_ANSWERS}?from=check-your-answers`
      )
    })

    test('renders the invoicing card with a Change link', () => {
      const invoicingCard = document.querySelector('#invoicing-card')
      expect(invoicingCard).toBeTruthy()

      const changeLink = invoicingCard.querySelector(
        '.govuk-summary-card__actions a'
      )
      expect(changeLink).toBeTruthy()
      expect(changeLink.textContent).toContain('Change')
      expect(changeLink.getAttribute('href')).toBe(
        `${marineLicenceRoutes.MARINE_LICENCE_CHECK_INVOICING_DETAILS}?from=check-your-answers`
      )
    })

    test('renders the public register card with a Change link', () => {
      const card = document.querySelector('#public-register-card')
      expect(card).toBeTruthy()

      const changeLink = card.querySelector('.govuk-summary-card__actions a')
      expect(changeLink).toBeTruthy()
      expect(changeLink.textContent).toContain('Change')
      expect(changeLink.getAttribute('href')).toBe(
        `${marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER}?from=check-your-answers`
      )
    })

    test('renders harbour authority details with a Change link', () => {
      const card = document.querySelector('#other-permissions-card')
      expect(card).toBeTruthy()
      expect(card.textContent).toContain('Located in a harbour authority area')
      expect(card.textContent).toContain(
        mockFileUploadMarineLicence.harbourAuthority.details
      )

      const changeLink = card.querySelector(
        'a[href*="/marine-licence/harbour-authority"]'
      )
      expect(changeLink).toBeTruthy()
      expect(changeLink.getAttribute('href')).toBe(
        '/marine-licence/harbour-authority?from=check-your-answers'
      )
    })

    test('renders activity card with card-level Change link and no row-level actions', () => {
      const activityCards = document.querySelectorAll(
        '[id^="activity-details-site-1-activity-"]'
      )
      expect(activityCards.length).toBeGreaterThan(0)

      const activityCard = activityCards[0]
      const cardChangeLink = activityCard.querySelector(
        '.govuk-summary-card__actions a'
      )
      expect(cardChangeLink).toBeTruthy()
      expect(cardChangeLink.textContent).toContain('Change')
      expect(
        activityCard.querySelectorAll('.govuk-summary-list__actions')
      ).toHaveLength(0)
      validateWaterFrameworkDirective(document, expectedWfdContent)
    })
  })

  describe('public register card', () => {
    test.each(publicRegisterCardScenarios)(
      'renders the withholding answers when $name',
      async ({ publicRegister, expectedRows }) => {
        const document = await loadCyaPage({
          ...mockFileUploadMarineLicence,
          publicRegister
        })

        expect(getPublicRegisterCardRows(document)).toEqual(expectedRows)
      }
    )

    test('Change link goes to the review withholding answers page when withholding', async () => {
      const document = await loadCyaPage({
        ...mockFileUploadMarineLicence,
        publicRegister: {
          withholdConsent: 'yes',
          withholdReason: 'commercialConfidentiality',
          reason: 'Trestle method'
        }
      })

      expect(
        document
          .querySelector('#public-register-card .govuk-summary-card__actions a')
          .getAttribute('href')
      ).toBe(
        `${marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_CHECK_ANSWERS}?from=check-your-answers`
      )
    })
  })

  describe('manual-coordinates licence', () => {
    let document

    beforeEach(async () => {
      document = await loadCyaPage(mockManualCoordinatesMarineLicence)
    })

    test('renders "Providing the site location" card with manual entry method', () => {
      const card = document.querySelector('#site-location-card')
      expect(card).toBeTruthy()
      expect(card.textContent).toContain(
        'Enter the coordinates of the site manually'
      )
    })

    test('renders a Site 1 card', () => {
      expect(
        getByRole(document, 'heading', { level: 2, name: 'Site 1' })
      ).toBeInTheDocument()
      validateWaterFrameworkDirective(document, expectedWfdContent)
    })
  })

  describe('circular-coordinates licence', () => {
    let document

    beforeEach(async () => {
      document = await loadCyaPage(mockCircularMarineLicence)
    })

    test('renders a Site 1 card with circular coordinate rows', () => {
      expect(
        getByRole(document, 'heading', { level: 2, name: 'Site 1' })
      ).toBeInTheDocument()

      const siteCard = document.querySelector('#site-details-1')
      expect(siteCard).toBeTruthy()
      expect(siteCard.textContent).toContain(
        'Single or multiple sets of coordinates'
      )
      expect(siteCard.textContent).toContain('100 metres')
      validateWaterFrameworkDirective(document, expectedWfdContent)
    })
  })

  describe('polygon-coordinates licence', () => {
    let document

    beforeEach(async () => {
      document = await loadCyaPage(mockPolygonMarineLicence)
    })

    test('renders a Site 1 card with polygon coordinate rows', () => {
      expect(
        getByRole(document, 'heading', { level: 2, name: 'Site 1' })
      ).toBeInTheDocument()

      const siteCard = document.querySelector('#site-details-1')
      expect(siteCard).toBeTruthy()
      expect(siteCard.textContent).toContain(
        'Single or multiple sets of coordinates'
      )
      expect(siteCard.textContent).toContain('55.123456, 55.123456')
      validateWaterFrameworkDirective(document, expectedWfdContent)
    })
  })

  describe('licence that is not ready to send', () => {
    test('redirects to the task list when the licence has no sites', async () => {
      const marineLicence = {
        ...mockFileUploadMarineLicence,
        siteDetails: []
      }
      mockMarineLicence(marineLicence)
      vi.mocked(marineLicenceService.getMarineLicenceService).mockReturnValue({
        getMarineLicenceById: vi.fn().mockResolvedValue({
          ...withReadyToSend(marineLicence),
          taskList: {
            ...withReadyToSend(marineLicence).taskList,
            siteDetails: 'INCOMPLETE'
          },
          siteDetailsDataComplete: false
        })
      })

      const response = await makeGetRequest({
        server: getServer(),
        url: marineLicenceRoutes.MARINE_LICENCE_CHECK_YOUR_ANSWERS
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(
        marineLicenceRoutes.MARINE_LICENCE_TASK_LIST
      )
    })

    test('redirects to the task list on continue when the licence is not ready to send', async () => {
      const readyLicence = withReadyToSend(mockFileUploadMarineLicence)
      mockMarineLicence(mockFileUploadMarineLicence)
      vi.mocked(marineLicenceService.getMarineLicenceService).mockReturnValue({
        getMarineLicenceById: vi.fn().mockResolvedValue({
          ...readyLicence,
          taskList: { ...readyLicence.taskList, siteDetails: 'IN_PROGRESS' }
        })
      })

      const response = await makePostRequest({
        server: getServer(),
        url: marineLicenceRoutes.MARINE_LICENCE_CHECK_YOUR_ANSWERS,
        formData: {}
      })

      expect(response.statusCode).toBe(statusCodes.redirect)
      expect(response.headers.location).toBe(
        marineLicenceRoutes.MARINE_LICENCE_TASK_LIST
      )
    })
  })

  describe('fee estimate card', () => {
    let document

    beforeEach(async () => {
      document = await loadCyaPage(mockFileUploadMarineLicence)
    })

    test('renders the marine plan policies card with the correct content', () => {
      const card = document.querySelector('#fee-estimate-card')
      expect(card).toBeTruthy()
      expect(
        card.querySelector('.govuk-summary-card__title').textContent.trim()
      ).toBe('Fee estimate')

      const rows = card.querySelectorAll('.govuk-summary-list__row')
      expect(rows).toHaveLength(1)

      expect(
        rows[0].querySelector('.govuk-summary-list__key').textContent.trim()
      ).toBe('Maximum application fee estimate accepted')
      expect(card.textContent).toContain(
        '£1,400 (Does not include potential post-consent monitoring of up to £750)'
      )
    })
  })

  describe('marine plan policies card', () => {
    let document

    beforeEach(async () => {
      document = await loadCyaPage({
        ...mockFileUploadMarineLicence,
        marinePlanPolicySupportingDocuments: {
          ...mockFileUploadMarineLicence.marinePlanPolicySupportingDocuments,
          linkedDocuments: [mockLinkedMarinePlanPolicyDocument]
        }
      })
    })

    test('renders the marine plan policies card with the correct title', () => {
      const card = document.querySelector(
        '#marine-plan-policies-card-cross-cutting'
      )
      expect(card).toBeTruthy()
      expect(
        card.querySelector('.govuk-summary-card__title').textContent.trim()
      ).toBe('Marine plan policies – Cross-cutting')
    })

    test('renders rows sorted alphabetically by policy code with wording and consideration', () => {
      const card = document.querySelector(
        '#marine-plan-policies-card-cross-cutting'
      )
      const rows = card.querySelectorAll('.govuk-summary-list__row')
      expect(rows).toHaveLength(2)
      expect(
        rows[0].querySelector('.govuk-summary-list__key').textContent.trim()
      ).toBe('South Climate change 1 (S-CC-1)')
      expect(card.textContent).toContain('First policy wording.')
      expect(card.textContent).toContain('Policy information')
      expect(card.textContent).toContain('Your consideration')
      expect(card.textContent).toContain('My first consideration.')
      expect(card.textContent).toContain('Supporting documents')

      const list = within(card).getByRole('list')
      const listItems = within(list).queryByRole('listitem')
      expect(listItems.textContent).toBe(
        `${mockLinkedMarinePlanPolicyDocument.uploadedFile.filename} - Page 1`
      )

      expect(card.textContent).toContain('Supporting documents')
    })

    test('renders a Change link for each policy row', () => {
      const card = document.querySelector(
        '#marine-plan-policies-card-cross-cutting'
      )
      const changeLinks = card.querySelectorAll(
        '.govuk-summary-list__actions a'
      )
      expect(changeLinks).toHaveLength(2)

      const firstPolicyChangeLink = [...changeLinks].find(
        (link) =>
          link.getAttribute('href') ===
          '/marine-licence/marine-plan-policy/S-CC-1'
      )
      expect(firstPolicyChangeLink).toBeTruthy()
      expect(firstPolicyChangeLink.textContent).toContain('Change')
    })

    test('renders a supporting document card after the marine plan policies', () => {
      const card = document.querySelector('#document-card-1')
      expect(card).toBeTruthy()
      expect(
        card.querySelector('.govuk-summary-card__title').textContent.trim()
      ).toBe(
        `Supporting document - ${mockLinkedMarinePlanPolicyDocument.uploadedFile.filename}`
      )
      expect(card.textContent).toContain('Ecological Assessment')
      expect(card.textContent).toContain(
        'South Climate change 1 (S-CC-1) - Page 1'
      )

      const links = card.querySelectorAll('a')
      expect(links).toHaveLength(1)
      expect(links[0].closest('.govuk-summary-card__actions')).toBeTruthy()
      expect(links[0].textContent).toContain('Change')
      expect(links[0].getAttribute('href')).toBe(
        marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENTS_REVIEW
      )

      const cardIds = [...document.querySelectorAll('.govuk-summary-card')].map(
        (el) => el.id
      )
      expect(cardIds.indexOf('document-card-1')).toBe(
        cardIds.indexOf('marine-plan-policies-card-cross-cutting') + 1
      )
    })
  })
})
