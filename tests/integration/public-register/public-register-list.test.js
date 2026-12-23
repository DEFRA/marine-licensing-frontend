// @vitest-environment jsdom
import { vi } from 'vitest'
import Wreck from '@hapi/wreck'
import { getByRole, getByText } from '@testing-library/dom'
import { runAxeChecks } from '~/.vite/axe-helper.js'
import { config } from '~/src/config/config.js'
import { routes } from '~/src/server/common/constants/routes.js'
import { setupTestServer } from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage } from '~/tests/integration/shared/app-server.js'

const marineLicence = {
  recordType: 'marine-licence',
  recordId: '6af488a086d0d0ffbf19d2c4',
  recordReference: 'MLA/2026/10002',
  projectName: 'Harbour wall repairs',
  marinePlanAreas: ['South Inshore'],
  activities: ['Maintenance of existing marine works'],
  closingDate: '2099-01-31T00:00:00.000Z'
}

describe('Public register list page', () => {
  beforeAll(() => {
    config.set('publicRegister.enabled', true)
  })
  const getServer = setupTestServer()

  const load = (payload, url = routes.PUBLIC_REGISTER_BROWSE) => {
    vi.spyOn(Wreck, 'get').mockResolvedValue({ payload })
    return loadPage({ requestUrl: url, server: getServer() })
  }

  test('lists each application with a link to its public details', async () => {
    const document = await load([marineLicence])

    expect(getByText(document, '1 application')).toBeInTheDocument()
    expect(
      getByRole(document, 'link', { name: 'Harbour wall repairs' })
    ).toHaveAttribute(
      'href',
      '/marine-licence/view-public-details/MLA-2026-10002'
    )
    expect(getByText(document, 'South Inshore')).toBeInTheDocument()
    expect(getByText(document, '31 January 2099')).toBeInTheDocument()
    await runAxeChecks(document.documentElement)
  })

  test('links the default sort without a query parameter', async () => {
    const document = await load([marineLicence])

    expect(
      getByRole(document, 'link', { name: 'Closing date' })
    ).toHaveAttribute('href', routes.PUBLIC_REGISTER_BROWSE)
    expect(
      getByRole(document, 'link', { name: 'Recently published' })
    ).toHaveAttribute(
      'href',
      `${routes.PUBLIC_REGISTER_BROWSE}?sort=recentlyPublished`
    )
  })

  test.each([
    [routes.PUBLIC_REGISTER_BROWSE, 'Closing date', 'Recently published'],
    [
      `${routes.PUBLIC_REGISTER_BROWSE}?sort=recentlyPublished`,
      'Recently published',
      'Closing date'
    ]
  ])('at %s marks "%s" as the current sort', async (url, current, other) => {
    const document = await load([marineLicence], url)

    expect(getByRole(document, 'link', { name: current })).toHaveAttribute(
      'aria-current',
      'true'
    )
    expect(getByRole(document, 'link', { name: other })).not.toHaveAttribute(
      'aria-current'
    )
  })

  test('shows an empty state when nothing is published', async () => {
    const document = await load([])

    expect(
      getByRole(document, 'heading', { name: 'No published applications' })
    ).toBeInTheDocument()
  })

  test('shows an error when the register cannot be loaded', async () => {
    vi.spyOn(Wreck, 'get').mockRejectedValue(new Error('down'))
    const document = await loadPage({
      requestUrl: routes.PUBLIC_REGISTER_BROWSE,
      server: getServer()
    })

    expect(
      getByRole(document, 'heading', {
        name: 'Unable to load the public register'
      })
    ).toBeInTheDocument()
  })
})
