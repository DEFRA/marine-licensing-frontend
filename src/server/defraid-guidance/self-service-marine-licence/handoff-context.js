import { requiredQueryParams } from '#src/server/common/constants/mcms-context.js'
import { handoffSchema } from './handoff-schema.js'

const { ACTIVITY_TYPE, pdfDownloadUrl } = requiredQueryParams

const handoffCacheKey = 'selfServiceMarineLicenceContext'

export const isHandoffAttempt = (query) =>
  Object.hasOwn(query, 'FAST_TRACK') || Object.hasOwn(query, pdfDownloadUrl)

export const saveHandoffContext = (request) => {
  const { error, value } = handoffSchema.validate(request.query)
  if (error) {
    request.logger.warn(
      {
        event: {
          action: 'self-service-marine-licence:handoff-rejected',
          outcome: 'failure',
          reason: error.message
        }
      },
      'Self-service marine licence hand-off rejected'
    )
    return false
  }
  request.yar.set(handoffCacheKey, {
    activityType: value[ACTIVITY_TYPE],
    pdfDownloadUrl: value[pdfDownloadUrl],
    iatQueryString: request.url.search
  })
  return true
}

export const getHandoffContext = (request) =>
  request.yar.get(handoffCacheKey) ?? null
