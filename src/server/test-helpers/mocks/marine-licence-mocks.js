import {
  CONSULTATION_TYPE_CODE,
  MARINE_LICENCE_KEY
} from '#src/server/common/constants/marine-licence.js'
import { faker } from '@faker-js/faker'
import { PROJECT_STATUS } from '#src/server/common/constants/projects.js'
import { APPLICATION_TASK_TYPE } from '#src/server/common/helpers/marine-licence/application-tasks/registry.js'
import { PUBLIC_NOTICE_REQUEST_RELATES_TO } from '#src/server/common/constants/site-notice.js'

export const mockMarineLicenceTaskList = {
  projectName: 'COMPLETED',
  specialLegalPowers: 'COMPLETED',
  otherAuthorities: 'COMPLETED',
  harbourAuthority: 'COMPLETED',
  siteDetails: 'COMPLETED',
  preferredDates: 'COMPLETED',
  projectBackground: 'COMPLETED',
  publicRegister: 'COMPLETED',
  publicConsultation: 'COMPLETED',
  waterFrameworkDirective: 'COMPLETED',
  feeEstimate: 'COMPLETED',
  invoicing: 'COMPLETED',
  marinePlanPolicies: 'COMPLETED'
}

export const mockEmptyActivityDetails = {
  activityType: '',
  activitySubType: '',
  activities: {},
  activityDescription: '',
  activityDuration: '',
  completionDate: {},
  activityMonths: {},
  workingHours: ''
}

export const mockActivityDetails = {
  activityType: 'construction',
  activitySubType: 'construction-type-1',
  activities: { selections: ['CON1'] },
  activityDescription: 'Test description',
  completionDate: { date: 'yes', reason: 'Test completion' },
  activityDuration: { years: 1, months: 4 },
  activityMonths: { months: 'yes', details: 'Test months' },
  workingHours: 'Test hours'
}

export const mockActivityDetailsDeposit = {
  activityType: 'deposit',
  activitySubType: 'deposit-type-1',
  activities: { selections: ['DEP1'] },
  activityDescription: 'Test description',
  completionDate: { date: 'yes', reason: 'Test completion' },
  activityDuration: { years: 1, months: 4 },
  activityMonths: { months: 'yes', details: 'Test months' },
  workingHours: 'Test hours'
}

export const mockOutputActivityDetails = {
  ...mockActivityDetails,
  activityType: 'Construction of new marine works',
  activityDuration: '1 year, 4 months',
  completionDate: mockActivityDetails.completionDate.reason,
  activityMonths: mockActivityDetails.activityMonths.details
}

export const mockOutputActivityDetailsDeposit = {
  ...mockActivityDetailsDeposit,
  activityType: 'Continuation of existing deposit activity',
  activityDuration: '1 year, 4 months',
  completionDate: mockActivityDetailsDeposit.completionDate.reason,
  activityMonths: mockActivityDetailsDeposit.activityMonths.details
}

export const mockOutputEmptyActivityDetails = {
  ...mockEmptyActivityDetails,
  completionDate: null,
  activityMonths: null
}

export const waterFrameworkDirective = {
  nauticalMile: 'yes',
  excludedActivities: 'no',
  uploadedFile: {
    filename: 'test-upload-id'
  },
  s3Location: {
    checksumSha256: 'test-checksum',
    s3Bucket: 'test-bucket',
    s3Key: 'test-key'
  }
}

export const mockMarinePlanPolicies = [
  {
    policyCode: 'S-CC-2',
    title: 'South Climate change 2',
    category: 'Cross-cutting',
    policy: 'Second policy wording.'
  },
  {
    policyCode: 'S-CC-1',
    title: 'South Climate change 1',
    category: 'Cross-cutting',
    policy: 'First policy wording.'
  }
]

export const mockMarinePlanPolicyResponses = {
  'S-CC-1': {
    response: 'My first consideration.',
    requiresDocumentation: true
  },
  'S-CC-2': {
    response: 'My second consideration.',
    requiresDocumentation: false
  }
}

