export const exemptionRoutes = {
  COORDINATES_TYPE_CHOICE:
    '/exemption/how-do-you-want-to-provide-the-coordinates',
  COORDINATES_ENTRY_CHOICE:
    '/exemption/how-do-you-want-to-enter-the-coordinates',
  MULTIPLE_SITES_CHOICE:
    '/exemption/does-your-project-involve-more-than-one-site',
  COORDINATE_SYSTEM_CHOICE: '/exemption/what-coordinate-system',
  CIRCLE_CENTRE_POINT: '/exemption/enter-the-coordinates-at-the-centre-point',
  ENTER_MULTIPLE_COORDINATES: '/exemption/enter-multiple-coordinates',
  REVIEW_SITE_DETAILS: '/exemption/review-site-details',
  PROJECT_NAME: '/exemption/project-name',
  PUBLIC_REGISTER: '/exemption/sharing-your-project-information-publicly',
  TASK_LIST: '/exemption/task-list',
  WIDTH_OF_SITE: '/exemption/width-of-site',
  CHOOSE_FILE_UPLOAD_TYPE: '/exemption/choose-file-type-to-upload',
  FILE_UPLOAD: '/exemption/upload-file',
  UPLOAD_AND_WAIT: '/exemption/upload-and-wait',
  ACTIVITY_DATES: '/exemption/activity-dates',
  ACTIVITY_DESCRIPTION: '/exemption/activity-description',
  CHECK_YOUR_ANSWERS: '/exemption/check-your-answers',
  VIEW_DETAILS: '/exemption/view-details',
  VIEW_DETAILS_INTERNAL_USER: '/view-details',
  VIEW_DETAILS_PUBLIC: '/exemption/view-public-details',
  CONFIRMATION: '/exemption/confirmation',
  SITE_DETAILS: '/exemption/site-details',
  SITE_NAME: '/exemption/site-name',
  SAME_ACTIVITY_DATES: '/exemption/same-activity-dates',
  SAME_ACTIVITY_DESCRIPTION: '/exemption/same-activity-description',
  DELETE_EXEMPTION: '/exemption/delete',
  WITHDRAW_EXEMPTION: '/exemption/withdraw',
  DELETE_SITE: '/exemption/delete-site',
  DELETE_ALL_SITES: '/exemption/delete-all-sites',
  COOKIES: '/help/cookies',
  PRIVACY: '/help/privacy',
  ADMIN_EXEMPTIONS: '/admin/exemptions',
  ADMIN_EMP: '/admin/emp',
  ADMIN_BACKFILL: '/admin/backfill-areas',
  ADMIN_REPORTS: '/admin/reports',
  EXEMPTION: '/exemption'
}

export const marineLicenceInvoicingRoutes = {
  MARINE_LICENCE_IS_INVOICE_ADDRESS_UK_OR_INTERNATIONAL:
    '/marine-licence/is-invoice-address-uk-or-international',
  MARINE_LICENCE_INVOICE_ADDRESS_POSTCODE_SEARCH:
    '/marine-licence/invoice-address-postcode-search',
  MARINE_LICENCE_CHOOSE_YOUR_ADDRESS: '/marine-licence/choose-your-address',
  MARINE_LICENCE_CONFIRM_ADDRESS: '/marine-licence/confirm-address',
  MARINE_LICENCE_UK_INVOICE_ADDRESS: '/marine-licence/uk-invoice-address',
  MARINE_LICENCE_INTERNATIONAL_INVOICE_ADDRESS:
    '/marine-licence/international-invoice-address',
  MARINE_LICENCE_INVOICE_CONTACT_DETAILS:
    '/marine-licence/invoice-contact-details',
  MARINE_LICENCE_INVOICE_PURCHASE_ORDER_DETAILS:
    '/marine-licence/purchase-order-details',
  MARINE_LICENCE_CHECK_INVOICING_DETAILS:
    '/marine-licence/check-invoicing-details'
}

