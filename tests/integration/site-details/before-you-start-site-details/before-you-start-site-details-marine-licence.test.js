import { getByRole, getByText, queryByText } from '@testing-library/dom'
import { JSDOM } from 'jsdom'
import { marineLicenceRoutes } from '~/src/server/common/constants/routes.js'

import {
  mockMarineLicence,
  setupTestServer
} from '../../shared/test-setup-helpers.js'
import { makeGetRequest } from '~/src/server/test-helpers/server-requests.js'
import { sharedBeforeYouStartSiteDetailsTests } from './before-you-start-tests.js'

describe('Before you start site details page (marine licence)', () => {
  const mockMarineLicenceData = {
    id: 'test-marine-licence-123',
    projectName: 'Test Marine Project'
  }

  const getServer = setupTestServer()

  beforeEach(() => {
    mockMarineLicence(mockMarineLicenceData)
  })

  sharedBeforeYouStartSiteDetailsTests({
    request: () =>
      makeGetRequest({
        server: getServer(),
        url: marineLicenceRoutes.MARINE_LICENCE_SITE_DETAILS
      }),
    projectName: mockMarineLicenceData.projectName,
    heading: 'Sites and activities',
    navLinks: {
      continueHref: marineLicenceRoutes.MARINE_LICENCE_COORDINATES_TYPE_CHOICE,
      backHref: marineLicenceRoutes.MARINE_LICENCE_TASK_LIST
    }
  })

  describe('marine licence specific content', () => {
    let document

    beforeEach(async () => {
      const { result } = await makeGetRequest({
        server: getServer(),
        url: marineLicenceRoutes.MARINE_LICENCE_SITE_DETAILS
      })
      document = new JSDOM(result).window.document
    })

    test('should display the updated introduction and bullets', () => {
      expect(
        getByText(
          document,
          "In the next step, you'll need to tell us the following for every site:"
        )
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          "how you'll carry out each activity, including equipment, materials and methods"
        )
      ).toBeInTheDocument()
      expect(
        queryByText(
          document,
          'activity description and methodology - a step-by-step explanation of how you will carry out the activity'
        )
      ).not.toBeInTheDocument()
      ;[
        'type of activity, for example construction',
        'category of activity, for example maintenance construction',
        'a drawing or plan for new construction, alteration or improvement works - not including maintenance',
        'maximum duration of the activity',
        'schedule of when the activity will take place',
        'possible impacts of the activity and ways to reduce them'
      ].forEach((text) => {
        expect(getByText(document, text)).toBeInTheDocument()
      })
      expect(document.querySelectorAll('ul.govuk-list--bullet')).toHaveLength(4)
    })

    test('should describe how to carry out each activity', () => {
      expect(
        getByRole(document, 'heading', {
          name: "Describing how you'll carry out each activity"
        })
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          "You need to tell us how you'll carry out each activity. We use this to assess the likely impacts, and it sets the limits of what your licence allows."
        )
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          "You may not know every detail yet, for example if you have not appointed a contractor. You can still apply if you can give the maximum for anything that's not confirmed. This could be the largest equipment, the most material or the biggest area you might use."
        )
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          'If you cannot give these limits yet, you may not be ready to apply. Applications without enough information may be rejected.'
        )
      ).toBeInTheDocument()
    })

    test('should display the updated site location wording', () => {
      expect(
        getByText(document, 'You can provide the site location in 2 ways:')
      ).toBeInTheDocument()
      expect(
        getByText(
          document,
          "If you're uploading a file you need to include all the sites in one file."
        )
      ).toBeInTheDocument()
      expect(
        getByRole(document, 'heading', {
          name: 'Providing construction drawings or plans'
        })
      ).toBeInTheDocument()
    })
  })
})