export const mockMarinePlanPolicyDocument = {
  documentId: 'c7e4ef70-7c7d-4464-8401-7bf4e6f47351',
  documentType: 'ecological-assessment',
  uploadedFile: { filename: 'ecological-assessment.docx' },
  s3Location: {
    s3Bucket: 'test-bucket',
    s3Key: 'test-key',
    checksumSha256: 'test-checksum'
  }
}

export const mockLinkedMarinePlanPolicyDocument = {
  ...mockMarinePlanPolicyDocument,
  documentType: 'ecological-assessment',
  policyLinks: [{ policyCode: 'S-CC-1', location: 'Page 1' }]
}

export const mockMarinePlanPolicySupportingDocuments = {
  linkedDocuments: [mockMarinePlanPolicyDocument],
  unlinkedDocuments: [],
  requiringDocuments: ['S-CC-1'],
  documentsOutstanding: [],
  status: 'COMPLETED'
}

export const mockIncompleteMarinePlanPolicySupportingDocuments = {
  linkedDocuments: [
    {
      ...mockMarinePlanPolicyDocument,
      policyLinks: [{ policyCode: 'S-CC-1', location: 'Page 1' }]
    }
  ],
  unlinkedDocuments: [],
  requiringDocuments: ['S-CC-1', 'S-CC-2'],
  documentsOutstanding: ['S-CC-2'],
  status: 'INCOMPLETE'
}

export const mockSiteNoticeEvidence = {
  locationName: 'North pier',
  dateDisplayed: { day: '22', month: '05', year: '2026' },
  closeUpPhoto: { uploadedFile: { filename: 'test.jpg' } },
  positionPhoto: { uploadedFile: { filename: 'test.jpg' } }
}

export const mockMarineLicenceApplication = {
  id: faker.database.mongodbObjectId(),
  projectName: 'Test Project',
  projectBackground: 'Test project background',
  feeEstimate: {
    termsAndConditions: 'true',
    accept: 'yes',
    feeBand: '2A'
  },
  specialLegalPowers: { agree: 'yes', details: 'Test reason' },
  publicRegister: { withholdConsent: 'no' },
  harbourAuthority: { details: 'Harbour details', area: 'yes' },
  invoicing: {
    invoiceAddressType: 'uk',
    invoiceAddress: {
      addressLine1: '123 Example Street',
      addressLine2: 'Flat 2',
      addressTown: 'Example town',
      addressCounty: 'Example country',
      addressPostcode: 'AA1 1AA'
    },
    invoiceContactDetails: {
      fullName: 'Jon Doe',
      organisationName: 'Example Organisation',
      phoneNumber: '0191 111 1111',
      emailAddress: 'john.doe@example.com'
    },
    purchaseOrderDetails: {
      requiresPurchaseOrder: 'yes',
      purchaseOrderNumber: 'PO-12345'
    }
  },
  publicConsultation: {
    consulted: 'yes',
    details: 'Consulted with local fishing group'
  },
  taskList: mockMarineLicenceTaskList,
  siteDetailsConfirmed: true,
  siteDetailsDataComplete: true,
  preferredDates: {
    start: { month: '07', year: '2026' },
    end: { month: '08', year: '2027' }
  },
  projectType: MARINE_LICENCE_KEY,
  siteDetails: [
    {
      activityDetails: [mockActivityDetails, mockActivityDetailsDeposit],
      coordinatesType: 'file',
      fileUploadType: 'kml',
      siteName: 'test site name',
      featureCount: 1,
      uploadedFile: {
        filename: 'test-upload-id'
      },
      s3Location: {
        checksumSha256: 'test-checksum',
        s3Bucket: 'test-bucket',
        s3Key: 'test-key'
      },
      geoJSON: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-1.2345, 50.9876],
                  [-1.2335, 50.9876],
                  [-1.2335, 50.9886],
                  [-1.2345, 50.9886],
                  [-1.2345, 50.9876]
                ]
              ]
            }
          }
        ]
      }
    }
  ],
  waterFrameworkDirective,
  marinePlanPolicies: mockMarinePlanPolicies,
  marinePlanPolicyResponses: mockMarinePlanPolicyResponses,
  marinePlanPolicySupportingDocuments: mockMarinePlanPolicySupportingDocuments
}