export const marineLicenceRedactionRoutes = {
  MARINE_LICENCE_REDACTION_PREVIEW:
    '/marine-licence/redaction/{applicationReference}/preview',
  MARINE_LICENCE_REDACTION_REPLACE_DOCUMENT:
    '/marine-licence/redaction/{applicationReference}/replace-document',
  MARINE_LICENCE_REDACTION_UPLOAD_CONSTRUCTION_DRAWING:
    '/marine-licence/redaction/{applicationReference}/upload-construction-drawing',
  MARINE_LICENCE_REDACTION_UPLOAD_CONSTRUCTION_DRAWING_WAIT:
    '/marine-licence/redaction/{applicationReference}/upload-construction-drawing-wait',
  MARINE_LICENCE_REDACTION_WFD_FILE_UPLOAD:
    '/marine-licence/redaction/{applicationReference}/water-framework-directive-file-upload',
  MARINE_LICENCE_REDACTION_WFD_UPLOAD_AND_WAIT:
    '/marine-licence/redaction/{applicationReference}/water-framework-directive-upload-and-wait'
}
export const publicRegisterRoutes = {
  MARINE_LICENCE_PUBLIC_REGISTER_COMMENT:
    '/marine-licence/comment/{applicationReference}'
}

export const marineLicenceRoutes = {
  ...marineLicenceInvoicingRoutes,
  ...marineLicenceRedactionRoutes,
  ...publicRegisterRoutes,
  MARINE_LICENCE_ACTIVITY_DESCRIPTION: '/marine-licence/activity-description',
  MARINE_LICENCE_COMPLETION_DATE: '/marine-licence/completion-date',
  MARINE_LICENCE_CHECK_YOUR_ANSWERS: '/marine-licence/check-your-answers',
  MARINE_LICENCE_CONFIRMATION: '/marine-licence/confirmation',
  MARINE_LICENCE_APPLICATION_TRANSFERRED:
    '/marine-licence/application-transferred',
  MARINE_LICENCE_APPLICATION_REJECTED: '/marine-licence/application-rejected',
  MARINE_LICENCE_UPDATE_AND_RESUBMIT: '/marine-licence/update-and-resubmit',
  MARINE_LICENCE_PROJECT_NAME: '/marine-licence/application-name',
  MARINE_LICENCE_TASK_LIST: '/marine-licence/task-list',
  MARINE_LICENCE_DELETE: '/marine-licence/delete',
  MARINE_LICENCE_WITHDRAW: '/marine-licence/withdraw',
  MARINE_LICENCE_SPECIAL_LEGAL_POWERS: '/marine-licence/special-legal-powers',
  MARINE_LICENCE_OTHER_AUTHORITIES: '/marine-licence/other-authorities',
  MARINE_LICENCE_HARBOUR_AUTHORITY: '/marine-licence/harbour-authority',
  MARINE_LICENCE_PROJECT_BACKGROUND: '/marine-licence/proposed-works-summary',
  MARINE_LICENCE_SITE_DETAILS: '/marine-licence/site-details',
  MARINE_LICENCE_COORDINATES_TYPE_CHOICE:
    '/marine-licence/how-do-you-want-to-provide-the-coordinates',
  MARINE_LICENCE_CHOOSE_FILE_UPLOAD_TYPE:
    '/marine-licence/choose-file-type-to-upload',
  MARINE_LICENCE_PUBLIC_REGISTER:
    '/marine-licence/sharing-your-project-information-publicly',
  MARINE_LICENCE_PUBLIC_REGISTER_NATIONAL_SECURITY:
    '/marine-licence/withholding-information-national-security',
  MARINE_LICENCE_PUBLIC_REGISTER_COMMERCIAL_CONFIDENTIALITY:
    '/marine-licence/withholding-information-commercial-confidentiality',
  MARINE_LICENCE_PUBLIC_REGISTER_CHECK_ANSWERS:
    '/marine-licence/sharing-your-project-information-publicly-check-answers',
  MARINE_LICENCE_PUBLIC_CONSULTATION: '/marine-licence/public-consultation',
  MARINE_LICENCE_FILE_UPLOAD: '/marine-licence/upload-file',
  MARINE_LICENCE_SITE_NAME: '/marine-licence/site-name',
  MARINE_LICENCE_REVIEW_SITE_DETAILS: '/marine-licence/review-site-details',
  MARINE_LICENCE_TYPE_OF_ACTIVITY: '/marine-licence/type-of-activity',
  MARINE_LICENCE_SELECT_ACTIVITY:
    '/marine-licence/activity-details/{activityVariant}',
  MARINE_LICENCE_UPLOAD_AND_WAIT: '/marine-licence/upload-and-wait',
  MARINE_LICENCE_CSV_DOWNLOAD: '/marine-licence/location-csv-download',
  MARINE_LICENCE_VIEW_DETAILS: '/marine-licence/view-details',
  MARINE_LICENCE_WITHHOLDING_NOTIFICATION:
    '/marine-licence/withholding-notification',
  MARINE_LICENCE_VIEW_DETAILS_PUBLIC: '/marine-licence/view-public-details',
  MARINE_LICENCE_VIEW_DETAILS_INTERNAL_USER: '/marine-licence/redaction',
  MARINE_LICENCE_COORDINATES_ENTRY_CHOICE:
    '/marine-licence/how-do-you-want-to-enter-the-coordinates',
  MARINE_LICENCE_COORDINATE_SYSTEM_CHOICE:
    '/marine-licence/what-coordinate-system',
  MARINE_LICENCE_DURATION: '/marine-licence/activity-duration',
  MARINE_LICENCE_MONTHS_OF_ACTIVITY: '/marine-licence/months-of-activity',
  MARINE_LICENCE_CIRCLE_CENTRE_POINT:
    '/marine-licence/enter-the-coordinates-at-the-centre-point',
  MARINE_LICENCE_WORKING_HOURS: '/marine-licence/working-hours',
  MARINE_LICENCE_WIDTH_OF_SITE: '/marine-licence/width-of-site',
  MARINE_LICENCE_DELETE_ACTIVITY: '/marine-licence/delete-activity',
  MARINE_LICENCE_UPLOAD_CONSTRUCTION_DRAWING:
    '/marine-licence/upload-construction-drawing',
  MARINE_LICENCE_UPLOAD_CONSTRUCTION_DRAWING_WAIT:
    '/marine-licence/upload-construction-drawing-wait',
  MARINE_LICENCE_DELETE_CONSTRUCTION_DRAWING:
    '/marine-licence/delete-construction-drawing',
  MARINE_LICENCE_CONFIRM_CHANGE_ACTIVITY_TYPE:
    '/marine-licence/confirm-change-activity-type',
  MARINE_LICENCE_DELETE_SITE: '/marine-licence/delete-site',
  MARINE_LICENCE_CHANGE_SITE_LOCATION: '/marine-licence/change-site-location',
  MARINE_LICENCE_ENTER_MULTIPLE_COORDINATES:
    '/marine-licence/enter-multiple-coordinates',
  MARINE_LICENCE_DELETE_ALL_SITES: '/marine-licence/delete-all-sites',
  MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_BEFORE_YOU_START:
    '/marine-licence/water-framework-directive-before-you-start',
  MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_NAUTICAL_MILE:
    '/marine-licence/water-framework-directive-nautical-mile',
  MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_EXCLUDED_ACTIVITIES:
    '/marine-licence/water-framework-directive-excluded-activities',
  MARINE_LICENCE_PREFERRED_DATES: '/marine-licence/start-and-end-dates',
  MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_FILE_UPLOAD:
    '/marine-licence/water-framework-directive-file-upload',
  MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_UPLOAD_AND_WAIT:
    '/marine-licence/water-framework-directive-upload-and-wait',
  MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_REVIEW_YOUR_ANSWERS:
    '/marine-licence/water-framework-directive-review-your-answers',
  MARINE_LICENCE_SITE_NOTICE_DISPLAY: '/marine-licence/site-notice/display',
  MARINE_LICENCE_SITE_NOTICE_LOCATION_NAME:
    '/marine-licence/site-notice/location-name',
  MARINE_LICENCE_SITE_NOTICE_DATE_DISPLAYED:
    '/marine-licence/site-notice/date-displayed',
  MARINE_LICENCE_SITE_NOTICE_CLOSE_UP_PHOTO:
    '/marine-licence/site-notice/close-up-photo',
  MARINE_LICENCE_SITE_NOTICE_POSITION_PHOTO:
    '/marine-licence/site-notice/position-photo',
  MARINE_LICENCE_SITE_NOTICE_PHOTO_UPLOAD_AND_WAIT:
    '/marine-licence/site-notice/photo-upload-and-wait',
  MARINE_LICENCE_SITE_NOTICE_ADD_EVIDENCE:
    '/marine-licence/site-notice/display/add-evidence',
  MARINE_LICENCE_SITE_NOTICE_DELETE_LOCATION:
    '/marine-licence/{marineLicenceId}/delete-location',
  MARINE_LICENCE_SITE_NOTICE_RESUBMIT: '/marine-licence/site-notice/resubmit',
  MARINE_LICENCE_SITE_NOTICE_RESUBMIT_CLOSE_UP_PHOTO:
    '/marine-licence/site-notice/resubmit/close-up-photo',
  MARINE_LICENCE_SITE_NOTICE_RESUBMIT_POSITION_PHOTO:
    '/marine-licence/site-notice/resubmit/position-photo',
  MARINE_LICENCE_SITE_NOTICE_RESUBMIT_PHOTO_UPLOAD_AND_WAIT:
    '/marine-licence/site-notice/resubmit/photo-upload-and-wait',
  MARINE_LICENCE_SITE_NOTICE_PRINT: '/marine-licence/site-notice/print',
  MARINE_LICENCE_FEE_ESTIMATE: '/marine-licence/fee-estimate',
  MARINE_LICENCE_FEE_ESTIMATE_ARE_YOU_SURE:
    '/marine-licence/fee-estimate-are-you-sure',
  MARINE_LICENCE_CALCULATE_MARINE_PLAN_POLICIES:
    '/marine-licence/calculate-marine-plan-policies',
  MARINE_LICENCE_MARINE_PLAN_POLICY_GUIDANCE:
    '/marine-licence/marine-plan-policy-guidance',
  MARINE_LICENCE_MARINE_PLAN_POLICIES: '/marine-licence/marine-plan-policies',
  MARINE_LICENCE_MARINE_PLAN_POLICIES_HOLDING:
    '/marine-licence/marine-plan-policies-holding',
  MARINE_LICENCE_MARINE_PLAN_POLICY:
    '/marine-licence/marine-plan-policy/{policyCode}',
  MARINE_LICENCE_MARINE_PLAN_POLICY_SUPPORTING_DOCUMENT:
    '/marine-licence/marine-plan-policy/supporting-document-upload',
  MARINE_LICENCE_MARINE_PLAN_POLICY_SUPPORTING_DOCUMENT_UPLOAD_AND_WAIT:
    '/marine-licence/marine-plan-policy/supporting-document-upload-and-wait',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENT_TYPE:
    '/marine-licence/marine-plan-policy/supporting-document-type/{documentId}',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENT_POLICY:
    '/marine-licence/marine-plan-policy/supporting-document-policy/{documentId}',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENTS_REVIEW:
    '/marine-licence/marine-plan-policy/supporting-documents-review',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DELETE_SUPPORTING_DOCUMENT:
    '/marine-licence/marine-plan-policy/delete-supporting-document/{documentId}',
  MARINE_LICENCE_MARINE_PLAN_POLICY_UNLINK_SUPPORTING_DOCUMENTS:
    '/marine-licence/marine-plan-policy/delete-supporting-documents/{policyCode}'
}

