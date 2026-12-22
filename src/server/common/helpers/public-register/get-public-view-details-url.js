import {
  marineLicenceRoutes,
  routes
} from '#src/server/common/constants/routes.js'
import { PROJECT_TYPE } from '#src/server/common/constants/projects.js'
import { toApplicationReferenceUrlSegment } from '#src/server/common/helpers/marine-licence/application-reference-url-segment.js'

/**
 * @param {string} applicationType
 * @param {string} applicationId
 * @param {string} applicationReference
 * @returns {string}
 */
export const getPublicViewDetailsUrl = (
  applicationType,
  applicationId,
  applicationReference
) => {
  switch (applicationType) {
    case PROJECT_TYPE.MARINE_LICENCE:
      return `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${toApplicationReferenceUrlSegment(applicationReference)}`
    case PROJECT_TYPE.EXEMPTION:
    default:
      return `${routes.VIEW_DETAILS_PUBLIC}/${applicationId}`
  }
}
