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
    expect(textbox).toHaveAccessibleDescription(
      'Enter a maximum of 2,000 characters'
    )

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

  test('explains how to describe details that are not confirmed yet', async () => {
    mockMarineLicence(mockMarineLicenceApplication)

    const document = await loadPage({
      requestUrl: pageUrl,
      server: getServer()
    })

    const expectedCopy = [
      "For anything you're not sure about, either:",
      'give the maximum, for example ‘no more than 200 tonnes of armour stone’',
      'name the alternatives, for example ‘vibro piling, or impact piling if ground conditions do not allow it’',
      "We'll assess the maximum, or every alternative you give us.",
      'Do not use words like ‘approximately’, ‘where practicable’ or ‘may be required’ without giving a limit. We cannot assess them.'
    ]
    for (const text of expectedCopy) {
      expect(getByText(document, text)).toBeInTheDocument()
    }
  })

  test('shows both activity description examples', async () => {
    mockMarineLicence(mockMarineLicenceApplication)

    const document = await loadPage({
      requestUrl: pageUrl,
      server: getServer()
    })

    expect(
      getByRole(document, 'heading', { name: 'Example one' })
    ).toBeInTheDocument()
    expect(
      getByRole(document, 'heading', { name: 'Example two' })
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'A timber pontoon will be installed against the quay wall. The piles will be installed first, then the pontoon sections will be floated into position at high tide and fixed to the piles.'
      )
    ).toBeInTheDocument()
    expect(
      getByText(
        document,
        'When the work is finished, the barge will leave and any surplus materials will be taken to a licensed waste facility.'
      )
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
