import { vi } from 'vitest'
import {
  fetchAssignableUsers,
  getConsultationUsers
} from './assignable-users.js'
import { authenticatedGetRequest } from '#src/server/common/helpers/authenticated-requests.js'
import {
  getCachedUsers,
  setCachedUsers
} from '#src/server/common/helpers/users-cache/users-cache.js'
import { apiRoutes } from '#src/server/common/constants/routes.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/helpers/users-cache/users-cache.js')

describe('#assignable-users', () => {
  const request = { logger: { error: vi.fn() } }
  const cachedUsers = { 'owner-id': 'Owner Name' }
  const assignableUsers = { 'user-1': 'Casey Consultee' }

  const mockApi = (users) =>
    vi
      .mocked(authenticatedGetRequest)
      .mockResolvedValue({ payload: { value: users } })

  beforeEach(() => {
    mockApi(assignableUsers)
    vi.mocked(getCachedUsers).mockResolvedValue(cachedUsers)
  })

  describe('#fetchAssignableUsers', () => {
    test('fetches users and replaces the cache with them', async () => {
      expect(await fetchAssignableUsers(request, 'org-1')).toEqual(
        assignableUsers
      )
      expect(authenticatedGetRequest).toHaveBeenCalledWith(
        request,
        apiRoutes.GET_CONSULTATION_USERS
      )
      expect(setCachedUsers).toHaveBeenCalledWith(
        request,
        'org-1',
        assignableUsers
      )
    })

    test('does not cache when the api returns no users', async () => {
      mockApi(undefined)

      expect(await fetchAssignableUsers(request, 'org-1')).toEqual({})
      expect(setCachedUsers).not.toHaveBeenCalled()
    })
  })

  describe('#getConsultationUsers', () => {
    test('uses the cache when every contact is in it', async () => {
      expect(
        await getConsultationUsers(request, 'org-1', ['owner-id', undefined])
      ).toEqual(cachedUsers)
      expect(authenticatedGetRequest).not.toHaveBeenCalled()
    })

    test('returns an empty map when the cache is cold and no one is assigned', async () => {
      vi.mocked(getCachedUsers).mockResolvedValue(null)

      expect(await getConsultationUsers(request, 'org-1')).toEqual({})
      expect(authenticatedGetRequest).not.toHaveBeenCalled()
    })

    test('fetches users when a contact is missing from the cache', async () => {
      vi.mocked(getCachedUsers).mockResolvedValue(null)

      expect(await getConsultationUsers(request, 'org-1', ['user-1'])).toEqual(
        assignableUsers
      )
    })

    test('logs and falls back to the cache when the fetch fails', async () => {
      vi.mocked(authenticatedGetRequest).mockRejectedValueOnce(
        new Error('API Error')
      )

      expect(await getConsultationUsers(request, 'org-1', ['user-1'])).toEqual(
        cachedUsers
      )
      expect(request.logger.error).toHaveBeenCalledWith(
        { err: expect.any(Error) },
        'Error fetching consultation users'
      )
    })
  })
})
