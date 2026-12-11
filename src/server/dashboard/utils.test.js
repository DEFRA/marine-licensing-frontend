import { vi } from 'vitest'
import {
  fetchProjects,
  sortProjectsByStatus,
  formatProjectsForDisplay,
  getActionButtons,
  getStatusLabelText,
  getFilterCategories,
  getStatusOptions,
  getTypeOptions,
  getUserOptions,
  getSelectedUsers,
  getResultsCaption,
  addUsersToProjects
} from './utils.js'
import {
  routes,
  marineLicenceRoutes,
  apiRoutes
} from '#src/server/common/constants/routes.js'
import {
  PROJECT_STATUS,
  UNABLE_TO_PROGRESS
} from '#src/server/common/constants/projects.js'
import {
  mockDashboardServerResponse,
  mockUsers
} from '#src/server/test-helpers/mocks/dashboard.js'
import { mockMarineLicenceApplication } from '#src/server/test-helpers/mocks/marine-licence-mocks.js'
import { authenticatedPostRequest } from '#src/server/common/helpers/authenticated-requests.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'

vi.mock('~/src/server/common/helpers/authenticated-requests.js')
vi.mock('~/src/server/common/plugins/auth/utils.js')

vi.mock('~/src/config/nunjucks/filters/format-date.js', () => ({
  formatDate: vi.fn((date) => {
    if (!date) return ''
    if (date === '2024-01-15') return '15 Jan 2024'
    if (date === '2024-06-25') return '25 Jun 2024'
    return '01 Jan 2024'
  })
}))

