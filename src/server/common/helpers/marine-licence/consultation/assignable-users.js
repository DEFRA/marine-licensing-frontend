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
    const cachedUsers = await getCachedUsers(request, organisationId)

    await setCachedUsers(request, organisationId, {
      ...cachedUsers,
      ...assignableUsers
    })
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

  const assignableUsers = await fetchAssignableUsers(request, organisationId)

  return assignableUsers
}
