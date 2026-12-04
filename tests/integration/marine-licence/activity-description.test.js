import { getByRole, getByText, queryByText } from '@testing-library/dom'
import { marineLicenceRoutes } from '~/src/server/common/constants/routes.js'
import {
  mockMarineLicence,
  setupTestServer
} from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage, submitForm } from '~/tests/integration/shared/app-server.js'
import { makePostRequest } from '~/src/server/test-helpers/server-requests.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { mockMarineLicenceApplication } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import { validateErrors } from '~/tests/integration/shared/expect-utils.js'

describe('Activity description (marine licence)', () => {
  const getServer = setupTestServer()
  const pageUrl = `${marineLicenceRoutes.MARINE_LICENCE_ACTIVITY_DESCRIPTION}?site=1&activity=1`
  const expectedBackLink = `${marineLicenceRoutes.MARINE_LICENCE_REVIEW_SITE_DETAILS}#activity-details-site-1-activity-1`

  test('page elements', async () => {
    mockMarineLicence(mockMarineLicenceApplication)

    const document = await loadPage({
      requestUrl: pageUrl,
      server: getServer()
    })

    expect(
      getByText(document, mockMarineLicenceApplication.projectName)
    ).toBeInTheDocument()

    expect(getByText(document, 'Site 1 - Activity 1')).toBeInTheDocument()

    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      expectedBackLink
    )

    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      'Activity description'
    )
    const textbox = getByRole(document, 'textbox', {
      name: "Describe how you'll carry out this activity"
    })
    expect(textbox).toHaveAttribute('id', 'activityDescription')
    expect(textbox).toHaveAttribute('rows', '8')
    expect(
      getByText(document, 'Enter a maximum of 2,000 characters')
    ).toBeInTheDocument()

    expect(
      getByRole(document, 'heading', { name: 'What to include' })
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'heading', {
        name: 'If some details are not confirmed yet'
      })
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        "Tell us step by step how you'll carry out this activity. This is sometimes called a methodology."
      )
    ).toBeInTheDocument()
    expect(
      getByText(document, 'Activity description examples')
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'Up to 15 timber fenders and their fixings will be removed from the quay face, one at a time, at low tide.'
      )
    ).toBeInTheDocument()
    expect(
      queryByText(document, /This is a summary of what you're going to do/)
    ).toBeNull()

    expect(
      getByRole(document, 'button', { name: 'Save and continue' })
    ).toBeInTheDocument()
  })

  test('pre-populates textarea with existing value', async () => {
    mockMarineLicence(mockMarineLicenceApplication)

    const document = await loadPage({
      requestUrl: pageUrl,
      server: getServer()
    })

    expect(
      document.querySelector('textarea#activityDescription').textContent
    ).toBe(
      mockMarineLicenceApplication.siteDetails[0].activityDetails[0]
        .activityDescription
    )
  })

  test('shows validation error when submitted empty', async () => {
    mockMarineLicence(mockMarineLicenceApplication)

    const { document } = await submitForm({
      requestUrl: pageUrl,
      server: getServer(),
      formData: { activityDescription: '' }
    })

    validateErrors(
      [
        {
          field: 'activityDescription',
          message: 'Enter the activity description'
        }
      ],
      document
    )
  })

  test('shows max length error when over 2,000 characters', async () => {
    mockMarineLicence(mockMarineLicenceApplication)

    const { document } = await submitForm({
      requestUrl: pageUrl,
      server: getServer(),
      formData: { activityDescription: 'a'.repeat(2001) }
    })

    expect(
      document.querySelector('textarea#activityDescription').textContent
    ).toBe('a'.repeat(2001))

    validateErrors(
      [
        {
          field: 'activityDescription',
          message: 'Activity description must be 2,000 characters or less'
        }
      ],
      document
    )
  })

  test('redirects to review site details with anchor after submission', async () => {
    mockMarineLicence(mockMarineLicenceApplication)

    const response = await makePostRequest({
      url: pageUrl,
      server: getServer(),
      formData: { activityDescription: 'Some description' }
    })

    expect(response.statusCode).toBe(statusCodes.redirect)
    expect(response.headers.location).toBe(expectedBackLink)
  })
})
