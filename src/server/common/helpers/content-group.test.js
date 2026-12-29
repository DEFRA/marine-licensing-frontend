import {
  marineLicenceConsultationDetailsRoutes,
  marineLicenceRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import {
  contentGroups,
  findContentGroup,
  getContentGroup
} from './content-group.js'

describe('content groups', () => {
  test.each([
    [`${routes.VIEW_DETAILS}/{exemptionId}`, 'view details'],
    [`${routes.VIEW_DETAILS_PUBLIC}/{exemptionId}`, 'view details'],
    [`${routes.VIEW_DETAILS_INTERNAL_USER}/{exemptionId}`, 'view details'],
    [routes.TASK_LIST, 'exemption'],
    [
      `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/{marineLicenceId}`,
      'view details'
    ],
    [
      `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/{applicationReference}`,
      'view details'
    ],
    [
      `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_INTERNAL_USER}/{applicationReference}`,
      'admin'
    ],
    [marineLicenceRoutes.MARINE_LICENCE_REDACTION_PREVIEW, 'admin'],
    [
      `${marineLicenceRoutes.MARINE_LICENCE_CSV_DOWNLOAD}/{marineLicenceId}`,
      'admin'
    ],
    [
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_DETAILS,
      'consultation'
    ],
    [
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_NOTIFICATION_OF_APPLICATION,
      'consultation'
    ],
    [
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_REQUEST_FOR_ADVICE,
      'consultation'
    ],
    [
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_RESPONSE,
      'consultation'
    ],
    [
      marineLicenceConsultationDetailsRoutes.MARINE_LICENCE_CONSULTATION_ASSIGN,
      'consultation'
    ],
    [routes.CONSULTATIONS, 'consultation'],
    [
      marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMENT,
      'public register'
    ],
    [marineLicenceRoutes.MARINE_LICENCE_TASK_LIST, 'marine licence'],
    [marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY, 'marine licence'],
    [routes.IAT_START, 'iat'],
    [routes.OUTCOME_DOCUMENT, 'iat'],
    [routes.SERVICE_HOME, 'home'],
    [routes.DASHBOARD, 'submission'],
    [routes.PUBLIC_REGISTER_BROWSE, 'public register'],
    [routes.defraIdGuidance.WHO_IS_EXEMPTION_FOR, 'guidance'],
    [routes.COOKIES, 'help'],
    [routes.ADMIN_EXEMPTIONS, 'admin'],
    [routes.DECLARATION, 'other'],
    [routes.postLogin.CONFIRM_EMPLOYEE, 'other'],
    ['/about', 'other'],
    ['/{any*}', 'other']
  ])('%s is in the %s group', (routePath, expected) => {
    expect(getContentGroup(routePath)).toBe(expected)
  })

  test('returns other for a missing route path', () => {
    expect(getContentGroup(undefined)).toBe('other')
    expect(getContentGroup('')).toBe('other')
  })

  test('matches whole path segments only', () => {
    expect(findContentGroup('/exemptions')).toBeUndefined()
    expect(findContentGroup('/homeowners')).toBeUndefined()
  })

  test('returns undefined for routes with no rule', () => {
    expect(findContentGroup(routes.SIGN_OUT)).toBeUndefined()
  })

  test('exposes only the agreed values', () => {
    expect(Object.values(contentGroups).sort()).toEqual(
      [
        'home',
        'submission',
        'exemption',
        'marine licence',
        'iat',
        'consultation',
        'public register',
        'view details',
        'guidance',
        'help',
        'admin',
        'other'
      ].sort()
    )
  })
})
