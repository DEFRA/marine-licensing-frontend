import { apiRoutes } from '#src/server/common/constants/routes.js'
import { authenticatedGetRequest } from '#src/server/common/helpers/authenticated-requests.js'
import {
  getCachedUsers,
  setCachedUsers
} from '#src/server/common/helpers/users-cache/users-cache.js'

export const fetchAssignableUsers = async (request, organisationId) => {
  const { payload } = await authenticatedGetRequest(
    request,
    apiRoutes.GET_CONSULTATION_USERS
  )
  const assignableUsers = payload?.value ?? {}

  if (Object.keys(assignableUsers).length) {
    await setCachedUsers(request, organisationId, assignableUsers)
  }

  return assignableUsers
}

export const getConsultationUsers = async (
  request,
  organisationId,
  contactIds = []
) => {
  const cachedUsers = await getCachedUsers(request, organisationId)
  const isMissing = (contactId) =>
    Boolean(contactId) && !cachedUsers?.[contactId]

  if (!contactIds.some(isMissing)) {
    return cachedUsers ?? {}
  }

  try {
    return await fetchAssignableUsers(request, organisationId)
  } catch (error) {
    request.logger.error({ err: error }, 'Error fetching consultation users')
    return cachedUsers ?? {}
  }
}