export const marineLicenceConsultationDetailsRoutes = {
  MARINE_LICENCE_CONSULTATION_DETAILS:
    '/marine-licence/consultation-details/{marineLicenceId}',
  MARINE_LICENCE_NOTIFICATION_OF_APPLICATION:
    '/marine-licence/notification-of-application/{marineLicenceId}',
  MARINE_LICENCE_REQUEST_FOR_ADVICE:
    '/marine-licence/request-for-advice/{marineLicenceId}',
  MARINE_LICENCE_CONSULTATION_RESPONSE:
    '/marine-licence/consultation-response/{marineLicenceId}',
  MARINE_LICENCE_CONSULTATION_ASSIGN: '/marine-licence/assign-consultation',
  MARINE_LICENCE_CONSULTATION_UNASSIGN: '/marine-licence/unassign-consultation'
}

export const defraIdGuidanceRoutes = {
  WHO_IS_EXEMPTION_FOR: '/guidance/who-is-the-exemption-for',
  CHECK_SETUP_EMPLOYEE: '/guidance/check-setup-employee',
  CHECK_SETUP_CLIENT: '/guidance/check-setup-client',
  REGISTER_NEW_ORG: '/guidance/register-new-organisation',
  ADD_TO_ORG_ACCOUNT: '/guidance/add-to-org-account',
  ADD_TO_CLIENT_ACCOUNT: '/guidance/add-to-client-account'
}

