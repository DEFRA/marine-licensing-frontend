import { vi } from 'vitest'
import {
  getCachedUsers,
  setCachedUsers
} from '#src/server/common/helpers/users-cache/users-cache.js'

describe('#usersCache', () => {
  const users = { 'contact-1': 'Casey Consultee' }

  const buildRequest = () => ({
    server: {
      app: {
        dashboardUsersCache: {
          get: vi.fn().mockResolvedValue(users),
          set: vi.fn()
        }
      }
    }
  })

  test('getCachedUsers reads users for the organisation', async () => {
    const request = buildRequest()

    expect(await getCachedUsers(request, 'org-1')).toEqual(users)
    expect(request.server.app.dashboardUsersCache.get).toHaveBeenCalledWith(
      'org-1'
    )
  })

  test('getCachedUsers returns null without an organisation', () => {
    const request = buildRequest()

    expect(getCachedUsers(request, undefined)).toBeNull()
    expect(request.server.app.dashboardUsersCache.get).not.toHaveBeenCalled()
  })

  test('setCachedUsers stores users for the organisation', () => {
    const request = buildRequest()

    setCachedUsers(request, 'org-1', users)

    expect(request.server.app.dashboardUsersCache.set).toHaveBeenCalledWith(
      'org-1',
      users
    )
  })

  test('setCachedUsers does nothing without an organisation', () => {
    const request = buildRequest()

    expect(setCachedUsers(request, undefined, users)).toBeNull()
    expect(request.server.app.dashboardUsersCache.set).not.toHaveBeenCalled()
  })
})
