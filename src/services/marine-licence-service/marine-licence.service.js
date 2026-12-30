import { errorMessages } from '#src/server/common/constants/error-messages.js'
import { createLogger } from '#src/server/common/helpers/logging/logger.js'
import {
  authenticatedGetRequest,
  authenticatedPostRequest
} from '#src/server/common/helpers/authenticated-requests.js'
import { apiRoutes } from '#src/server/common/constants/routes.js'

const apiPaths = {
  getMarineLicence: (id) => `/marine-licence/${id}`,
  getPublicMarineLicenceByReference: (applicationReference) =>
    `/public/marine-licence/${applicationReference}`,
  getConsultationMarineLicence: (id) =>
    `/marine-licence/consultation/${id}/details`,
  getMarineLicenceByReference: (applicationReference) =>
    `/marine-licence/applicationReference/${applicationReference}`
}

const getEndpoint = ({
  id,
  applicationReference,
  isPublic,
  isConsultation
}) => {
  if (isPublic && applicationReference) {
    return apiPaths.getPublicMarineLicenceByReference(applicationReference)
  }

  if (applicationReference) {
    return apiPaths.getMarineLicenceByReference(applicationReference)
  }

  if (isConsultation) {
    return apiPaths.getConsultationMarineLicence(id)
  }

  return apiPaths.getMarineLicence(id)
}

export class MarineLicenceService {
  constructor(request, logger = null) {
    this.request = request
    this.logger = logger ?? createLogger()
  }

  async getMarineLicenceById(id) {
    return this.getMarineLicenceData({ id })
  }

  async getPublicMarineLicenceByReference(applicationReference) {
    return this.getMarineLicenceData({ applicationReference, isPublic: true })
  }

  async getConsultationMarineLicenceById(id) {
    return this.getMarineLicenceData({ id, isConsultation: true })
  }

  async getMarineLicenceByReference(applicationReference) {
    return this.getMarineLicenceData({ applicationReference })
  }

  async getMarineLicenceData({
    id,
    applicationReference,
    isPublic = false,
    isConsultation = false
  }) {
    if (!id && !applicationReference) {
      this.logger.error(
        {
          event: {
            action: 'get-marine-licence-data',
            outcome: 'failure',
            reason: errorMessages.MARINE_LICENCE_NOT_FOUND
          }
        },
        `${errorMessages.MARINE_LICENCE_NOT_FOUND} does not have id or applicationReference`
      )
      throw new Error(errorMessages.MARINE_LICENCE_NOT_FOUND)
    }

    const endpoint = getEndpoint({
      id,
      applicationReference,
      isPublic,
      isConsultation
    })

    const { payload } = await authenticatedGetRequest(this.request, endpoint)

    if (payload?.message !== 'success' || !payload.value) {
      const reference = id ?? applicationReference
      this.logger.error(
        {
          event: {
            action: 'get-marine-licence-data',
            outcome: 'failure',
            reference,
            reason: errorMessages.MARINE_LICENCE_DATA_NOT_FOUND
          }
        },
        `${errorMessages.MARINE_LICENCE_DATA_NOT_FOUND} for ${reference}`
      )
      throw new Error(errorMessages.MARINE_LICENCE_DATA_NOT_FOUND)
    }

    return payload.value
  }

  async saveRedaction(id, fieldKey, text, options = {}) {
    const body = Object.fromEntries(
      Object.entries({ text, ...options }).filter(
        ([, value]) => value !== undefined
      )
    )

    const { payload } = await authenticatedPostRequest(
      this.request,
      apiRoutes.REDACT_TEXT,
      { id, fieldKey, ...body }
    )

    if (payload?.message !== 'success') {
      this.logger.error(
        {
          event: {
            action: 'redact-marine-licence',
            outcome: 'failure',
            reference: id,
            reason: errorMessages.MARINE_LICENCE_REDACTION_FAILED
          }
        },
        `${errorMessages.MARINE_LICENCE_REDACTION_FAILED} for ${id} on field ${fieldKey}`
      )
      throw new Error(errorMessages.MARINE_LICENCE_REDACTION_FAILED)
    }
  }
}
