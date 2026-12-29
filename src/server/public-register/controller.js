import { routes } from '#src/server/common/constants/routes.js'
import {
  fetchFromPublicRegister,
  MARINE_LICENCES_ENDPOINT,
  toRegisterEntries
} from '#src/server/public-register/utils.js'

export const PUBLIC_REGISTER_VIEW_ROUTE = 'public-register/index'
const PAGE_TITLE = 'Marine licence applications'
const SORT_OPTIONS = {
  closingDate: 'Closing date',
  recentlyPublished: 'Recently published'
}
const DEFAULT_SORT = Object.keys(SORT_OPTIONS)[0]

/**
 * @param {unknown} payload
 * @returns {Array<Record<string, unknown>>}
 */
const getEntriesFromPayload = (payload) => {
  if (Array.isArray(payload)) {
    return payload
  }

  if (payload && typeof payload === 'object' && Array.isArray(payload.value)) {
    return payload.value
  }

  return []
}

export const publicRegisterBrowseController = {
  options: {
    auth: false
  },
  handler: async (request, h) => {
    const sort = Object.hasOwn(SORT_OPTIONS, request.query?.sort)
      ? request.query.sort
      : DEFAULT_SORT

    try {
      const { payload } = await fetchFromPublicRegister(
        `${MARINE_LICENCES_ENDPOINT}?sort=${sort}`
      )
      const entries = toRegisterEntries(getEntriesFromPayload(payload))

      return h.view(PUBLIC_REGISTER_VIEW_ROUTE, {
        pageTitle: `${PAGE_TITLE} - Get permission for marine work`,
        heading: PAGE_TITLE,
        resultCount: entries.length,
        entries,
        sort,
        sortOptions: SORT_OPTIONS,
        serviceUrl: routes.PUBLIC_REGISTER_BROWSE
      })
    } catch (error) {
      request.logger.error({ err: error }, 'Error loading public register')

      return h.view(PUBLIC_REGISTER_VIEW_ROUTE, {
        pageTitle: `${PAGE_TITLE} - Get permission for marine work`,
        heading: PAGE_TITLE,
        resultCount: 0,
        entries: [],
        sort,
        serviceUrl: routes.PUBLIC_REGISTER_BROWSE,
        errorLoading: true
      })
    }
  }
}
