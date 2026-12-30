import { config } from '~/src/config/config.js'
import { routes } from '~/src/server/common/constants/routes.js'
import { findContentGroup } from '~/src/server/common/helpers/content-group.js'
import { setupTestServer } from '~/tests/integration/shared/test-setup-helpers.js'

const featureFlags = [
  'selfService.enabled',
  'publicRegister.enabled',
  'marineLicence.enabled',
  'selfServiceMarineLicence.enabled'
]

const routesWithoutPages = new Set([
  '/',
  '/health',
  '/favicon.ico',
  `${config.get('assetPath')}/{param*}`,
  routes.SIGNIN,
  routes.SIGNIN_ENTRA,
  routes.SIGN_OUT,
  routes.CHANGE_ORGANISATION,
  routes.AUTH_DEFRA_ID_CALLBACK,
  routes.AUTH_ENTRA_ID_CALLBACK
])

describe('Content group coverage', () => {
  const previousFlags = {}

  beforeAll(() => {
    for (const flag of featureFlags) {
      previousFlags[flag] = config.get(flag)
      config.set(flag, true)
    }
  })

  afterAll(() => {
    for (const flag of featureFlags) {
      config.set(flag, previousFlags[flag])
    }
  })

  const getServer = setupTestServer()

  test('every page route has a content group', () => {
    const uncategorised = getServer()
      .table()
      .filter(({ method }) => method === 'get')
      .map(({ path }) => path)
      .filter((path) => !routesWithoutPages.has(path))
      .filter((path) => !findContentGroup(path))

    expect(
      uncategorised,
      'Add a rule for these routes in content-group.js'
    ).toEqual([])
  })
})
