import { vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { setupTestServer } from '~/tests/integration/shared/test-setup-helpers.js'
import { makeGetRequest } from '~/src/server/test-helpers/server-requests.js'
import { routes } from '~/src/server/common/constants/routes.js'
import { config } from '~/src/config/config.js'

const overrides = vi.hoisted(() => ({
  googleTagManagerKey: 'GTM-TEST123',
  clarityProjectId: ''
}))

vi.mock('~/src/config/config.js', async () => {
  const actualConfig = await vi.importActual('~/src/config/config.js')
  return {
    config: {
      ...actualConfig.config,
      get: vi.fn((key) =>
        key in overrides ? overrides[key] : actualConfig.config.get(key)
      )
    }
  }
})

const cookieHeader = (analytics) => {
  const policy = Buffer.from(
    JSON.stringify({ essential: true, analytics, timestamp: 1 })
  ).toString('base64')
  return `cookies_policy=${policy}; cookies_preferences_set=true`
}

const globalsScript = (document) =>
  Array.from(document.querySelectorAll('script')).find((script) =>
    script.textContent.includes('window.ANALYTICS_ENABLED')
  )

describe('Data layer values in the page head', () => {
  const getServer = setupTestServer()

  beforeEach(async () => {
    const actualConfig = await vi.importActual('~/src/config/config.js')
    overrides.googleTagManagerKey = 'GTM-TEST123'
    overrides.clarityProjectId = ''
    config.get.mockImplementation((key) =>
      key in overrides ? overrides[key] : actualConfig.config.get(key)
    )
  })

  const load = async (url, expectedStatus = statusCodes.ok) => {
    const response = await makeGetRequest({
      server: getServer(),
      url,
      headers: { cookie: cookieHeader(true) }
    })
    expect(response.statusCode).toBe(expectedStatus)
    return {
      response,
      script: globalsScript(new JSDOM(response.result).window.document)
    }
  }

  test("pushes the service values and the page's content group", async () => {
    const { script } = await load(routes.PRIVACY)

    expect(script.textContent).toContain(
      "primary_publishing_organisation: 'marine management organisation',"
    )
    expect(script.textContent).toContain("service_team: 'marine licensing',")
    expect(script.textContent).toContain(
      "service_name: 'get permission for marine work',"
    )
    expect(script.textContent).toContain('content_group: "help"')
  })

  test('pushes after the consent update and before the container loads', async () => {
    const { response } = await load(routes.PRIVACY)
    const page = response.result

    const consentUpdate = page.indexOf("gtag('consent', 'update'")
    const push = page.indexOf('primary_publishing_organisation')
    const container = page.indexOf('googletagmanager.com/gtm.js')

    expect(consentUpdate).toBeGreaterThan(-1)
    expect(consentUpdate).toBeLessThan(push)
    expect(push).toBeLessThan(container)
  })

  test('pushes exactly once', async () => {
    const { script } = await load(routes.PRIVACY)

    expect(
      script.textContent.split('primary_publishing_organisation')
    ).toHaveLength(2)
  })

  test('reports an unknown page under a journey as other', async () => {
    const { script } = await load(
      '/exemption/no-such-page',
      statusCodes.notFound
    )

    expect(script.textContent).toContain('content_group: "other"')
  })

  test('pushes nothing when no container key is configured', async () => {
    overrides.googleTagManagerKey = ''

    const { script } = await load(routes.PRIVACY)

    expect(script.textContent).not.toContain('content_group')
  })
})
