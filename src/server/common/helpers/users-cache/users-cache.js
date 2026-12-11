const getUsersCache = (request) => request.server?.app.dashboardUsersCache

export const getCachedUsers = (request, organisationId) =>
  organisationId ? getUsersCache(request).get(organisationId) : null

export const setCachedUsers = (request, organisationId, users) =>
  organisationId ? getUsersCache(request).set(organisationId, users) : null
