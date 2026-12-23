// @vitest-environment jsdom
import { vi } from 'vitest'
import {
  marineLicenceConsultationDetailsRoutes,
  marineLicenceRoutes,
  routes
} from '~/src/server/common/constants/routes.js'
import {
  mockAssignableUsers,
  mockConsultation,
  mockConsultations,
  mockManualCoordinatesMarineLicence,
  mockMarineLicenceApplication,
  mockMarineLicenceWithConsultationApplication,
  mockMarineLicenceWithMarinePlanPolicies,
  mockMarineLicenceWithUnlinkedDocument,
  mockMarinePlanPolicyDocument,
  mockSubmittedMarineLicenceApplication,
  mockWithdrawnMarineLicenceApplication,
  mockTransferredMarineLicenceApplication,
  mockRejectedMarineLicenceApplication,
  mockMarineLicenceWithApplicationTask,
  mockMarineLicenceWithResubmissionTask,
  mockResubmissionTaskId,
  mockResubmissionWithAllPhotos,
  mockResubmittedMarineLicence,
  mockApplicationTaskContactId,
  withReadyToSend
} from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'
import {
  mockConsultationAssign,
  mockMarineLicence,
  setupTestServer
} from '../shared/test-setup-helpers.js'
import {
  agentSession,
  citizenUserSession,
  consulteeSession
} from '../shared/session-fixtures.js'
import { selectActivityVariants } from '~/src/server/common/constants/activity-variants.js'
import { getMarinePlanPolicyLink } from '~/src/server/common/helpers/marine-licence/marine-plan-policy-link.js'
import { toApplicationReferenceUrlSegment } from '~/src/server/common/helpers/marine-licence/application-reference-url-segment.js'
import { runPageAccessibilityTests } from './page-accessibility-tests.js'
import { loadPage, submitForm } from '../shared/app-server.js'
import { runAxeChecks } from '~/.vite/axe-helper.js'
import { getUserSession } from '~/src/server/common/plugins/auth/utils.js'
import * as addressLookup from '~/src/server/common/helpers/marine-licence/invoicing/address-lookup.js'
import * as pendingUnlink from '~/src/server/marine-licence/marine-plan-policies/marine-plan-policy-unlink-supporting-documents/pending-unlink.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/helpers/defraid-login/session-cache.js')
vi.mock('~/src/server/common/plugins/auth/utils.js', () => ({
  getUserSession: vi.fn()
}))

const applicationTaskOwnerSession = {
  ...citizenUserSession,
  contactId: mockApplicationTaskContactId
}

const consultationDetailsMarineLicence = {
  ...mockMarineLicenceWithConsultationApplication,
  consultation: {
    ...mockMarineLicenceWithConsultationApplication.consultation,
    whoMarineLicenceIsFor: 'Dart Estuary Moorings Ltd',
    projectBackground: 'Works at ***REDACTED***',
    marinePlanAreas: ['South Inshore', 'South West Inshore']
  }
}

const consultationDetailsSession = {
  ...consulteeSession,
  contactId:
    mockMarineLicenceWithConsultationApplication.consultation.assignedTo,
  shouldShowOrgOrUserName: false
}