export const mockMarineLicenceWithUnlinkedDocument = {
  ...mockMarineLicenceApplication,
  marinePlanPolicySupportingDocuments: {
    ...mockMarinePlanPolicySupportingDocuments,
    linkedDocuments: [],
    unlinkedDocuments: [mockMarinePlanPolicyDocument]
  }
}

export const mockSubmittedMarineLicenceApplication = {
  ...mockMarineLicenceApplication,
  status: 'Submitted',
  applicationReference: 'MLA/2026/10264',
  submittedAt: '2026-05-26T10:00:00Z',
  whoMarineLicenceIsFor: 'Exmouth Oysters Ltd'
}

export const mockSubmittedMarineLicenceWithLinkedDocument = {
  ...mockSubmittedMarineLicenceApplication,
  marinePlanPolicySupportingDocuments: {
    ...mockSubmittedMarineLicenceApplication.marinePlanPolicySupportingDocuments,
    linkedDocuments: [mockLinkedMarinePlanPolicyDocument]
  }
}

export const mockApplicationTaskContactId = 'contact-with-outstanding-task'

export const mockMarineLicenceWithApplicationTask = {
  ...mockSubmittedMarineLicenceApplication,
  contactId: mockApplicationTaskContactId,
  siteNoticeEvidence: [mockSiteNoticeEvidence],
  applicationTasks: [
    {
      taskId: '507f1f77bcf86cd799439012',
      type: APPLICATION_TASK_TYPE.WITHHOLDING_NOTIFICATION,
      receivedAt: '2026-08-14T10:00:00.000Z',
      resolvedAt: null,
      data: {
        decisionDate: '2026-08-14T09:00:00.000Z',
        nationalSecurity: {
          decision: 'DISAGREE',
          applicantMessage:
            'We did not agree that publishing this would be a risk.'
        },
        commercialConfidentiality: {
          decision: 'AGREE_IN_PART',
          applicantMessage: 'We have withheld the contractor rates.'
        }
      }
    },
    {
      taskId: '507f1f77bcf86cd799439013',
      type: APPLICATION_TASK_TYPE.PUBLIC_SITE_NOTICE,
      receivedAt: '2026-09-19T10:00:00.000Z',
      resolvedAt: null,
      data: {
        summary: {
          proposedWorksSummary: 'test proposed works summary',
          siteNoticeSummary: 'test site notice summary'
        },
        requestRelatesTo: PUBLIC_NOTICE_REQUEST_RELATES_TO.BOTH
      }
    }
  ]
}

export const mockResubmissionTaskId = '507f1f77bcf86cd799439014'

const mockSiteNoticeLocation = (locationName, day) => ({
  ...mockSiteNoticeEvidence,
  locationName,
  dateDisplayed: { day, month: '09', year: '2026' }
})

export const mockMarineLicenceWithResubmissionTask = {
  ...mockSubmittedMarineLicenceApplication,
  status: 'Action required',
  contactId: mockApplicationTaskContactId,
  siteNoticeEvidence: [
    mockSiteNoticeLocation('Dawlish notice board', '10'),
    mockSiteNoticeLocation('Beach car park', '11'),
    mockSiteNoticeLocation('Yacht club', '12'),
    mockSiteNoticeLocation('Harbour office', '13')
  ],
  applicationTasks: [
    {
      ...mockMarineLicenceWithApplicationTask.applicationTasks[1],
      resolvedAt: '2026-09-14T10:00:00.000Z',
      resolvedByName: 'Sam Evans'
    },
    {
      taskId: mockResubmissionTaskId,
      type: APPLICATION_TASK_TYPE.RESUBMIT_SITE_NOTICE_EVIDENCE,
      receivedAt: '2026-09-18T10:00:00.000Z',
      resolvedAt: null,
      data: {
        locations: [
          {
            locationNumber: 4,
            reason: 'The position photo does not show where the notice is.'
          },
          {
            locationNumber: 1,
            reason:
              'The close-up photo is blurred, so we cannot read the text on the notice.'
          },
          { locationNumber: 3, reason: 'Both photos are too dark.' }
        ]
      }
    }
  ]
}

export const mockResubmittedPhoto = (filename) => ({
  uploadedFile: { filename },
  s3Location: { s3Bucket: 'mmo-uploads', s3Key: filename }
})

