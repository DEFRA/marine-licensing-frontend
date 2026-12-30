import path from 'node:path'
import { readFileSync } from 'node:fs'

import { config } from '#src/config/config.js'
import { buildNavigation } from '#src/config/nunjucks/context/build-navigation.js'
import {
  marineLicenceRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import {
  areAnalyticsCookiesAccepted,
  areCookiePreferencesSet
} from '#src/server/common/helpers/cookie-preferences.js'
import { getContentGroup } from '#src/server/common/helpers/content-group.js'
import { getExemptionCache } from '#src/server/common/helpers/exemptions/session-cache/utils.js'
import { getMarineLicenceCache } from '#src/server/common/helpers/marine-licence/session-cache/utils.js'

const assetPath = config.get('assetPath')
const manifestPath = path.join(
  config.get('root'),
  '.public/assets-manifest.json'
)
let webpackManifest

const hideNavigationRoutes = new Set([
  ...Object.values(routes.postLogin),
  routes.IAT_START
])

const hideNavigationRoutesExemptions = new Set([routes.PROJECT_NAME])

const hideNavigationRoutesMarineLicence = new Set([
  marineLicenceRoutes.MARINE_LICENCE_PROJECT_NAME
])

const hideNavigationRoutesMarineLicenceAlways = new Set([
  marineLicenceRoutes.MARINE_LICENCE_CALCULATE_MARINE_PLAN_POLICIES,
  marineLicenceRoutes.MARINE_LICENCE_UPLOAD_AND_WAIT,
  marineLicenceRoutes.MARINE_LICENCE_WATER_FRAMEWORK_DIRECTIVE_UPLOAD_AND_WAIT,
  marineLicenceRoutes.MARINE_LICENCE_MARINE_PLAN_POLICY_GUIDANCE
])

const hideNavigationRoutesExemptionAlways = new Set([routes.UPLOAD_AND_WAIT])

const isMarineLicencePath = (pagePath = '') => {
  return (
    pagePath.startsWith('/marine-licence') ||
    pagePath ===
      marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_INTERNAL_USER ||
    pagePath === routes.defraIdGuidance.SELF_SERVICE_MARINE_LICENCE
  )
}

const getSurveyUrls = (request) => {
  const journey = isMarineLicencePath(request?.path)
    ? 'marineLicence'
    : 'exemption'

  return {
    midJourney: config.get(`survey.${journey}.midJourneyUrl`),
    confirmation: config.get(`survey.${journey}.confirmationUrl`)
  }
}

const isRouteNavigationHidden = (request) => {
  const { path: pagePath } = request

  try {
    if (pagePath.includes('/exemption')) {
      if (hideNavigationRoutesExemptionAlways.has(pagePath)) {
        return true
      }
      const exemption = getExemptionCache(request)
      return hideNavigationRoutesExemptions.has(pagePath) && !exemption?.id
    }

    if (pagePath.includes('/marine-licence')) {
      if (hideNavigationRoutesMarineLicenceAlways.has(pagePath)) {
        return true
      }
      const marineLicence = getMarineLicenceCache(request)
      return (
        hideNavigationRoutesMarineLicence.has(pagePath) && !marineLicence?.id
      )
    }

    return hideNavigationRoutes.has(pagePath)
  } catch {
    return false
  }
}

export function context(request) {
  if (!webpackManifest) {
    try {
      webpackManifest = JSON.parse(readFileSync(manifestPath, 'utf-8'))
    } catch {
      request.logger.error(`Webpack ${path.basename(manifestPath)} not found`)
    }
  }

  const isProjectNameLandingPage = isRouteNavigationHidden(request)

  const navigation = isRouteNavigationHidden(request)
    ? []
    : buildNavigation(request)

  const serviceUrl = isProjectNameLandingPage ? '' : '/'
  const analyticsEnabled = areAnalyticsCookiesAccepted(request)
  const cookiePreferencesSet = areCookiePreferencesSet(request)
  const isAuthenticated = request?.auth?.isAuthenticated ?? false

  return {
    assetPath: `${assetPath}/assets`,
    serviceName: config.get('serviceName'),
    serviceUrl,
    breadcrumbs: [],
    navigation,
    isAuthenticated,
    analyticsEnabled,
    surveyUrls: getSurveyUrls(request),
    clarityProjectId: config.get('clarityProjectId'),
    googleTagManagerKey: config.get('googleTagManagerKey'),
    contentGroup: getContentGroup(request?.route?.path),
    cookiePreferencesSet,
    enableBrowserLogging: config.get('enableBrowserLogging'),
    getAssetPath(asset) {
      const webpackAssetPath = webpackManifest?.[asset]
      return `${assetPath}/${webpackAssetPath ?? asset}`
    }
  }
}
