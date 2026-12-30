import { fetchConsultations } from '#src/server/marine-licence/consultations/utils.js'
import { compareText } from '#src/server/marine-licence/consultations/sort.js'
import { getUserSession } from '#src/server/common/plugins/auth/utils.js'
import { getConsultationUsers } from '#src/server/common/helpers/marine-licence/consultation/assignable-users.js'

const FETCH_ERROR = 'Error fetching consultations'

const fetchConsultationsOrEmpty = async (request, filters, view) => {
  try {
    return await fetchConsultations(request, filters, view)
  } catch (error) {
    request.logger.error({ err: error }, FETCH_ERROR)
    return {
      consultations: [],
      openCount: 0,
      closedCount: 0,
      assignees: [],
      appliedFilters: filters
    }
  }
}

const toAssignees = (assigneeIds, users) =>
  assigneeIds
    .map((contactId) => ({ contactId, name: users[contactId] ?? '' }))
    .sort((a, b) => compareText(a.name, b.name))

export const loadConsultations = async (request, filters, view) => {
  const userSession = await getUserSession(request, request.state?.userSession)
  const result = await fetchConsultationsOrEmpty(request, filters, view)
  const users = await getConsultationUsers(
    request,
    userSession?.organisationId,
    [
      ...result.consultations.map(({ assignedTo }) => assignedTo),
      ...result.assignees
    ]
  )

  return {
    ...result,
    assignees: toAssignees(result.assignees, users),
    users,
    userSession
  }
}
