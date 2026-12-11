import { getByText, queryByRole } from '@testing-library/dom'
import { JSDOM } from 'jsdom'
import { routes } from '~/src/server/common/constants/routes.js'

import {
  mockExemption,
  setupTestServer
} from '#tests/integration/shared/test-setup-helpers.js'
import { makeGetRequest } from '~/src/server/test-helpers/server-requests.js'
import { sharedBeforeYouStartSiteDetailsTests } from './before-you-start-tests.js'

describe('Before you start site details page (exemption)', () => {
  const mockExemptionData = {
    id: 'test-exemption-123',
    projectName: 'Test Project'
  }

  const getServer = setupTestServer()

  beforeEach(() => {
    mockExemption(mockExemptionData)
  })

  sharedBeforeYouStartSiteDetailsTests({
    request: () =>
      makeGetRequest({ server: getServer(), url: routes.SITE_DETAILS }),
    projectName: mockExemptionData.projectName,
    heading: 'Site details',
    navLinks: {
      continueHref: '/exemption/how-do-you-want-to-provide-the-coordinates',
      backHref: '/exemption/task-list'
    }
  })

  describe('exemption specific content', () => {
    test('should display the exemption copy', async () => {
      const { result } = await makeGetRequest({
        server: getServer(),
        url: routes.SITE_DETAILS
      })
      const { document } = new JSDOM(result).window

      expect(
        getByText(
          document,
          "In the next step, you'll need to provide the following for every site:"
        )
      ).toBeInTheDocument()
      expect(
        getByText(document, 'You can provide site locations in 2 ways:')
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          "If you're uploading a file you need to include all the sites in 1 file."
        )
      ).toBeInTheDocument()
      expect(
        getByText(document, 'the exact location of the site')
      ).toBeInTheDocument()
      expect(
        getByText(document, 'the dates the activity will take place')
      ).toBeInTheDocument()
      expect(
        getByText(document, 'a description of the activity')
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          'If the activity happens outside the marked boundary, it will not be covered by the exemption.'
        )
      ).toBeInTheDocument()
      expect(document.querySelectorAll('ul.govuk-list--bullet')).toHaveLength(2)
    })

    test('should not display marine licence only content', async () => {
      const { result } = await makeGetRequest({
        server: getServer(),
        url: routes.SITE_DETAILS
      })
      const { document } = new JSDOM(result).window

      expect(
        queryByRole(document, 'heading', {
          name: "Describing how you'll carry out each activity"
        })
      ).not.toBeInTheDocument()
      expect(
        queryByRole(document, 'heading', {
          name: 'Providing construction drawings or plans'
        })
      ).not.toBeInTheDocument()
    })
  })
})