export const mockResubmissionWithAllPhotos = (taskOverrides) => {
  const [siteNoticeTask, resubmissionTask] =
    mockMarineLicenceWithResubmissionTask.applicationTasks

  return {
    ...mockMarineLicenceWithResubmissionTask,
    applicationTasks: [
      siteNoticeTask,
      {
        ...resubmissionTask,
        ...taskOverrides,
        data: {
          locations: resubmissionTask.data.locations.map((location) => ({
            ...location,
            closeUpPhoto: mockResubmittedPhoto(
              `close-up-${location.locationNumber}.jpg`
            ),
            positionPhoto: mockResubmittedPhoto(
              `position-${location.locationNumber}.jpg`
            )
          }))
        }
      }
    ]
  }
}

export const mockResubmittedMarineLicence = mockResubmissionWithAllPhotos({
  resolvedAt: '2026-09-20T10:00:00.000Z',
  resolvedByName: 'Sam Evans'
})

export const mockRedactions = {
  projectName: {
    redactedText: 'Harbour ***REDACTED*** works',
    redactedAt: '2026-06-01T09:30:00Z',
    redactedBy: 'Test Internal User'
  },
  projectBackground: {
    redactedText: 'Works at ***REDACTED***',
    redactedAt: '2026-06-01T09:30:00Z',
    redactedBy: 'Test Internal User'
  },
  preferredDates: {
    redactedText: 'Redacted preferred dates',
    redactedAt: '2026-06-01T09:30:00Z',
    redactedBy: 'Test Internal User'
  },
  specialLegalPowers: {
    redactedText: 'Powers ***REDACTED***',
    redactedAt: '2026-06-01T09:30:00Z',
    redactedBy: 'Test Internal User'
  },
  harbourAuthority: {
    redactedText: 'Harbour ***REDACTED***',
    redactedAt: '2026-06-01T09:30:00Z',
    redactedBy: 'Test Internal User'
  },
  otherAuthorities: {
    redactedText: 'Authority ***REDACTED***',
    redactedAt: '2026-06-01T09:30:00Z',
    redactedBy: 'Test Internal User'
  },
  publicConsultation: {
    redactedText: 'Consulted ***REDACTED***',
    redactedAt: '2026-06-01T09:30:00Z',
    redactedBy: 'Test Internal User'
  },
  marinePlanPolicyResponses: {
    'S-CC-1': {
      response: {
        redactedText: 'First ***REDACTED***',
        redactedAt: '2026-06-01T09:30:00Z',
        redactedBy: 'Test Internal User'
      }
    }
  },
  waterFrameworkDirective: {
    nauticalMile: {
      redactedText: 'Within ***REDACTED***',
      redactedAt: '2026-06-01T09:30:00Z',
      redactedBy: 'Test Internal User'
    },
    excludedActivities: {
      redactedText: 'Limited to ***REDACTED***',
      redactedAt: '2026-06-01T09:30:00Z',
      redactedBy: 'Test Internal User'
    },
    withholdDocument: {
      withhold: true,
      redactedAt: '2026-06-01T09:30:00Z',
      redactedBy: 'Test Internal User',
      redactedDocument: {
        filename: 'replacement-assessment.pdf',
        s3Location: {
          s3Bucket: 'test-bucket',
          s3Key:
            'marine-licence/water-framework-directive/replacement-assessment.pdf',
          checksumSha256: 'test-checksum'
        }
      }
    }
  },
  siteDetails: {
    0: {
      siteName: {
        redactedText: 'Berth ***REDACTED***',
        redactedAt: '2026-06-01T09:30:00Z',
        redactedBy: 'Test Internal User'
      },
      circleWidth: {
        redactedText: '100 ***REDACTED***',
        redactedAt: '2026-06-01T09:30:00Z',
        redactedBy: 'Test Internal User'
      },
      withholdLocation: {
        withhold: true,
        redactedAt: '2026-06-01T09:30:00Z',
        redactedBy: 'Test Internal User'
      },
      activityDetails: {
        0: {
          activitySubType: {
            redactedText: '***REDACTED*** works',
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          },
          activities: {
            redactedText: '***REDACTED***',
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          },
          activityDescription: {
            redactedText: 'Digging ***REDACTED***',
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          },
          activityDuration: {
            redactedText: '2 years, ***REDACTED***',
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          },
          completionDate: {
            redactedText: '***REDACTED***',
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          },
          activityMonths: {
            redactedText: '***REDACTED***',
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          },
          workingHours: {
            redactedText: '9 to ***REDACTED***',
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          }
        }
      },
      constructionDrawings: {
        0: {
          withholdDocument: {
            withhold: true,
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User',
            redactedDocument: {
              filename: 'replacement.png',
              s3Location: {
                s3Bucket: 'test-bucket',
                s3Key: 'marine-licence/construction-drawings/replacement.png',
                checksumSha256: 'test-checksum'
              }
            }
          }
        },
        1: {
          withholdDocument: {
            withhold: false,
            redactedAt: '2026-06-01T09:30:00Z',
            redactedBy: 'Test Internal User'
          }
        }
      }
    }
  }
}