const marineLicencePages = [
  {
    url: routes.CONSULTATIONS,
    title: 'Consultations',
    marineLicence: { consultations: mockConsultations },
    session: { ...consulteeSession, shouldShowOrgOrUserName: false }
  },
  {
    url: routes.CONSULTATIONS_CLOSED,
    title: 'Closed consultations',
    marineLicence: { consultations: mockConsultations },
    session: { ...consulteeSession, shouldShowOrgOrUserName: false }
  },
  {
    url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_RESPONSE.replace(
      '{marineLicenceId}',
      mockMarineLicenceWithConsultationApplication.consultation.id
    ),
    title: 'Respond to this request for advice',
    marineLicence: mockMarineLicenceWithConsultationApplication,
    session: {
      ...consulteeSession,
      contactId:
        mockMarineLicenceWithConsultationApplication.consultation.assignedTo,
      shouldShowOrgOrUserName: false
    }
  },
  {
    url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_REQUEST_FOR_ADVICE.replace(
      '{marineLicenceId}',
      consultationDetailsMarineLicence.consultation.id
    ),
    title: 'Request for advice',
    marineLicence: {
      ...consultationDetailsMarineLicence,
      consultation: {
        ...consultationDetailsMarineLicence.consultation,
        consultationType: 'REQUEST_FOR_ADVICE'
      }
    },
    session: consultationDetailsSession
  },
  {
    url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_NOTIFICATION_OF_APPLICATION.replace(
      '{marineLicenceId}',
      consultationDetailsMarineLicence.consultation.id
    ),
    title: 'Application notification',
    marineLicence: {
      ...consultationDetailsMarineLicence,
      consultation: {
        ...consultationDetailsMarineLicence.consultation,
        consultationType: 'APPLICATION_NOTIFICATION'
      }
    },
    session: consultationDetailsSession
  },
  {
    url: marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_NOTIFICATION_OF_APPLICATION.replace(
      '{marineLicenceId}',
      consultationDetailsMarineLicence.consultation.id
    ),
    title: 'Application notification',
    marineLicence: {
      ...consultationDetailsMarineLicence,
      consultation: {
        ...consultationDetailsMarineLicence.consultation,
        consultationType: 'APPLICATION_NOTIFICATION',
        consultationStatus: 'RESPONDED',
        response: 'No objection',
        respondedBy: { contactId: 'contact-1', name: 'Jordan Lee' },
        respondedAt: '2026-11-04T12:00:00.000Z',
        isClosed: true
      }
    },
    session: consultationDetailsSession
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_SITE_NAME,
    title: 'Site name'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PROJECT_NAME,
    title: 'Application name'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PROJECT_BACKGROUND,
    title: 'Proposed works summary'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_FEE_ESTIMATE,
    title: 'Fee estimate'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_FEE_ESTIMATE_ARE_YOU_SURE,
    title: 'Are you sure you do not accept the fee estimate?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_SPECIAL_LEGAL_POWERS,
    title:
      'Does your organisation have special legal powers to do any of these proposed works?',
    session: agentSession
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_OTHER_AUTHORITIES,
    title:
      'Have you applied to, or got permission from, any other authorities in relation to these proposed works?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_HARBOUR_AUTHORITY,
    title: 'Are your proposed works located in a harbour authority area?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_IS_INVOICE_ADDRESS_UK_OR_INTERNATIONAL,
    title: "Is the invoice contact's address in the UK or international?"
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_INVOICE_ADDRESS_POSTCODE_SEARCH,
    title: "What is the invoice contact's UK address?"
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_UK_INVOICE_ADDRESS,
    title: 'UK invoice address'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_INVOICE_CONTACT_DETAILS,
    title: 'Invoice contact details'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_INVOICE_PURCHASE_ORDER_DETAILS,
    title: 'Do you require a purchase order number on the invoice?',
    session: agentSession
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_CHECK_INVOICING_DETAILS,
    title: 'Check your invoicing details',
    session: agentSession
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER,
    title: 'Withholding information from the public register'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_NATIONAL_SECURITY,
    title: 'Withholding information for national security reasons',
    marineLicence: {
      ...mockMarineLicenceApplication,
      publicRegister: {
        withholdConsent: 'yes',
        withholdReason: 'nationalSecurity'
      }
    }
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMERCIAL_CONFIDENTIALITY,
    title:
      'Withholding information for commercial or industrial confidentiality reasons',
    marineLicence: {
      ...mockMarineLicenceApplication,
      publicRegister: {
        withholdConsent: 'yes',
        withholdReason: 'commercialConfidentiality'
      }
    }
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_CHECK_ANSWERS,
    title:
      'Check your answers for information published on the public register',
    marineLicence: {
      ...mockMarineLicenceApplication,
      publicRegister: {
        withholdConsent: 'yes',
        withholdReason: 'nationalSecurity',
        nationalSecurityApproval: 'yes',
        reason: 'Details of the berth'
      }
    }
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_GUIDANCE,
    title: 'Marine plan policies guidance'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_SUPPORTING_DOCUMENT,
    title: 'Upload a supporting document'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENT_TYPE.replace(
      '{documentId}',
      mockMarinePlanPolicyDocument.documentId
    ),
    title: 'What type of document is this?',
    marineLicence: mockMarineLicenceWithUnlinkedDocument
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENT_POLICY.replace(
      '{documentId}',
      mockMarinePlanPolicyDocument.documentId
    ),
    title: 'Which policies does this document support?',
    marineLicence: mockMarineLicenceWithUnlinkedDocument
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENTS_REVIEW,
    title: 'Supporting documents',
    marineLicence: mockMarineLicenceApplication
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_DELETE_SUPPORTING_DOCUMENT.replace(
      '{documentId}',
      mockMarinePlanPolicyDocument.documentId
    ),
    title: 'Are you sure you want to delete this document?',
    marineLicence: mockMarineLicenceApplication
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PREFERRED_DATES,
    title: 'What are your preferred start and end dates for the licence?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_CONSULTATION,
    title:
      'Have you consulted with any public groups or organisations before making this application?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_TASK_LIST,
    title: 'Marine licence start page',
    session: agentSession
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICIES,
    title: 'Marine plan policies',
    marineLicence: mockMarineLicenceWithMarinePlanPolicies
  },
  {
    url: getMarinePlanPolicyLink('SW-BIO-1'),
    title: 'South West Biodiversity 1 (SW-BIO-1)',
    marineLicence: mockMarineLicenceWithMarinePlanPolicies
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICIES_HOLDING,
    title: 'Marine plan policies',
    marineLicence: {
      ...mockMarineLicenceApplication,
      marinePlanPolicyJob: 'pending'
    }
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_SITE_DETAILS,
    title: 'Sites and activities'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_BEFORE_YOU_START,
    title: 'Water Framework Directive'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_DISPLAY}/${mockMarineLicenceApplication.id}`,
    title: 'Display a site notice',
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_PRINT}/${mockMarineLicenceApplication.id}`,
    title: 'Site notice',
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_LOCATION_NAME}/${mockMarineLicenceApplication.id}?location=1`,
    title: 'Location name',
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_DATE_DISPLAYED}/${mockMarineLicenceApplication.id}?location=1`,
    title: 'When did you first display the notice?',
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_CLOSE_UP_PHOTO}/${mockMarineLicenceApplication.id}?location=1`,
    title: 'Close-up photo upload',
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_POSITION_PHOTO}/${mockMarineLicenceApplication.id}?location=1`,
    title: 'Position and location photo upload',
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_NAUTICAL_MILE,
    title:
      'Are your proposed works within one nautical mile (1.85km) of the low-water line, or in a tidal river or estuary?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_EXCLUDED_ACTIVITIES,
    title:
      'Are your proposed works limited to one of the following excluded activities?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_REVIEW_YOUR_ANSWERS,
    title: 'Check your answers for Water Framework Directive'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_FILE_UPLOAD,
    title: 'Upload your Water Framework Directive assessment'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_TYPE_OF_ACTIVITY}?site=1&activity=1`,
    title: 'Type of activity'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_ACTIVITY_DESCRIPTION}?site=1&activity=1`,
    title: 'Activity description'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_DURATION}?site=1&activity=1`,
    title: 'What is the maximum duration of the activity?'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_MONTHS_OF_ACTIVITY}?site=1&activity=1`,
    title: 'Will the activity be limited to specific months of the year?'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_COMPLETION_DATE}?site=1&activity=1`,
    title:
      'Does any part of the activity need to be completed by a certain date?'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_WORKING_HOURS}?site=1&activity=1`,
    title: 'What are the proposed working hours?'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_DELETE_SITE}?site=1`,
    title: 'Are you sure you want to delete this site?'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_DELETE_ACTIVITY}?site=1&activity=2`,
    title: 'Are you sure you want to delete this activity?'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_UPLOAD_CONSTRUCTION_DRAWING}?site=1&drawing=1`,
    title: 'Site 1: Upload construction drawing 1'
  },
  // TODO: Uncomment when meta refresh a11y issue is resolved (same issue as upload-and-wait)
  // {
  //   url: marineLicenceRoutes.MARINE_LICENCE_UPLOAD_CONSTRUCTION_DRAWING_WAIT,
  //   title: 'Upload construction drawing'
  // },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_DELETE_CONSTRUCTION_DRAWING}?site=1&drawing=2`,
    title: 'Are you sure you want to delete Site 1 construction drawing 2?',
    marineLicence: {
      ...mockMarineLicenceApplication,
      siteDetails: [
        {
          ...mockMarineLicenceApplication.siteDetails[0],
          constructionDrawings: [
            { filename: 'drawing-1.pdf' },
            { filename: 'drawing-2.pdf' }
          ]
        }
      ]
    }
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_CONFIRM_CHANGE_ACTIVITY_TYPE}?site=1&activity=1&activityType=deposit&activitySubType=deposit-type-1`,
    title:
      'Changing your type of activity will delete any uploaded construction drawings'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_CHANGE_SITE_LOCATION}?site=1`,
    title: 'Change site location'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_COORDINATES_TYPE_CHOICE,
    title: 'How do you want to provide the site location?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_CHOOSE_FILE_UPLOAD_TYPE,
    title: 'Choose file type'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_COORDINATES_ENTRY_CHOICE,
    title: 'How do you want to enter the site coordinates?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_COORDINATE_SYSTEM_CHOICE,
    title: 'Which coordinate system do you want to use?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_CIRCLE_CENTRE_POINT,
    title: 'Enter the coordinates at the centre point of the site'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_WIDTH_OF_SITE,
    title: 'Enter the width of the circular site in metres'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_ENTER_MULTIPLE_COORDINATES,
    title: 'Enter multiple sets of coordinates to mark the boundary of the site'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_REVIEW_SITE_DETAILS,
    title: 'Review site details'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_REVIEW_SITE_DETAILS,
    title: 'Review site details',
    marineLicence: mockManualCoordinatesMarineLicence
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_CHECK_YOUR_ANSWERS,
    title: 'Check your answers before sending your information',
    marineLicence: withReadyToSend(mockMarineLicenceApplication)
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_CHECK_YOUR_ANSWERS,
    title: 'Check your answers before sending your information',
    marineLicence: withReadyToSend(mockManualCoordinatesMarineLicence)
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_DELETE,
    title: 'Are you sure you want to delete this project?'
  },
  {
    url: marineLicenceRoutes.MARINE_LICENCE_WITHDRAW,
    title: 'Are you sure you want to withdraw this application?',
    marineLicence: mockSubmittedMarineLicenceApplication
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockWithdrawnMarineLicenceApplication.id}`,
    title: mockWithdrawnMarineLicenceApplication.projectName,
    marineLicence: mockWithdrawnMarineLicenceApplication
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockSubmittedMarineLicenceApplication.id}`,
    title: mockSubmittedMarineLicenceApplication.projectName,
    marineLicence: mockSubmittedMarineLicenceApplication
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/${mockMarineLicenceWithApplicationTask.id}`,
    title: mockMarineLicenceWithApplicationTask.projectName,
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_RESUBMIT}/${mockMarineLicenceWithResubmissionTask.id}/${mockResubmissionTaskId}`,
    title: 'Resubmit site notice evidence',
    marineLicence: mockMarineLicenceWithResubmissionTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_RESUBMIT}/${mockMarineLicenceWithResubmissionTask.id}/${mockResubmissionTaskId}`,
    title: 'Resubmit site notice evidence',
    marineLicence: mockResubmissionWithAllPhotos(),
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_SITE_NOTICE_RESUBMIT}/${mockMarineLicenceWithResubmissionTask.id}/${mockResubmissionTaskId}`,
    title: 'Resubmit site notice evidence',
    marineLicence: mockResubmittedMarineLicence,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_WITHHOLDING_NOTIFICATION}/${mockMarineLicenceWithApplicationTask.id}`,
    title: 'Update on the information you asked us to withhold',
    marineLicence: mockMarineLicenceWithApplicationTask,
    session: applicationTaskOwnerSession
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_INTERNAL_USER}/${toApplicationReferenceUrlSegment(mockSubmittedMarineLicenceApplication.applicationReference)}`,
    title: 'Redact application for the public register',
    marineLicence: mockSubmittedMarineLicenceApplication
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_CONFIRMATION}?applicationReference=123`,
    title: 'Application sent'
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_TRANSFERRED}/${mockSubmittedMarineLicenceApplication.id}`,
    title: 'Your application has been transferred',
    marineLicence: mockTransferredMarineLicenceApplication
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_REJECTED}/${mockRejectedMarineLicenceApplication.id}`,
    title: 'We are unable to progress your application',
    marineLicence: mockRejectedMarineLicenceApplication
  },
  {
    url: `${marineLicenceRoutes.MARINE_LICENCE_UPDATE_AND_RESUBMIT}/${mockRejectedMarineLicenceApplication.id}`,
    title: 'Apply again for this project',
    marineLicence: mockRejectedMarineLicenceApplication
  }
  // TODO: Uncomment when meta refresh a11y issue is resolved (same issue as upload-and-wait)
  // {
  //   url: marineLicenceRoutes.MARINE_LICENCE_CALCULATE_MARINE_PLAN_POLICIES,
  //   title: 'Loading your Marine plan policies'
  // }
]

const dynamicPages = Object.entries(selectActivityVariants).map(
  ([key, page]) => ({
    url: `/marine-licence/activity-details/${key}?site=1&activity=1`,
    title: page.heading
  })
)

describe('Marine licence page accessibility checks (Axe)', () => {
  const getServer = setupTestServer()

  runPageAccessibilityTests({
    getServer,
    pages: marineLicencePages.concat(dynamicPages),
    setupMocks: ({ marineLicence = mockMarineLicenceApplication }) => {
      mockMarineLicence(marineLicence)
    }
  })

  // Not in the page list above: the picker only renders with a multi-result search
  // cached, which the shared mock application does not have.
  describe('"Choose your address" page', () => {
    test('has no accessibility violations', async () => {
      mockMarineLicence({
        ...mockMarineLicenceApplication,
        invoicing: {
          invoiceAddressType: 'uk',
          invoiceAddressSearch: { postcode: 'NE4 7AR' },
          invoiceAddressSearchResults: [
            { addressLine: '1 HIGH STREET, LONDON, SW1 2AA' },
            { addressLine: '2 HIGH STREET, LONDON, SW1 2AA' }
          ]
        }
      })

      const document = await loadPage({
        requestUrl: marineLicenceRoutes.MARINE_LICENCE_CHOOSE_YOUR_ADDRESS,
        server: getServer()
      })

      await runAxeChecks(document.documentElement)
    })
  })

  describe('"Assign consultation" page', () => {
    test('has no accessibility violations', async () => {
      vi.mocked(getUserSession).mockResolvedValue({
        ...consulteeSession,
        shouldShowOrgOrUserName: false
      })
      mockConsultationAssign({
        consultations: [mockConsultation],
        users: mockAssignableUsers
      })

      const { document } = await submitForm({
        requestUrl:
          marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
        server: getServer(),
        formData: { consultationIds: mockConsultation.id }
      })

      await runAxeChecks(document.documentElement)
    })
  })

  // Not in the page list: the page only renders when the policy response page has
  // stored documents awaiting deletion in the session.
  describe('"Your consideration no longer refers to a document" page', () => {
    test('has no accessibility violations', async () => {
      mockMarineLicence(mockMarineLicenceApplication)
      vi.spyOn(pendingUnlink, 'getPendingUnlink').mockReturnValue({
        body: { policyCode: 'S-CC-1' },
        filenames: ['report.pdf']
      })

      const document = await loadPage({
        requestUrl:
          marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_UNLINK_SUPPORTING_DOCUMENTS.replace(
            '{policyCode}',
            'S-CC-1'
          ),
        server: getServer()
      })

      expect(document.querySelector('h1')).toHaveTextContent(
        'Your consideration no longer refers to a document'
      )
      await runAxeChecks(document.documentElement)
    })
  })

  // Also not in the page list: the confirm page only renders with a selected address
  // cached, which the shared mock application does not have.
  describe('"Review and confirm" page', () => {
    test('has no accessibility violations', async () => {
      mockMarineLicence({
        ...mockMarineLicenceApplication,
        invoicing: {
          invoiceAddressType: 'uk',
          invoiceAddressSearch: { postcode: 'SW1 2AA' },
          selectedInvoiceAddress: {
            addressLine: '1 HIGH STREET, LONDON, SW1 2AA',
            buildingNumber: '1',
            street: 'HIGH STREET',
            town: 'LONDON',
            postcode: 'SW1 2AA'
          }
        }
      })

      const document = await loadPage({
        requestUrl: marineLicenceRoutes.MARINE_LICENCE_CONFIRM_ADDRESS,
        server: getServer()
      })

      await runAxeChecks(document.documentElement)
    })
  })

  // The page list above only covers GET. A lookup outcome is the error state worth checking
  // here: it anchors an error summary to a field that passed validation, which is where the
  // summary-link / aria-describedby relationship is most likely to break. An ordinary
  // validation error renders the same structure through the standard GOV.UK macros.
  describe('"What is the invoice contact\'s UK address?" page in an error state', () => {
    test('has no accessibility violations when no addresses are found', async () => {
      mockMarineLicence(mockMarineLicenceApplication)
      vi.spyOn(addressLookup, 'lookupAddresses').mockResolvedValue({
        results: []
      })

      const { document } = await submitForm({
        requestUrl:
          marineLicenceRoutes.MARINE_LICENCE_INVOICE_ADDRESS_POSTCODE_SEARCH,
        server: getServer(),
        formData: { postcode: 'ZZ1 1ZZ', propertyNameOrNumber: '' }
      })

      await runAxeChecks(document.documentElement)
    })
  })
  describe('"Withholding information for national security reasons" page in an error state', () => {
    test.each([
      { name: 'no option is selected', formData: {} },
      {
        name: 'Yes is selected without details',
        formData: { nationalSecurityApproval: 'yes', reason: '' }
      },
      {
        name: 'Yes is selected with too many characters',
        formData: { nationalSecurityApproval: 'yes', reason: 'a'.repeat(1001) }
      }
    ])('has no accessibility violations when $name', async ({ formData }) => {
      mockMarineLicence(mockMarineLicenceApplication)

      const { document } = await submitForm({
        requestUrl:
          marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_NATIONAL_SECURITY,
        server: getServer(),
        formData
      })

      expect(document.querySelector('.govuk-error-summary')).toBeInTheDocument()
      await runAxeChecks(document.documentElement)
    })
  })
  describe('"Withholding information for commercial or industrial confidentiality reasons" page in an error state', () => {
    test('has no accessibility violations when the details are empty', async () => {
      mockMarineLicence(mockMarineLicenceApplication)

      const { document } = await submitForm({
        requestUrl:
          marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMERCIAL_CONFIDENTIALITY,
        server: getServer(),
        formData: { reason: '' }
      })

      expect(document.querySelector('.govuk-error-summary')).toBeInTheDocument()
      await runAxeChecks(document.documentElement)
    })
  })
  describe('"Withholding information from the public register" page in an error state', () => {
    test('has no accessibility violations when Yes is selected without a reason', async () => {
      mockMarineLicence(mockMarineLicenceApplication)

      const { document } = await submitForm({
        requestUrl: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER,
        server: getServer(),
        formData: { withholdConsent: 'yes' }
      })

      expect(
        document.querySelector(
          '.govuk-radios__conditional .govuk-error-message'
        )
      ).toBeInTheDocument()
      await runAxeChecks(document.documentElement)
    })
  })
})