describe('#fetchProjects', () => {
  const authenticatedPostRequestMock = vi.mocked(authenticatedPostRequest)
  const getUserSessionMock = vi.mocked(getUserSession)

  const buildRequest = () => ({
    state: { userSession: { sessionId: 'session-1' } },
    logger: { error: vi.fn() },
    server: {
      app: {
        dashboardUsersCache: {
          get: vi.fn(),
          set: vi.fn()
        }
      }
    }
  })

  test('does not touch the cache when the session has no organisationId', async () => {
    getUserSessionMock.mockResolvedValue({})
    authenticatedPostRequestMock.mockResolvedValue({
      payload: { value: { projects: [], users: mockUsers } }
    })
    const request = buildRequest()

    const result = await fetchProjects(request, { show: 'all-projects' })

    expect(request.server.app.dashboardUsersCache.get).not.toHaveBeenCalled()
    expect(request.server.app.dashboardUsersCache.set).not.toHaveBeenCalled()
    expect(authenticatedPostRequestMock).toHaveBeenCalledWith(
      request,
      '/projects',
      { show: 'all-projects' }
    )
    expect(result.payload.value.users).toEqual(mockUsers)
  })

  test('requests users from backend and populates the cache with result from server', async () => {
    getUserSessionMock.mockResolvedValue({ organisationId: 'org-1' })
    authenticatedPostRequestMock.mockResolvedValue({
      payload: { value: { projects: [], users: mockUsers } }
    })
    const request = buildRequest()
    request.server.app.dashboardUsersCache.get.mockResolvedValue(null)

    const result = await fetchProjects(request, { show: 'all-projects' })

    expect(authenticatedPostRequestMock).toHaveBeenCalledWith(
      request,
      '/projects',
      { show: 'all-projects' }
    )
    expect(request.server.app.dashboardUsersCache.set).toHaveBeenCalledWith(
      'org-1',
      mockUsers
    )
    expect(result.payload.value.users).toEqual(mockUsers)
  })

  test('requests with skipUsers param when we already have a cache', async () => {
    getUserSessionMock.mockResolvedValue({ organisationId: 'org-1' })
    authenticatedPostRequestMock.mockResolvedValue({
      payload: { value: { projects: [], users: {} } }
    })
    const request = buildRequest()
    request.server.app.dashboardUsersCache.get.mockResolvedValue(mockUsers)

    const result = await fetchProjects(request, { show: 'all-projects' })

    expect(authenticatedPostRequestMock).toHaveBeenCalledWith(
      request,
      '/projects',
      { show: 'all-projects', skipUsers: true }
    )
    expect(request.server.app.dashboardUsersCache.set).not.toHaveBeenCalled()
    expect(result.payload.value.users).toEqual(mockUsers)
  })

  test('resolves and caches names for a project owner missing from cached users', async () => {
    getUserSessionMock.mockResolvedValue({ organisationId: 'org-1' })
    const request = buildRequest()
    request.server.app.dashboardUsersCache.get.mockResolvedValue(mockUsers)
    authenticatedPostRequestMock
      .mockResolvedValueOnce({
        payload: {
          value: { projects: [{ contactId: 'newContactId' }], users: {} }
        }
      })
      .mockResolvedValueOnce({
        payload: { value: { newContactId: 'New Person' } }
      })

    const result = await fetchProjects(request, { show: 'all-projects' })

    expect(authenticatedPostRequestMock).toHaveBeenCalledWith(
      request,
      apiRoutes.GET_USER_NAMES,
      { contactIds: ['newContactId'] }
    )
    expect(result.payload.value.users).toEqual({
      ...mockUsers,
      newContactId: 'New Person'
    })
    expect(request.server.app.dashboardUsersCache.set).toHaveBeenLastCalledWith(
      'org-1',
      { ...mockUsers, newContactId: 'New Person' }
    )
  })

  test('does not call api when every cached project owner is already known', async () => {
    getUserSessionMock.mockResolvedValue({ organisationId: 'org-1' })
    const request = buildRequest()
    request.server.app.dashboardUsersCache.get.mockResolvedValue(mockUsers)
    authenticatedPostRequestMock.mockResolvedValue({
      payload: { value: { projects: [{ contactId: 'testContactId' }] } }
    })

    await fetchProjects(request, { show: 'all-projects' })

    expect(authenticatedPostRequestMock).toHaveBeenCalledTimes(1)
  })

  test('does not call api on a fresh fetch', async () => {
    getUserSessionMock.mockResolvedValue({ organisationId: 'org-1' })
    const request = buildRequest()
    request.server.app.dashboardUsersCache.get.mockResolvedValue(null)
    authenticatedPostRequestMock.mockResolvedValue({
      payload: {
        value: { projects: [{ contactId: 'newContactId' }], users: mockUsers }
      }
    })

    const result = await fetchProjects(request, { show: 'all-projects' })

    expect(authenticatedPostRequestMock).toHaveBeenCalledTimes(1)
    expect(result.payload.value.users).toEqual(mockUsers)
  })

  test('does not cache an empty user list', async () => {
    getUserSessionMock.mockResolvedValue({ organisationId: 'org-1' })
    const request = buildRequest()
    request.server.app.dashboardUsersCache.get.mockResolvedValue(null)
    authenticatedPostRequestMock.mockResolvedValue({
      payload: { value: { projects: [{ contactId: 'testContactId' }] } }
    })

    await fetchProjects(request, { show: 'all-projects' })

    expect(request.server.app.dashboardUsersCache.set).not.toHaveBeenCalled()
  })
})

describe('#sortProjectsByStatus', () => {
  it('sorts projects by status Z-A (Draft before Active)', () => {
    const projects = [
      { projectName: 'Project A', status: 'Active' },
      { projectName: 'Project B', status: 'Draft' }
    ]

    const result = sortProjectsByStatus(projects)

    expect(result[0].status).toBe('Draft')
    expect(result[1].status).toBe('Active')
  })

  it('maintains original order for projects with same status', () => {
    const projects = [
      { projectName: 'Alpha', status: 'Draft' },
      { projectName: 'Beta', status: 'Draft' }
    ]

    const result = sortProjectsByStatus(projects)

    expect(result[0].projectName).toBe('Alpha')
    expect(result[1].projectName).toBe('Beta')
  })

  it('returns empty array for empty input', () => {
    expect(sortProjectsByStatus([])).toEqual([])
  })

  it('returns single project unchanged', () => {
    const projects = [{ projectName: 'Solo', status: 'Draft' }]

    const result = sortProjectsByStatus(projects)

    expect(result).toEqual(projects)
  })

  it('does not mutate the original array', () => {
    const projects = [
      { projectName: 'A', status: 'Active' },
      { projectName: 'B', status: 'Draft' }
    ]
    const originalFirst = projects[0]

    sortProjectsByStatus(projects)

    expect(projects[0]).toBe(originalFirst)
  })

  it('handles projects with null or undefined status', () => {
    const projects = [
      { projectName: 'Project A', status: 'Draft' },
      { projectName: 'Project B', status: null },
      { projectName: 'Project C', status: undefined }
    ]

    const result = sortProjectsByStatus(projects)

    expect(result[0].status).toBe('Draft')
  })
})

