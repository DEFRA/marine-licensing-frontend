import { vi } from 'vitest'
import Wreck from '@hapi/wreck'
import { getByRole, getByText } from '@testing-library/dom'
import { marineLicenceRoutes } from '~/src/server/common/constants/routes.js'
import { setupTestServer } from '~/tests/integration/shared/test-setup-helpers.js'
import { loadPage, submitForm } from '~/tests/integration/shared/app-server.js'
import { makeGetRequest } from '~/src/server/test-helpers/server-requests.js'
import { statusCodes } from '~/src/server/common/constants/status-codes.js'
import { mockSubmittedMarineLicenceApplication } from '~/src/server/test-helpers/mocks/marine-licence-mocks.js'
import { toApplicationReferenceUrlSegment } from '~/src/server/common/helpers/marine-licence/application-reference-url-segment.js'

describe('Public register comment', () => {
  const getServer = setupTestServer()
  const { applicationReference, projectName } =
    mockSubmittedMarineLicenceApplication
  const urlReference = toApplicationReferenceUrlSegment(applicationReference)
  const requestUrl =
    marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMENT.replace(
      '{applicationReference}',
      urlReference
    )
  const publicDetailsUrl = `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${urlReference}`
  const heading = 'What do you want to tell us about this application?'

  const mockRegister = () =>
    vi.spyOn(Wreck, 'get').mockResolvedValue({
      payload: {
        recordReference: applicationReference,
        projectName,
        closingDate: '2099-01-31T00:00:00.000Z'
      }
    })

  const submitCommentForm = async (formData) => {
    const { document } = await submitForm({
      requestUrl,
      server: getServer(),
      formData
    })
    return document
  }

  beforeEach(() => {
    mockRegister()
  })

  test('page elements', async () => {
    const document = await loadPage({ requestUrl, server: getServer() })

    expect(getByText(document, projectName)).toBeInTheDocument()
    expect(getByRole(document, 'link', { name: 'Back' })).toHaveAttribute(
      'href',
      publicDetailsUrl
    )
    expect(getByRole(document, 'heading', { level: 1 })).toHaveTextContent(
      heading
    )
    expect(getByRole(document, 'textbox', { name: heading })).toHaveValue('')
    expect(
      getByText(
        document,
        'Tell us how the proposed works would affect you, other people, the local area or the environment. We will not publish your comment. Do not include anyone else’s personal information.'
      )
    ).toBeInTheDocument()
    getByRole(document, 'button', { name: 'Continue' })
  })

  test('shows the forbidden page when the consultation has closed', async () => {
    vi.mocked(Wreck.get).mockResolvedValueOnce({
      payload: {
        recordReference: applicationReference,
        projectName,
        closingDate: '2020-01-01T00:00:00.000Z'
      }
    })

    const response = await makeGetRequest({
      url: requestUrl,
      server: getServer()
    })

    expect(response.statusCode).toBe(statusCodes.forbidden)
  })

  test('stays on the page with the comment after successful submission', async () => {
    const document = await submitCommentForm({
      comment: 'The works will affect local fishing.'
    })

    expect(getByRole(document, 'textbox', { name: heading })).toHaveValue(
      'The works will affect local fishing.'
    )
    expect(document.querySelector('.govuk-error-summary')).toBeNull()
  })

  test('should show a validation error when submitted without a comment', async () => {
    const document = await submitCommentForm({ comment: '' })

    expect(getByRole(document, 'alert')).toHaveTextContent(
      'Enter your response'
    )
    expect(getByRole(document, 'textbox', { name: heading })).toHaveClass(
      'govuk-textarea--error'
    )
  })

  test('should show a validation error when the comment is too long', async () => {
    const document = await submitCommentForm({ comment: 'a'.repeat(1001) })

    expect(getByRole(document, 'alert')).toHaveTextContent(
      'Your response must be 1000 characters or fewer'
    )
  })
})