export const postLoginRoutes = {
  CONFIRM_AGENT: '/confirm-agent',
  CONFIRM_EMPLOYEE: '/confirm-employee',
  CONFIRM_INDIVIDUAL: '/confirm-individual',
  GUIDANCE_INDIVIDUAL: '/need-to-create-defra-account-as-individual',
  GUIDANCE_ORG: '/need-to-create-defra-account-as-employee'
}

export const routes = {
  postLogin: postLoginRoutes,
  defraIdGuidance: defraIdGuidanceRoutes,
  ...exemptionRoutes,
  AUTH_DEFRA_ID_CALLBACK: '/signin-oidc',
  AUTH_ENTRA_ID_CALLBACK: '/auth',
  SIGNIN: '/signin',
  SIGNIN_ENTRA: '/signin-entra',
  SIGN_OUT: '/sign-out',
  CHANGE_ORGANISATION: '/change-organisation',
  DASHBOARD: '/submissions',
  CONSULTATIONS: '/consultations',
  SERVICE_HOME: '/home',
  COOKIES: '/help/cookies',
  PRIVACY: '/help/privacy',
  PUBLIC_REGISTER_BROWSE: '/public-register',
  DECLARATION: '/declaration',
  IAT_START: '/journey/self-service/start',
  IAT_INVALID: '/journey/self-service/invalid',
  IAT_QUESTION: '/journey/self-service/c/{slug}/{questionPath*}',
  IAT_OUTCOME: '/journey/self-service/c/{slug}/outcome/{outcomePath*}',
  IAT_OUTCOME_VIEW_ANSWERS:
    '/journey/self-service/c/{slug}/view-answers/{outcomeTypeId}/{outcomePath*}',
  IAT_OUTCOME_CONTINUE:
    '/journey/self-service/c/{slug}/continue/{outcomeTypeId}/{outcomePath*}',
  OUTCOME_DOCUMENT: '/journey/self-service/outcome-document/{slug}'
}