describe('#formatProjectsForDisplay', () => {
  test('Should format a complete project with all fields', () => {
    const projects = [
      {
        id: 'abc123',
        projectName: 'Test Project',
        applicationReference: 'ML-2024-001',
        status: 'Draft',
        submittedAt: '2024-01-15'
      }
    ]

    const result = formatProjectsForDisplay(projects)

    expect(result).toEqual([
      {
        cells: [
          { text: 'Test Project' },
          { text: 'Exempt activity notification' },
          { text: 'ML-2024-001' },
          {
            html: '<strong class="govuk-tag govuk-tag--blue">Draft</strong>',
            attributes: { 'data-sort-value': 'Draft' }
          },
          {
            text: '15 Jan 2024',
            attributes: { 'data-sort-value': '2024-01-15' }
          },
          {
            html: '<a href="/exemption/task-list/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Continue to task list">Continue</a><a href="/exemption/delete/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Delete Test Project">Delete</a>',
            classes: 'govuk-table__cell--nowrap'
          }
        ]
      }
    ])
  })

  test('renders Action required as a red tag and still offers withdrawal', () => {
    const [{ cells }] = formatProjectsForDisplay([
      {
        id: 'abc123',
        projectName: 'Awaiting Applicant',
        projectType: 'MARINE_LICENCE',
        applicationReference: 'ML-2024-002',
        status: 'Action required',
        submittedAt: '2024-01-15'
      }
    ])

    const [, , , statusCell, , actionsCell] = cells

    expect(statusCell).toEqual({
      html: '<strong class="govuk-tag govuk-tag--red">Action required</strong>',
      attributes: { 'data-sort-value': 'Action required' }
    })
    expect(actionsCell.html).toContain('/marine-licence/withdraw/abc123')
  })

  test('Should format project with missing data', () => {
    const projects = [
      {
        id: 'abc123',
        projectName: 'Test Project',

        applicationReference: null,
        status: 'Draft',
        submittedAt: null
      }
    ]

    const result = formatProjectsForDisplay(projects)

    expect(result).toEqual([
      {
        cells: [
          { text: 'Test Project' },
          { text: 'Exempt activity notification' },
          { text: '-' },
          {
            html: '<strong class="govuk-tag govuk-tag--blue">Draft</strong>',
            attributes: { 'data-sort-value': 'Draft' }
          },
          {
            text: '-',
            attributes: { 'data-sort-value': 0 }
          },
          {
            html: '<a href="/exemption/task-list/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Continue to task list">Continue</a><a href="/exemption/delete/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Delete Test Project">Delete</a>',
            classes: 'govuk-table__cell--nowrap'
          }
        ]
      }
    ])
  })

  test('Should format multiple projects correctly', () => {
    const projects = [
      {
        id: 'abc123',
        projectName: 'Project 1',

        applicationReference: 'ML-2024-001',
        status: 'Draft',
        submittedAt: '2024-01-15'
      },
      {
        id: 'def456',
        projectName: 'Project 2',
        isOwnProject: true,
        applicationReference: 'ML-2024-002',
        status: 'Active',
        submittedAt: '2024-06-25'
      }
    ]

    const result = formatProjectsForDisplay(projects)

    expect(result).toHaveLength(2)
    expect(result[0]).toEqual({
      cells: [
        { text: 'Project 1' },
        { text: 'Exempt activity notification' },
        { text: 'ML-2024-001' },
        {
          html: '<strong class="govuk-tag govuk-tag--blue">Draft</strong>',
          attributes: { 'data-sort-value': 'Draft' }
        },
        {
          text: '15 Jan 2024',
          attributes: { 'data-sort-value': '2024-01-15' }
        },
        {
          html: '<a href="/exemption/task-list/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Continue to task list">Continue</a><a href="/exemption/delete/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Delete Project 1">Delete</a>',
          classes: 'govuk-table__cell--nowrap'
        }
      ]
    })
    expect(result[1]).toEqual({
      cells: [
        { text: 'Project 2' },
        { text: 'Exempt activity notification' },
        { text: 'ML-2024-002' },
        {
          html: '<strong class="govuk-tag govuk-tag--teal">Active</strong>',
          attributes: { 'data-sort-value': 'Active' }
        },
        {
          text: '25 Jun 2024',
          attributes: { 'data-sort-value': '2024-06-25' }
        },
        {
          html: '<a href="/exemption/view-details/def456" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Project 2">View details</a><a href="/exemption/withdraw/def456" class="govuk-link govuk-link--no-visited-state" aria-label="Withdraw Project 2">Withdraw</a>',
          classes: 'govuk-table__cell--nowrap'
        }
      ]
    })
  })

  test('Should handle empty projects array', () => {
    const result = formatProjectsForDisplay([])

    expect(result).toEqual([])
  })

  test('Should format MARINE_LICENCE project with Continue and Delete actions', () => {
    const projects = [
      {
        id: 'ml123',
        projectName: 'Marine Licence Project',
        projectType: 'MARINE_LICENCE',
        applicationReference: 'ML-2024-003',
        status: 'Draft',
        submittedAt: '2024-01-15'
      }
    ]

    const result = formatProjectsForDisplay(projects)

    expect(result[0].cells[1].text).toBe('Marine licence application')
    expect(result[0].cells[5].html).toContain(
      marineLicenceRoutes.MARINE_LICENCE_TASK_LIST
    )
    expect(result[0].cells[5].html).toContain(
      marineLicenceRoutes.MARINE_LICENCE_DELETE
    )
    expect(result[0].cells[5].html).toContain('Continue')
    expect(result[0].cells[5].html).toContain('Delete')
  })

  test('Should use correct tag for status', () => {
    const projects = [
      {
        projectName: 'Test Project',
        applicationReference: 'ML-2024-001',
        status: 'Draft',
        submittedAt: '2024-01-15'
      },
      {
        projectName: 'Test Project',
        applicationReference: 'ML-2024-001',
        status: 'Active',
        submittedAt: '2024-01-15'
      },
      {
        projectName: 'Test Withdrawn Project',
        applicationReference: 'ML-2024-001',
        status: 'Withdrawn',
        submittedAt: '2024-01-15'
      }
    ]

    const result = formatProjectsForDisplay(projects)

    expect(result[0].cells[3].html).toContain('govuk-tag--blue')
    expect(result[0].cells[3].html).toContain('Draft')
    expect(result[1].cells[3].html).toContain('govuk-tag--teal')
    expect(result[1].cells[3].html).toContain('Active')
    expect(result[2].cells[3].html).toContain('govuk-tag--grey')
    expect(result[2].cells[3].html).toContain('Withdrawn')
  })
})