export const mockRedactedMarineLicenceApplication = {
  ...mockSubmittedMarineLicenceApplication,
  redactions: mockRedactions
}

export const mockTransferredMarineLicenceApplication = {
  ...mockSubmittedMarineLicenceApplication,
  status: PROJECT_STATUS.TRANSFERRED,
  applicationReference: 'MLA/2026/10264',
  transferredDate: '2026-06-26T10:00:00Z'
}

export const mockWithdrawnMarineLicenceApplication = {
  ...mockSubmittedMarineLicenceApplication,
  status: PROJECT_STATUS.WITHDRAWN,
  withdrawnAt: '2026-06-26T10:00:00Z'
}

export const mockRejectedMarineLicenceApplication = {
  ...mockSubmittedMarineLicenceApplication,
  status: PROJECT_STATUS.REJECTED,
  applicationReference: 'MLA/2026/10264',
  rejectedDate: '2026-07-26T10:00:00Z',
  rejectedReasons: 'Site location,Water Framework Directive',
  rejectedInformation:
    'The site location entered indicated that it was within 1 nautical mile of the coast but no Water Framework Directive assessment was uploaded. Check the site location and if it meets the requirements for a WFD assessment.'
}

export const mockMarineLicenceWithMarinePlanPolicies = {
  ...mockMarineLicenceApplication,
  marinePlanPolicyJob: 'ready',
  marinePlanPoliciesCount: 3,
  marinePlanPolicies: [
    {
      policyCode: 'SW-MPA-1',
      title: 'South West Marine protected areas 1',
      category: 'Environmental',
      policy: 'Marine protected area policy wording.'
    },
    {
      policyCode: 'SW-AGG-2',
      title: 'South West Aggregates 2',
      category: 'Economic',
      policy: 'Aggregates policy wording.'
    },
    {
      policyCode: 'SW-BIO-1',
      title: 'South West Biodiversity 1',
      category: 'Environmental',
      policy: 'Biodiversity policy wording.'
    }
  ]
}

export const withReadyToSend = (marineLicence) => {
  const marinePlanPoliciesCount = marineLicence.marinePlanPoliciesCount ?? 1
  return {
    ...marineLicence,
    taskList: { ...mockMarineLicenceTaskList },
    siteDetailsDataComplete: true,
    marinePlanPolicyJob: 'ready',
    marinePlanPoliciesCount,
    marinePlanPolicyResponseCount: marinePlanPoliciesCount
  }
}

export const mockFileUploadMarineLicence = {
  ...mockMarineLicenceApplication,
  siteDetails: [
    {
      activityDetails: [mockActivityDetails],
      coordinatesType: 'file',
      fileUploadType: 'kml',
      siteName: 'test site name',
      uploadedFile: {
        filename: 'test-upload-id'
      },
      s3Location: {
        checksumSha256: 'test-checksum',
        s3Bucket: 'test-bucket',
        s3Key: 'test-key'
      },
      geoJSON: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [-1.2345, 50.9876],
                  [-1.2335, 50.9876],
                  [-1.2335, 50.9886],
                  [-1.2345, 50.9886],
                  [-1.2345, 50.9876]
                ]
              ]
            }
          }
        ]
      }
    }
  ]
}

