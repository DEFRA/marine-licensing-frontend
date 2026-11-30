import { config } from '~/src/config/config.js'
import { createServer } from '~/src/server/index.js'
import { routes } from '~/src/server/common/constants/routes.js'
import { findContentGroup } from '~/src/server/common/helpers/content-group.js'

const featureFlags = [
  'selfService.enabled',
  'publicRegister.enabled',
  'marineLicence.enabled'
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
  let server
  const previousFlags = {}

  beforeAll(async () => {
    for (const flag of featureFlags) {
      previousFlags[flag] = config.get(flag)
      config.set(flag, true)
    }
    server = await createServer()
    await server.initialize()
  })

  afterAll(async () => {
    await server?.stop()
    for (const flag of featureFlags) {
      config.set(flag, previousFlags[flag])
    }
  })

  test('every page route has a content group', () => {
    const uncategorised = server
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
