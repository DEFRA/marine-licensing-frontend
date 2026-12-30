import { config } from '#src/config/config.js'
import { routes } from '#src/server/common/constants/routes.js'
import { AUTH_STRATEGIES } from '#src/server/common/constants/auth.js'
import { getAuthProvider } from '#src/server/common/helpers/authenticated-requests.js'
import { isConsulteeUser } from '#src/server/common/helpers/user-session-utils.js'

const getNavItem = (request, text, href) => ({
  text,
  href,
  active:
    request?.path === href || Boolean(request?.path?.startsWith(`${href}/`))
})

export const buildNavigation = (request) => {
  const { accountManagementUrl } = config.get('defraId')

  const authProvider = getAuthProvider(request)

  if (authProvider === AUTH_STRATEGIES.DEFRA_ID) {
    const primaryItems = isConsulteeUser(request)
      ? [getNavItem(request, 'Consultations', routes.CONSULTATIONS)]
      : [
          getNavItem(request, 'Home', routes.SERVICE_HOME),
          getNavItem(request, 'Submissions', routes.DASHBOARD)
        ]

    return [
      ...primaryItems,
      {
        text: 'Defra account',
        href: accountManagementUrl
      },
      {
        text: 'Sign out',
        href: routes.SIGN_OUT
      }
    ]
  }

  return []
}