export const mockManualCoordinatesMarineLicence = {
  ...mockMarineLicenceApplication,
  siteDetails: [
    {
      coordinatesType: 'coordinates',
      siteName: 'Test site name'
    }
  ]
}

export const mockCircularMarineLicence = {
  ...mockMarineLicenceApplication,
  siteDetails: [
    {
      coordinatesType: 'coordinates',
      coordinatesEntry: 'single',
      coordinateSystem: 'wgs84',
      coordinates: { latitude: '55.123456', longitude: '55.123456' },
      circleWidth: '100',
      siteName: 'Circular Test Site'
    }
  ]
}

export const mockPolygonMarineLicence = {
  ...mockMarineLicenceApplication,
  siteDetails: [
    {
      coordinatesType: 'coordinates',
      coordinatesEntry: 'multiple',
      coordinateSystem: 'wgs84',
      coordinates: [
        { latitude: '55.123456', longitude: '55.123456' },
        { latitude: '33.987654', longitude: '33.987654' },
        { latitude: '78.123456', longitude: '78.123456' }
      ],
      siteName: 'Polygon Test Site'
    }
  ]
}

export const mockConsultation = {
  id: '6a1b2c3d4e5f6a7b8c9d0e3f',
  projectName: 'Test Marine Project',
  consultationType: CONSULTATION_TYPE_CODE.REQUEST_FOR_ADVICE,
  applicationReference: 'MLA/2026/10003',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-10-20T09:00:00.000Z',
  daysToRespondForConsultees: 27,
  closingDate: '2026-11-16T00:00:00.000Z',
  notes:
    'We would like your advice on the repairs.\nTell us about any timing restrictions.',
  assignedTo: '3f9c2a1e-0000-4000-8000-000000000001'
}

export const mockConsultationApplicationNotification = {
  id: '6a1b2c3d4e5f6a7b8c9d0e3f',
  projectName: 'Test Marine Project',
  consultationType: CONSULTATION_TYPE_CODE.APPLICATION_NOTIFICATION,
  applicationReference: 'MLA/2026/10003',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-10-20T09:00:00.000Z',
  daysToRespondForConsultees: 27,
  closingDate: '2026-11-16T00:00:00.000Z',
  notes:
    'We would like your advice on the repairs.\nTell us about any timing restrictions.',
  assignedTo: '3f9c2a1e-0000-4000-8000-000000000001'
}

export const mockAssignableUsers = {
  '3f9c2a1e-0000-4000-8000-000000000001': 'Casey Consultee',
  '3f9c2a1e-0000-4000-8000-000000000002': 'Advisor'
}

export const mockMarineLicenceWithConsultationApplication = {
  ...mockMarineLicenceApplication,
  consultation: mockConsultation
}

export const mockMarineLicenceWithConsultationApplicationNotification = {
  ...mockMarineLicenceApplication,
  consultation: mockConsultationApplicationNotification
}

export const createMockConsultation = (
  reference = '10001',
  overrides = {}
) => ({
  id: `id-${reference}`,
  projectName: `Project ${reference}`,
  applicationReference: `MLA/2026/${reference}`,
  marinePlanAreas: ['South inshore'],
  consultationType: 'REQUEST_FOR_ADVICE',
  consultationStatus: 'RESPONSE_NEEDED',
  consultationStartDate: '2026-11-06T09:00:00.000Z',
  daysToRespondForConsultees: 14,
  closingDate: '2026-11-20T00:00:00.000Z',
  ...overrides
})

export const mockConsultations = [
  {
    id: '6a1b2c3d4e5f6a7b8c9d0e1f',
    projectName: 'Harbour wall repair',
    consultationType: 'APPLICATION_NOTIFICATION',
    applicationReference: 'MLA/2026/10001',
    consultationStatus: 'RESPONSE_NEEDED',
    consultationStartDate: '2026-10-01T09:00:00.000Z'
  },
  {
    id: '6a1b2c3d4e5f6a7b8c9d0e2f',
    projectName: 'Slipway extension',
    consultationType: 'REQUEST_FOR_ADVICE',
    applicationReference: 'MLA/2026/10002',
    consultationStatus: 'NO_RESPONSE_NEEDED',
    consultationStartDate: '2026-10-12T09:00:00.000Z'
  }
]