export const entraIdRoutes = [
  routes.VIEW_DETAILS_INTERNAL_USER,
  routes.ADMIN_BACKFILL,
  routes.ADMIN_EMP,
  routes.ADMIN_REPORTS,
  marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_INTERNAL_USER,
  marineLicenceRoutes.MARINE_LICENCE_CSV_DOWNLOAD,
  routes.ADMIN_EXEMPTIONS
]

export const isEntraIdRoute = (route) => {
  if (!route) {
    return false
  }
  return entraIdRoutes.some((r) => r === route || route?.startsWith(r))
}

export const redirectPathCacheKey = 'redirectPath'

export const changeOrganisationQueryParam = 'change-organisation'

export const apiRoutes = {
  SUBMIT_EXEMPTION: '/exemption/submit',
  ADD_ACTIVITY_TO_SITE: '/marine-licence/add-activity-details',
  SUBMIT_MARINE_LICENCE: '/marine-licence/submit',
  UPDATE_MARINE_LICENCE_SITE: '/marine-licence/site',
  UPDATE_MARINE_LICENCE_SITE_DETAILS: '/marine-licence/site-details',
  MARINE_LICENCE_PROJECT_BACKGROUND: '/marine-licence/project-background',
  DELETE_ACTIVITY_FROM_SITE: '/marine-licence/delete-activity-details',
  ADD_CONSTRUCTION_DRAWING: '/marine-licence/add-construction-drawing',
  UPDATE_CONSTRUCTION_DRAWING: '/marine-licence/update-construction-drawing',
  DELETE_CONSTRUCTION_DRAWING: '/marine-licence/delete-construction-drawing',
  DELETE_CONSTRUCTION_DRAWINGS: '/marine-licence/delete-construction-drawings',
  GENERATE_COORDINATES_CSV:
    '/marine-licence/{marineLicenceId}/generate-coordinates-csv',
  UPDATE_FEE_ESTIMATE: '/marine-licence/fee-estimate',
  UPDATE_PREFERRED_DATES: '/marine-licence/preferred-dates',
  UPDATE_INVOICING: '/marine-licence/invoicing',
  UPDATE_WATER_FRAMEWORK_DIRECTIVE: '/marine-licence/water-framework-directive',
  CALCULATE_MARINE_PLAN_POLICIES:
    '/marine-licence/calculate-marine-plan-policies',
  MARINE_LICENCE_MARINE_PLAN_POLICY_RESPONSE:
    '/marine-licence/marine-plan-policy-response',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENT:
    '/marine-licence/marine-plan-policy-document',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENT_TYPE:
    '/marine-licence/marine-plan-policy-document-type',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DOCUMENT_LINKS:
    '/marine-licence/marine-plan-policy-document-links',
  MARINE_LICENCE_MARINE_PLAN_POLICY_DELETE_DOCUMENT:
    '/marine-licence/delete-marine-plan-policy-document',
  CONFIRM_SITE_DETAILS: '/marine-licence/confirm-site-details',
  CONFIRM_PUBLIC_REGISTER: '/marine-licence/confirm-public-register',
  COPY_MARINE_LICENCE: '/marine-licence/copy-marine-licence',
  REDACT_TEXT: '/marine-licence/redact-text',
  GET_USER_NAMES: '/projects/users',
  RESOLVE_APPLICATION_TASK:
    '/marine-licence/{marineLicenceId}/application-tasks/{taskId}/resolve',
  UPDATE_SITE_NOTICE_EVIDENCE: '/marine-licence/update-site-notice-evidence',
  ADD_SITE_NOTICE_EVIDENCE: '/marine-licence/add-site-notice-evidence',
  DELETE_SITE_NOTICE_EVIDENCE: '/marine-licence/delete-site-notice-evidence',
  GET_CONSULTATION: '/marine-licence/consultation/{marineLicenceId}',
  UPDATE_CONSULTATION_REQUEST: '/marine-licence/update-consultation-request',
  UPDATE_SITE_NOTICE_RESUBMISSION:
    '/marine-licence/update-site-notice-resubmission',
  GET_CONSULTATIONS: '/marine-licence/consultations',
  GET_CONSULTATION_USERS: '/marine-licence/consultations/assignable-users',
  ASSIGN_CONSULTATION: '/marine-licence/assign-consultation'
}
