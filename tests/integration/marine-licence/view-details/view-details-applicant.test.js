import { vi } from 'vitest'
import { getByRole, queryByRole, queryByText } from '@testing-library/dom'
import {
  marineLicenceRoutes,
  routes
} from '~/src/server/common/constants/routes.js'
import {
  mockMarineLicence,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'
import {
  mockSubmittedMarineLicenceApplication,
  mockTransferredMarineLicenceApplication,
  mockRejectedMarineLicenceApplication,
  mockMarineLicenceWithApplicationTask,
  mockApplicationTaskContactId,
  mockSubmittedMarineLicenceWithLinkedDocument
} from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'

vi.mock('~/src/server/common/plugins/auth/utils.js')
import {
  expectedProjectDetailsCard,
  expectedOtherPermissionsCard,
  expectedWaterFrameworkDirectiveCard,
  expectedInvocingCardIndividualUser,
  expectedInvocingCardOrgUser,
  expectedSubmittedApplicationDetailsCard,
  expectedTransferredApplicationDetailsCard,
  expectedRejectedApplicationDetailsCard,
  expectedFeeEstimateCard,
  expectedApplicantActivityCards
} from './fixtures.js'
import { expectReadOnlySupportingDocumentCard, getCardRow } from './utils.js'
import {
  getPublicRegisterCardRows,
  publicRegisterCardScenarios
} from '#tests/integration/shared/public-register-card-scenarios.js'
import {
  validateInvoicingCard,
  validateWaterFrameworkDirective
} from '#tests/integration/shared/summary-card-validators.js'

describe('Marine Licence View Details', () => {
  const getServer = setupTestServer()

  const loadViewDetailsPage = async (server, marineLicenceMock) => {
    const marineLicence =
      marineLicenceMock ?? mockSubmittedMarineLicenceApplication
    mockMarineLicence(marineLicence)
    return loadPage({
      requestUrl: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${marineLicence.id}`,
      server
    })
  }

  test('renders the project name as the page heading', async () => {
    const document = await loadViewDetailsPage(getServer())

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      mockSubmittedMarineLicenceApplication.projectName
    )
  })

  test('renders the application reference alone as the page caption', async () => {
    const document = await loadViewDetailsPage(getServer())

    expect(document.querySelector('.govuk-caption-l').textContent.trim()).toBe(
      mockSubmittedMarineLicenceApplication.applicationReference
    )
  })

  test('back link goes to dashboard for submitted applications', async () => {
    const document = await loadViewDetailsPage(getServer())

    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      routes.DASHBOARD
    )
  })

  test('back link goes to application transferred page for transferred applications', async () => {
    const document = await loadViewDetailsPage(
      getServer(),
      mockTransferredMarineLicenceApplication
    )

    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      `${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_TRANSFERRED}/${mockTransferredMarineLicenceApplication.id}`
    )
  })

  test('back link goes to application rejected page for rejected applications', async () => {
    const document = await loadViewDetailsPage(
      getServer(),
      mockRejectedMarineLicenceApplication
    )

    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      `${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_REJECTED}/${mockRejectedMarineLicenceApplication.id}`
    )
  })

  describe('application details card (submitted)', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders for submitted applications', async () => {
      expect(
        document.querySelector('#application-overview-card')
      ).toBeInTheDocument()
    })

    test.each(expectedSubmittedApplicationDetailsCard.rows)(
      'renders "$key" row with correct value',
      ({ key, value }) => {
        const card = document.querySelector('#application-overview-card')
        const row = getCardRow(card, key)

        expect(row).toBeTruthy()
        expect(
          row.querySelector('.govuk-summary-list__value').textContent.trim()
        ).toBe(value)
      }
    )
  })

  describe('application details card (transferred)', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(
        getServer(),
        mockTransferredMarineLicenceApplication
      )
    })

    test('renders for transferred applications', async () => {
      expect(
        document.querySelector('#application-overview-card')
      ).toBeInTheDocument()
    })

    test.each(expectedTransferredApplicationDetailsCard.rows)(
      'renders "$key" row with correct value',
      ({ key, value }) => {
        const card = document.querySelector('#application-overview-card')
        const row = getCardRow(card, key)

        expect(row).toBeTruthy()
        expect(
          row.querySelector('.govuk-summary-list__value').textContent.trim()
        ).toBe(value)
      }
    )
  })

  describe('application details card (rejected)', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(
        getServer(),
        mockRejectedMarineLicenceApplication
      )
    })

    test('renders for rejected applications', async () => {
      expect(
        document.querySelector('#application-overview-card')
      ).toBeInTheDocument()
    })

    test.each(expectedRejectedApplicationDetailsCard.rows)(
      'renders "$key" row with correct value',
      ({ key, value }) => {
        const card = document.querySelector('#application-overview-card')
        const row = getCardRow(card, key)

        expect(row).toBeTruthy()
        expect(
          row
            .querySelector('.govuk-summary-list__value')
            .textContent.replace(/\s+/g, ' ')
            .trim()
        ).toBe(value)
      }
    )
  })

  describe('Updates and tasks', () => {
    const asOwner = () =>
      vi.mocked(getUserSession).mockResolvedValue({
        contactId: mockApplicationTaskContactId
      })

    const ATTENTION_HEADING = 'Updates and tasks'

    test('renders an outstanding task as a red tag linking to the notification', async () => {
      asOwner()

      const document = await loadViewDetailsPage(
        getServer(),
        mockMarineLicenceWithApplicationTask
      )

      expect(
        getByRole(document, 'heading', { name: ATTENTION_HEADING })
      ).toBeInTheDocument()
      expect(
        getByRole(document, 'link', {
          name: 'Notification about withholding information'
        })
      ).toHaveAttribute(
        'href',
        `${marineLicenceRoutes.MARINE_LICENCE_WITHHOLDING_NOTIFICATION}/${mockMarineLicenceWithApplicationTask.id}`
      )

      expect(
        getByRole(document, 'link', {
          name: 'Display a site notice'
        })
      ).toHaveAttribute(
        'href',
        `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_DISPLAY}/${mockMarineLicenceWithApplicationTask.id}`
      )

      const status = document.querySelector('.govuk-task-list__status')
      expect(status.textContent.trim()).toBe('Not yet read')
      expect(status.querySelector('.govuk-tag--red')).toBeTruthy()
    })

    test('renders a resolved task as plain text with no tag', async () => {
      asOwner()

      const document = await loadViewDetailsPage(getServer(), {
        ...mockMarineLicenceWithApplicationTask,
        applicationTasks: [
          {
            ...mockMarineLicenceWithApplicationTask.applicationTasks[0],
            resolvedAt: '2026-08-15T10:00:00.000Z'
          }
        ]
      })

      const status = document.querySelector('.govuk-task-list__status')
      expect(status.textContent.trim()).toBe('Read')
      expect(status.querySelector('.govuk-tag')).toBeNull()
    })

    test('omits the section entirely when the application has no tasks', async () => {
      asOwner()

      const document = await loadViewDetailsPage(getServer())

      expect(
        queryByRole(document, 'heading', { name: ATTENTION_HEADING })
      ).toBeNull()
      expect(queryByText(document, ATTENTION_HEADING)).toBeNull()
    })
  })

  describe('project details card', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders the project details card', () => {
      expect(document.querySelector('#project-details-card')).not.toBeNull()
    })

    test('renders Application name as the first row of the project details card', () => {
      const firstKey = document.querySelector(
        '#project-details-card .govuk-summary-list__row .govuk-summary-list__key'
      )
      expect(firstKey.textContent.trim()).toBe('Application name')
    })

    test.each(expectedProjectDetailsCard.rows)(
      'renders "$key" row with correct value',
      ({ key, value }) => {
        const card = document.querySelector('#project-details-card')
        const row = getCardRow(card, key)

        expect(row).toBeTruthy()
        expect(
          row.querySelector('.govuk-summary-list__value').textContent.trim()
        ).toBe(value)
      }
    )
  })

  describe('site details', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders the site location card', () => {
      expect(document.querySelector('#site-location-card')).not.toBeNull()
    })

    test('renders a site card for each site', () => {
      const siteCount = mockSubmittedMarineLicenceApplication.siteDetails.length
      for (let i = 1; i <= siteCount; i++) {
        expect(document.querySelector(`#site-details-${i}`)).not.toBeNull()
      }
    })

    test('renders the site name', () => {
      expect(document.body.textContent).toContain(
        mockSubmittedMarineLicenceApplication.siteDetails[0].siteName
      )
    })

    test('does not render the internal-user-only site-details-card', () => {
      expect(document.querySelector('#site-details-card')).toBeNull()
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
          ).toBe(expectedApplicantActivityCards[activityIndex].rows[0].key)

          expect(
            rows[0]
              .querySelector('.govuk-summary-list__value')
              .textContent.trim()
          ).toBe(expectedApplicantActivityCards[activityIndex].rows[0].value)

          expect(
            rows[1].querySelector('.govuk-summary-list__key').textContent.trim()
          ).toBe(expectedApplicantActivityCards[activityIndex].rows[1].key)

          expect(
            rows[1]
              .querySelector('.govuk-summary-list__value')
              .textContent.trim()
          ).toBe(expectedApplicantActivityCards[activityIndex].rows[1].value)
        }
        siteCount++
      }
    })
  })

  describe('other permissions card', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders the other permissions card', () => {
      expect(document.querySelector('#other-permissions-card')).not.toBeNull()
    })

    test.each(expectedOtherPermissionsCard.rows)(
      'renders "$key" row with correct value',
      ({ key, value }) => {
        const card = document.querySelector('#other-permissions-card')
        const row = getCardRow(card, key)

        expect(row).toBeTruthy()
        expect(
          row.querySelector('.govuk-summary-list__value').textContent.trim()
        ).toBe(value)
      }
    )
  })

  describe('fee estimate card', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders the fee estimate card', () => {
      expect(document.querySelector('#fee-estimate-card')).not.toBeNull()
    })

    test.each(expectedFeeEstimateCard.rows)(
      'renders "$key" row with correct value',
      ({ key, value }) => {
        const card = document.querySelector('#fee-estimate-card')
        const row = getCardRow(card, key)

        expect(row).toBeTruthy()
        expect(
          row.querySelector('.govuk-summary-list__value').textContent.trim()
        ).toBe(value)
      }
    )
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

  describe('invoicing card', () => {
    let document

    beforeEach(async () => {
      document = await loadViewDetailsPage(getServer())
    })

    test('renders the invoicing card for org user', () => {
      validateInvoicingCard(document, expectedInvocingCardOrgUser)
    })

    test('renders the invoicing card for individual user', async () => {
      const mockMarineLicenceIndividualInvoice = {
        ...mockSubmittedMarineLicenceApplication
      }
      delete mockMarineLicenceIndividualInvoice.invoicing.purchaseOrderDetails
      delete mockMarineLicenceIndividualInvoice.invoicing.invoiceContactDetails
        .organisationName

      document = await loadViewDetailsPage(
        getServer(),
        mockMarineLicenceIndividualInvoice
      )

      validateInvoicingCard(document, expectedInvocingCardIndividualUser, true)
    })

    test('does not render a Change link', () => {
      const card = document.querySelector('#invoicing-card')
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

    test('renders the policy code, wording, consideration and supporting documents', () => {
      const card = document.querySelector(
        '#marine-plan-policies-card-cross-cutting'
      )
      expect(card.textContent).toContain('S-CC-1')
      expect(card.textContent).toContain('First policy wording.')
      expect(card.textContent).toContain('My first consideration.')
      expect(card.textContent).toContain('Your consideration')
      expect(card.textContent).toContain('Supporting documents')
      expect(card.textContent).toContain('ecological-assessment.docx – Page 1')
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

  describe('public register card', () => {
    test.each(publicRegisterCardScenarios)(
      'renders the withholding answers when $name',
      async ({ publicRegister, expectedRows }) => {
        const document = await loadViewDetailsPage(getServer(), {
          ...mockSubmittedMarineLicenceApplication,
          publicRegister
        })

        expect(getPublicRegisterCardRows(document)).toEqual(expectedRows)
      }
    )

    test('has no Change link', async () => {
      const document = await loadViewDetailsPage(getServer(), {
        ...mockSubmittedMarineLicenceApplication,
        publicRegister: publicRegisterCardScenarios[2].publicRegister
      })
      const card = document.querySelector('#public-register-card')

      expect(card).not.toBeNull()
      expect(queryByRole(card, 'link', { name: /Change/ })).toBeNull()
    })
  })

  test('renders a read-only supporting document card', async () => {
    const document = await loadViewDetailsPage(getServer())

    expectReadOnlySupportingDocumentCard(
      document,
      mockSubmittedMarineLicenceApplication.marinePlanPolicySupportingDocuments
        .linkedDocuments[0].uploadedFile.filename
    )
  })
})