describe('getActionButtons', () => {
  it('returns Continue button for draft exemption', () => {
    const draft = {
      id: 'abc123',
      projectName: 'Test Project',
      status: 'Draft'
    }
    const result = getActionButtons(draft)
    expect(result).toBe(
      `<a href="${routes.TASK_LIST}/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Continue to task list">Continue</a><a href="${routes.DELETE_EXEMPTION}/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Delete Test Project">Delete</a>`
    )
  })

  it('returns View details and Withdraw links when status is Active', () => {
    const active = {
      id: 'abc123',
      projectName: 'Test Project',
      status: 'Active',
      isOwnProject: true
    }
    const result = getActionButtons(active)
    expect(result).toBe(
      `<a href="${routes.VIEW_DETAILS}/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Test Project">View details</a><a href="${routes.WITHDRAW_EXEMPTION}/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="Withdraw Test Project">Withdraw</a>`
    )
  })

  it('does not output withdraw when user does not own project', () => {
    const active = {
      id: 'abc123',
      projectName: 'Test Project',
      status: 'Active',
      isOwnProject: false
    }
    const result = getActionButtons(active)
    expect(result).toBe(
      `<a href="${routes.VIEW_DETAILS}/abc123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Test Project">View details</a>`
    )
  })

  it('offers Withdraw for a scheduled exemption', () => {
    const scheduled = {
      id: 'abc123',
      projectName: 'Test Project',
      status: PROJECT_STATUS.SCHEDULED,
      projectType: 'exemption'
    }

    expect(getActionButtons(scheduled)).toContain(
      `${routes.WITHDRAW_EXEMPTION}/abc123`
    )
  })

  it('does not offer Withdraw once an exemption has expired', () => {
    const expired = {
      id: 'abc123',
      projectName: 'Test Project',
      status: PROJECT_STATUS.EXPIRED,
      projectType: 'exemption'
    }

    const result = getActionButtons(expired)

    expect(result).toContain(`${routes.VIEW_DETAILS}/abc123`)
    expect(result).not.toContain('Withdraw')
  })

  it('returns View details link when status is Submitted', () => {
    const submitted = {
      id: 'def456',
      projectName: 'Another Project',
      status: 'Submitted'
    }
    const result = getActionButtons(submitted)
    expect(result).toBe(
      '<a href="/exemption/view-details/def456" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Another Project">View details</a>'
    )
  })

  it('returns View details link for any non-Draft status', () => {
    const unknown = {
      id: 'ghi789',
      projectName: 'Unknown Status Project',
      status: 'Unknown'
    }
    const result = getActionButtons(unknown)
    expect(result).toBe(
      '<a href="/exemption/view-details/ghi789" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Unknown Status Project">View details</a>'
    )
  })

  it('returns View details link for marine licence project when not draft or not own project', () => {
    const marineLicenceActive = {
      id: 'ml123',
      projectName: 'Marine Licence Project',
      projectType: 'MARINE_LICENCE',
      status: 'Active',
      isOwnProject: true
    }
    const result = getActionButtons(marineLicenceActive)
    expect(result).toBe(
      '<a href="/marine-licence/view-details/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Marine Licence Project">View details</a>'
    )
  })

  it('returns View details and Withdraw links for a submitted marine licence owned by the user', () => {
    const submittedMarineLicence = {
      id: 'ml123',
      projectName: 'Groyne construction, Bournemouth seafront, Dorset',
      projectType: 'MARINE_LICENCE',
      status: 'Submitted',
      isOwnProject: true
    }
    const result = getActionButtons(submittedMarineLicence)
    expect(result).toBe(
      `<a href="${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Groyne construction, Bournemouth seafront, Dorset">View details</a><a href="${marineLicenceRoutes.MARINE_LICENCE_WITHDRAW}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="Withdraw Groyne construction, Bournemouth seafront, Dorset">Withdraw</a>`
    )
  })

  it('does not return a Withdraw link for a submitted marine licence owned by another user', () => {
    const submittedMarineLicence = {
      id: 'ml123',
      projectName: 'Marine Licence Project',
      projectType: 'MARINE_LICENCE',
      status: 'Submitted',
      isOwnProject: false
    }
    const result = getActionButtons(submittedMarineLicence)
    expect(result).toBe(
      `<a href="${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Marine Licence Project">View details</a>`
    )
  })

  it.each(['Transferred', 'Withdrawn', 'Active'])(
    'does not return a Withdraw link for a marine licence with status %s',
    (status) => {
      const result = getActionButtons({
        id: 'ml123',
        projectName: 'Marine Licence Project',
        projectType: 'MARINE_LICENCE',
        status,
        isOwnProject: true
      })

      expect(result).not.toContain('Withdraw</a>')
      expect(result).not.toContain(marineLicenceRoutes.MARINE_LICENCE_WITHDRAW)
    }
  )

  it('returns only a View details link for a withdrawn marine licence', () => {
    const withdrawn = {
      id: 'ml123',
      projectName: 'Marine Licence Project',
      projectType: 'MARINE_LICENCE',
      status: 'Withdrawn',
      isOwnProject: true
    }
    const result = getActionButtons(withdrawn)
    expect(result).toBe(
      `<a href="${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Marine Licence Project">View details</a>`
    )
  })

  it('returns transferred page link for transferred marine licence', () => {
    const transferred = {
      id: 'ml123',
      projectName: 'Marine Licence Project',
      projectType: 'MARINE_LICENCE',
      status: 'Transferred',
      isOwnProject: true
    }
    const result = getActionButtons(transferred)
    expect(result).toBe(
      `<a href="${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_TRANSFERRED}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Marine Licence Project">View details</a>`
    )
  })

  it('returns View details and Withdraw links for a marine licence where action is required', () => {
    const actionRequired = {
      id: 'ml123',
      projectName: 'Marine Licence Project',
      projectType: 'MARINE_LICENCE',
      status: PROJECT_STATUS.ACTION_REQUIRED,
      isOwnProject: true
    }
    const result = getActionButtons(actionRequired)
    expect(result).toBe(
      `<a href="${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Marine Licence Project">View details</a><a href="${marineLicenceRoutes.MARINE_LICENCE_WITHDRAW}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="Withdraw Marine Licence Project">Withdraw</a>`
    )
  })

  it('returns rejected page link for rejected marine licence', () => {
    const rejected = {
      id: 'ml123',
      projectName: 'Marine Licence Project',
      projectType: 'MARINE_LICENCE',
      status: 'Rejected',
      isOwnProject: true
    }
    const result = getActionButtons(rejected)
    expect(result).toBe(
      `<a href="${marineLicenceRoutes.MARINE_LICENCE_APPLICATION_REJECTED}/ml123" class="govuk-link govuk-link--no-visited-state" aria-label="View details of Marine Licence Project">View details</a>`
    )
  })
})

