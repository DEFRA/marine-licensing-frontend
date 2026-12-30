import { config } from '#src/config/config.js'
import { isMcmsHost } from './is-mcms-host.js'

const NEW_DOC_PATH =
  /^\/journey\/self-service\/outcome-document\/[A-Za-z0-9_-]+$/
const MCMS_DOC_PATH =
  /^\/[^/]+\/journey\/self-service\/outcome-document\/[A-Za-z0-9_-]+$/

function appHost() {
  try {
    return new URL(config.get('appBaseUrl')).host
  } catch {
    return null
  }
}

function isOwnHost(host) {
  return host === appHost()
}

export function validatePdfDownloadUrl(value, helpers) {
  const INVALID = 'any.invalid'
  let url
  try {
    url = new URL(value)
  } catch {
    return helpers.error(INVALID)
  }
  if (isMcmsHost(url.host)) {
    if (url.protocol !== 'https:') {
      return helpers.error(INVALID)
    }
    if (!MCMS_DOC_PATH.test(url.pathname)) {
      return helpers.error(INVALID)
    }
    return value
  }
  if (isOwnHost(url.host)) {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return helpers.error(INVALID)
    }
    if (!NEW_DOC_PATH.test(url.pathname)) {
      return helpers.error(INVALID)
    }
    return value
  }
  return helpers.error(INVALID)
}
