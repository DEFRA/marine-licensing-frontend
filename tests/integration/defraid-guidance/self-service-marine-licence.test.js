import { JSDOM } from 'jsdom'
import { getByRole, queryByRole } from '@testing-library/dom'
import { config } from '~/src/config/config.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { routes } from '~/src/server/common/constants/routes.js'
import { setupTestServer } from '~/tests/integration/shared/test-setup-helpers.js'
import { makeGetRequest } from '~/src/server/test-helpers/server-requests.js'
import { mcmsAnswersDownloadUrl } from '~/src/server/test-helpers/mocks/mcms.js'

const url = routes.defraIdGuidance.SELF_SERVICE_MARINE_LICENCE
const pdfLinkName = 'Download a PDF record of your answers'
const answersLinkName = 'View answers (opens in a new tab)'
const ownAnswersUrl = `http://localhost:3000/journey/self-service/outcome-document/${'B'.repeat(22)}`

const handoffUrl = (overrides = {}, path = url) =>
  `${path}?${new URLSearchParams({
    FAST_TRACK: 'true',
    outcomeType: 'WO_FAST_TRACK_MLA',
    pdfDownloadUrl: mcmsAnswersDownloadUrl,
    ACTIVITY_TYPE: 'DREDGE',
    ...overrides
  })}`

const setFlag = (enabled) => {
  let previous

  beforeAll(() => {
    previous = config.get('selfServiceMarineLicence.enabled')
    config.set('selfServiceMarineLicence.enabled', enabled)
  })

  afterAll(() => {
    config.set('selfServiceMarineLicence.enabled', previous)
  })
}

const toDocument = (response) => new JSDOM(response.result).window.document

const sessionCookie = (response) =>
  [response.headers['set-cookie']]
    .flat()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')

describe('Self-service marine licence start page', () => {
  setFlag(true)
  const getServer = setupTestServer()

  const get = (requestUrl, headers) =>
    makeGetRequest({ server: getServer(), url: requestUrl, headers })

  test('shows the page for a valid hand-off', async () => {
    const response = await get(handoffUrl())

    expect(response.statusCode).toBe(statusCodes.ok)
    const document = toDocument(response)
    expect(
      getByRole(document, 'heading', {
        level: 1,
        name: 'You need a marine licence'
      })
    ).toBeInTheDocument()

    const text = document.querySelector('main').textContent
    expect(text).toContain('costs £50')
    expect(text).toContain('within 12 months of your licence being issued')
    expect(text).toContain('within 3 months')
    expect(text).toContain('at least 24 hours before your activity starts')
    expect(text).toContain('self-service marine licence')
  })

  test('links the feedback banner to the marine licence survey', async () => {
    const document = toDocument(await get(handoffUrl()))

    const banner = document.querySelector('.govuk-phase-banner')
    expect(getByRole(banner, 'link', { name: /feedback/i })).toHaveAttribute(
      'href',
      config.get('survey.marineLicence.midJourneyUrl')
    )
  })

  test('Continue does not lead anywhere yet', async () => {
    const document = toDocument(await get(handoffUrl()))

    expect(getByRole(document, 'button', { name: 'Continue' })).toHaveAttribute(
      'href',
      '#'
    )
  })

  test('links to the PDF for an MCMS hand-off', async () => {
    const document = toDocument(await get(handoffUrl()))

    expect(getByRole(document, 'link', { name: pdfLinkName })).toHaveAttribute(
      'href',
      mcmsAnswersDownloadUrl
    )
    expect(
      queryByRole(document, 'link', { name: answersLinkName })
    ).not.toBeInTheDocument()
  })

  test('links to the answers page for a hand-off from this service', async () => {
    const document = toDocument(
      await get(handoffUrl({ pdfDownloadUrl: ownAnswersUrl }))
    )

    const link = getByRole(document, 'link', { name: answersLinkName })
    expect(link).toHaveAttribute('href', ownAnswersUrl)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(
      queryByRole(document, 'link', { name: pdfLinkName })
    ).not.toBeInTheDocument()
  })

  test('shows the page to a signed-out user', async () => {
    const response = await getServer().inject({
      method: 'GET',
      url: handoffUrl()
    })

    expect(response.statusCode).toBe(statusCodes.ok)
  })

  test('shows the page to a signed-in user', async () => {
    const response = await get(handoffUrl())

    expect(response.statusCode).toBe(statusCodes.ok)
  })

  test('accepts a trailing slash before the query', async () => {
    const response = await get(handoffUrl({}, `${url}/`))

    expect(response.statusCode).toBe(statusCodes.ok)
  })

  test('shows the page again on refresh without the query', async () => {
    const first = await get(handoffUrl())

    const response = await get(url, { cookie: sessionCookie(first) })

    expect(response.statusCode).toBe(statusCodes.ok)
    expect(
      getByRole(toDocument(response), 'link', { name: pdfLinkName })
    ).toHaveAttribute('href', mcmsAnswersDownloadUrl)
  })

  test('redirects home with no hand-off', async () => {
    const response = await get(url)

    expect(response.statusCode).toBe(statusCodes.redirect)
    expect(response.headers.location).toBe(routes.SERVICE_HOME)
  })

  test('ignores unrelated parameters', async () => {
    const first = await get(handoffUrl())

    const response = await get(`${url}?utm_source=x`, {
      cookie: sessionCookie(first)
    })

    expect(response.statusCode).toBe(statusCodes.ok)
    expect(
      getByRole(toDocument(response), 'link', { name: pdfLinkName })
    ).toHaveAttribute('href', mcmsAnswersDownloadUrl)
  })

  test('redirects home for an invalid hand-off, even with one saved', async () => {
    const first = await get(handoffUrl())
    const cookie = sessionCookie(first)

    const invalid = await get(handoffUrl({ FAST_TRACK: 'false' }), { cookie })

    expect(invalid.statusCode).toBe(statusCodes.redirect)
    expect(invalid.headers.location).toBe(routes.SERVICE_HOME)

    const response = await get(url, { cookie })

    expect(response.statusCode).toBe(statusCodes.ok)
    expect(
      getByRole(toDocument(response), 'link', { name: pdfLinkName })
    ).toHaveAttribute('href', mcmsAnswersDownloadUrl)
  })
})

describe('Self-service marine licence start page with the flag off', () => {
  setFlag(false)
  const getServer = setupTestServer()

  test('returns 404', async () => {
    const response = await makeGetRequest({
      server: getServer(),
      url: handoffUrl()
    })

    expect(response.statusCode).toBe(statusCodes.notFound)
  })
})