describe('#getStatusLabelText', () => {
  it('returns UNABLE_TO_PROGRESS for Rejected status', () => {
    expect(getStatusLabelText(PROJECT_STATUS.REJECTED)).toBe(UNABLE_TO_PROGRESS)
  })

  it('returns the status unchanged for non-Rejected statuses', () => {
    expect(getStatusLabelText(PROJECT_STATUS.DRAFT)).toBe('Draft')
    expect(getStatusLabelText(PROJECT_STATUS.ACTIVE)).toBe('Active')
    expect(getStatusLabelText(PROJECT_STATUS.SUBMITTED)).toBe('Submitted')
    expect(getStatusLabelText(PROJECT_STATUS.TRANSFERRED)).toBe('Transferred')
    expect(getStatusLabelText(PROJECT_STATUS.WITHDRAWN)).toBe('Withdrawn')
  })

  it('escapes HTML in the status value', () => {
    expect(getStatusLabelText('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;'
    )
  })
})

describe('#getFilterCategories', () => {
  const johnSmithUuid = crypto.randomUUID()
  const janeDoeUuid = crypto.randomUUID()
  const mockUsers = { [johnSmithUuid]: 'John Smith', [janeDoeUuid]: 'Jane Doe' }
  const userSessionMock = { contactId: johnSmithUuid }

  it('returns an empty array when there is nothing to filter by', () => {
    expect(getFilterCategories()).toEqual([])
    expect(getFilterCategories(null)).toEqual([])
    expect(getFilterCategories({ show: 'my-projects' })).toEqual([])
  })

  it('builds a Owner category with users', () => {
    expect(
      getFilterCategories(
        { show: 'specific-user', user: [johnSmithUuid, janeDoeUuid] },
        mockUsers,
        userSessionMock
      )
    ).toEqual([
      {
        heading: { text: 'Owner' },
        items: [
          { href: '#user', text: 'Mine (John Smith)' },
          { href: `#filter-user-${janeDoeUuid}`, text: 'Jane Doe' }
        ]
      }
    ])
  })

  it('ignores users if the user array is empty', () => {
    expect(
      getFilterCategories({ show: 'specific-user' }, mockUsers, userSessionMock)
    ).toEqual([])
  })

  it('ignores user filter if not in user', () => {
    expect(
      getFilterCategories(
        { show: 'my-projects', user: [johnSmithUuid, janeDoeUuid] },
        mockUsers,
        userSessionMock
      )
    ).toEqual([])
  })

  it('ignores users if the user cache is empty or missing', () => {
    expect(
      getFilterCategories(
        { show: 'specific-user', user: [johnSmithUuid, janeDoeUuid] },
        {},
        userSessionMock
      )
    ).toEqual([])

    expect(
      getFilterCategories(
        { show: 'specific-user', user: [johnSmithUuid, janeDoeUuid] },
        undefined,
        userSessionMock
      )
    ).toEqual([])
  })
  it('builds a Status category from a single selected status, mapping Rejected to Unable to progress', () => {
    expect(
      getFilterCategories({ status: 'REJECTED' }, mockUsers, userSessionMock)
    ).toEqual([
      {
        heading: { text: 'Status' },
        items: [{ href: '#filter-status-rejected', text: UNABLE_TO_PROGRESS }]
      }
    ])
  })

  it('builds a Status category from multiple selected statuses, mapping each to its display text', () => {
    const result = getFilterCategories(
      {
        status: [
          'DRAFT',
          'ACTIVE',
          'SUBMITTED',
          'TRANSFERRED',
          'REJECTED',
          'WITHDRAWN'
        ]
      },
      mockUsers,
      userSessionMock
    )

    expect(result).toEqual([
      {
        heading: { text: 'Status' },
        items: [
          { href: '#filter-status-draft', text: 'Draft' },
          { href: '#filter-status-active', text: 'Active' },
          { href: '#filter-status-submitted', text: 'Submitted' },
          { href: '#filter-status-transferred', text: 'Transferred' },
          { href: '#filter-status-rejected', text: UNABLE_TO_PROGRESS },
          { href: '#filter-status-withdrawn', text: 'Withdrawn' }
        ]
      }
    ])
  })

  it('builds a Submission type category, single or multi-selected', () => {
    expect(
      getFilterCategories({ type: 'exemption' }, mockUsers, userSessionMock)
    ).toEqual([
      {
        heading: { text: 'Submission type' },
        items: [
          {
            href: '#filter-type-exemption',
            text: 'Exempt activity notification'
          }
        ]
      }
    ])

    expect(
      getFilterCategories(
        { type: ['exemption', 'marine-licence'] },
        mockUsers,
        userSessionMock
      )
    ).toEqual([
      {
        heading: { text: 'Submission type' },
        items: [
          {
            href: '#filter-type-exemption',
            text: 'Exempt activity notification'
          },
          {
            href: '#filter-type-marine-licence',
            text: 'Marine licence application'
          }
        ]
      }
    ])
  })

  it('returns both categories, Status before Submission type, when both are selected', () => {
    const result = getFilterCategories(
      { status: 'DRAFT', type: 'exemption' },
      mockUsers,
      userSessionMock
    )

    expect(result).toHaveLength(2)
    expect(result[0].heading.text).toBe('Status')
    expect(result[1].heading.text).toBe('Submission type')
  })
})

describe('#getStatusOptions', () => {
  test('returns one option per PROJECT_STATUS, sorted alphabetically by text, with only the given status checked', () => {
    expect(getStatusOptions('SUBMITTED')).toEqual([
      {
        value: 'ACTION_REQUIRED',
        id: 'filter-status-action-required',
        text: 'Action required',
        checked: false
      },
      {
        value: 'ACTIVE',
        id: 'filter-status-active',
        text: 'Active',
        checked: false
      },
      {
        value: 'DRAFT',
        id: 'filter-status-draft',
        text: 'Draft',
        checked: false
      },
      {
        value: 'EXPIRED',
        id: 'filter-status-expired',
        text: 'Expired',
        checked: false
      },
      {
        value: 'SCHEDULED',
        id: 'filter-status-scheduled',
        text: 'Scheduled',
        checked: false
      },
      {
        value: 'SUBMITTED',
        id: 'filter-status-submitted',
        text: 'Submitted',
        checked: true
      },
      {
        value: 'TRANSFERRED',
        id: 'filter-status-transferred',
        text: 'Transferred',
        checked: false
      },
      {
        value: 'REJECTED',
        id: 'filter-status-rejected',
        text: UNABLE_TO_PROGRESS,
        checked: false
      },
      {
        value: 'WITHDRAWN',
        id: 'filter-status-withdrawn',
        text: 'Withdrawn',
        checked: false
      }
    ])
  })

  test('correctly checks options when multiple checkboxes are checked', () => {
    expect(getStatusOptions(['DRAFT', 'ACTIVE'])).toEqual([
      {
        value: 'ACTION_REQUIRED',
        id: 'filter-status-action-required',
        text: 'Action required',
        checked: false
      },
      {
        value: 'ACTIVE',
        id: 'filter-status-active',
        text: 'Active',
        checked: true
      },
      {
        value: 'DRAFT',
        id: 'filter-status-draft',
        text: 'Draft',
        checked: true
      },
      {
        value: 'EXPIRED',
        id: 'filter-status-expired',
        text: 'Expired',
        checked: false
      },
      {
        value: 'SCHEDULED',
        id: 'filter-status-scheduled',
        text: 'Scheduled',
        checked: false
      },
      {
        value: 'SUBMITTED',
        id: 'filter-status-submitted',
        text: 'Submitted',
        checked: false
      },
      {
        value: 'TRANSFERRED',
        id: 'filter-status-transferred',
        text: 'Transferred',
        checked: false
      },
      {
        value: 'REJECTED',
        id: 'filter-status-rejected',
        text: UNABLE_TO_PROGRESS,
        checked: false
      },
      {
        value: 'WITHDRAWN',
        id: 'filter-status-withdrawn',
        text: 'Withdrawn',
        checked: false
      }
    ])
  })

  test('only returns exemption statuses when the marine licence flag is off', () => {
    expect(getStatusOptions(undefined, false)).toEqual([
      {
        value: 'ACTIVE',
        id: 'filter-status-active',
        text: 'Active',
        checked: false
      },
      {
        value: 'DRAFT',
        id: 'filter-status-draft',
        text: 'Draft',
        checked: false
      },
      {
        value: 'EXPIRED',
        id: 'filter-status-expired',
        text: 'Expired',
        checked: false
      },
      {
        value: 'SCHEDULED',
        id: 'filter-status-scheduled',
        text: 'Scheduled',
        checked: false
      }
    ])
  })
})

describe('#getTypeOptions', () => {
  test('returns correct options by default', () => {
    expect(getTypeOptions()).toEqual([
      {
        value: 'exemption',
        id: 'filter-type-exemption',
        text: 'Exempt activity notification',
        checked: false
      },
      {
        value: 'marine-licence',
        id: 'filter-type-marine-licence',
        text: 'Marine licence application',
        checked: false
      }
    ])
  })

  test('returns correct options when selected', () => {
    expect(getTypeOptions(['exemption', 'marine-licence'])).toEqual([
      {
        value: 'exemption',
        id: 'filter-type-exemption',
        text: 'Exempt activity notification',
        checked: true
      },
      {
        value: 'marine-licence',
        id: 'filter-type-marine-licence',
        text: 'Marine licence application',
        checked: true
      }
    ])
  })
})

describe('#getUserOptions', () => {
  test('correctly formats own user and others', () => {
    const results = getUserOptions(
      {
        contactId: 'contact-123',
        displayName: 'Sam Evans'
      },
      mockUsers
    )

    expect(results[0]).toEqual({
      value: 'contact-123',
      id: 'user',
      text: 'Mine (Sam Evans)',
      checked: false
    })

    expect(results[1].id).toBe('filter-user-testcontactid2')

    expect(results.map(({ text }) => text)).toEqual([
      'Mine (Sam Evans)',
      'Another user',
      'Jane Doe',
      'John Smith',
      'Test User'
    ])
  })

  test('can handle missing data', () => {
    expect(getUserOptions()).toEqual([])
  })
})

describe('#getResultsCaption', () => {
  test.each([
    [1, 'all-projects', "1 result found in 'All Test Org submissions'"],
    [
      3,
      'specific-user',
      "3 results found in 'Submissions by Jane Doe, John Smith'"
    ],
    [0, 'my-projects', "0 results found in 'My submissions'"],
    [2, undefined, "2 results found in 'My submissions'"]
  ])('%i results for show=%s gives %s', (count, show, expected) => {
    expect(
      getResultsCaption(count, show, 'Test Org', 'Jane Doe, John Smith')
    ).toBe(expected)
  })
})

describe('#getSelectedUsers', () => {
  test('joins the names of the selected contact ids', () => {
    const result = getSelectedUsers(mockUsers, {
      user: ['testContactId', 'johnSmithId']
    })

    expect(result).toBe('Test User, John Smith')
  })

  test('drops contact ids that do not resolve to a user', () => {
    const result = getSelectedUsers(mockUsers, {
      user: ['testContactId', 'unknown-id']
    })

    expect(result).toBe('Test User')
  })

  test('can handle missing searchParams', () => {
    expect(getSelectedUsers(mockUsers)).toBe('')
  })
})

describe('#addUsersToProjects', () => {
  test('adds user correctly to project', () => {
    const { projects, users } = mockDashboardServerResponse([
      { ...mockMarineLicenceApplication, contactId: 'testContactId' }
    ])

    const result = addUsersToProjects(projects, users)

    expect(result[0].ownerName).toEqual('Test User')
  })
})
