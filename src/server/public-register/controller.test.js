import { vi } from 'vitest'
import Wreck from '@hapi/wreck'
import { getTraceId } from '@defra/hapi-tracing'
import { config } from '#src/config/config.js'
import {
  publicRegisterBrowseController,
  PUBLIC_REGISTER_VIEW_ROUTE
} from './controller.js'
import { routes } from '#src/server/common/constants/routes.js'
import { toRegisterEntries } from './utils.js'

vi.mock('@hapi/wreck')
vi.mock('@defra/hapi-tracing')

describe('#publicRegisterBrowseController', () => {
  const wreckGetMock = vi.mocked(Wreck.get)
  const getTraceIdMock = vi.mocked(getTraceId)

  const createRequest = () => ({
    h: { view: vi.fn() },
    request: {
      logger: { error: vi.fn() }
    }
  })

  beforeEach(() => {
    getTraceIdMock.mockReturnValue(undefined)
    vi.spyOn(config, 'get').mockImplementation((key) => {
      if (key === 'publicRegister') {
        return { apiUrl: 'http://localhost:3003', timeout: 10000 }
      }
      if (key === 'tracing.header') {
        return 'x-cdp-request-id'
      }
      return undefined
    })
  })

  test('renders the public register entries in the order the API returns them', async () => {
    const entries = [
      {
        applicationId: 'abc123',
        applicationType: 'exemption',
        applicationReference: 'EXE/2026/00012',
        projectName: 'South coast sea samples',
        marinePlanAreas: ['South'],
        dateSubmitted: '2026-03-18',
        status: 'Active'
      }
    ]

    wreckGetMock.mockResolvedValueOnce({
      payload: entries
    })

    const { h, request } = createRequest()

    await publicRegisterBrowseController.handler(request, h)

    expect(wreckGetMock).toHaveBeenCalledWith(
      'http://localhost:3003/marine-licences?sort=closingDate',
      {
        headers: {
          'Content-Type': 'application/json'
        },
        json: true,
        timeout: 10000
      }
    )
    expect(h.view).toHaveBeenCalledWith(PUBLIC_REGISTER_VIEW_ROUTE, {
      pageTitle: 'Marine licence applications - Get permission for marine work',
      heading: 'Marine licence applications',
      resultCount: 1,
      entries: toRegisterEntries(entries),
      sort: 'closingDate',
      sortOptions: {
        closingDate: 'Closing date',
        recentlyPublished: 'Recently published'
      },
      serviceUrl: routes.PUBLIC_REGISTER_BROWSE
    })
  })

  test.each([
    ['recentlyPublished', 'recentlyPublished'],
    ['closingDate', 'closingDate'],
    ['nope', 'closingDate'],
    ['toString', 'closingDate']
  ])(
    'asks the API to sort by %s and renders with sort %s',
    async (requested, expected) => {
      wreckGetMock.mockResolvedValueOnce({ payload: [] })

      const { h, request } = createRequest()
      request.query = { sort: requested }

      await publicRegisterBrowseController.handler(request, h)

      expect(wreckGetMock).toHaveBeenCalledWith(
        `http://localhost:3003/marine-licences?sort=${expected}`,
        expect.any(Object)
      )
      expect(h.view).toHaveBeenCalledWith(
        PUBLIC_REGISTER_VIEW_ROUTE,
        expect.objectContaining({ sort: expected })
      )
    }
  )

  test('includes the tracing header when a trace id is present', async () => {
    getTraceIdMock.mockReturnValue('trace-123')
    wreckGetMock.mockResolvedValueOnce({ payload: [] })

    const { h, request } = createRequest()

    await publicRegisterBrowseController.handler(request, h)

    expect(wreckGetMock).toHaveBeenCalledWith(
      'http://localhost:3003/marine-licences?sort=closingDate',
      {
        headers: {
          'Content-Type': 'application/json',
          'x-cdp-request-id': 'trace-123'
        },
        json: true,
        timeout: 10000
      }
    )
  })

  test('supports wrapped API responses', async () => {
    wreckGetMock.mockResolvedValueOnce({
      payload: {
        value: [
          {
            applicationId: 'abc123',
            applicationType: 'exemption',
            applicationReference: 'EXE/2026/00012'
          }
        ]
      }
    })

    const { h, request } = createRequest()

    await publicRegisterBrowseController.handler(request, h)

    expect(h.view).toHaveBeenCalledWith(
      PUBLIC_REGISTER_VIEW_ROUTE,
      expect.objectContaining({
        resultCount: 1
      })
    )
  })

  test('renders no entries when the payload shape is unexpected', async () => {
    wreckGetMock.mockResolvedValueOnce({
      payload: { unexpected: true }
    })

    const { h, request } = createRequest()

    await publicRegisterBrowseController.handler(request, h)

    expect(h.view).toHaveBeenCalledWith(
      PUBLIC_REGISTER_VIEW_ROUTE,
      expect.objectContaining({
        resultCount: 0,
        entries: []
      })
    )
  })

  test('renders an empty state when the API call fails', async () => {
    wreckGetMock.mockRejectedValueOnce(new Error('network'))

    const { h, request } = createRequest()

    await publicRegisterBrowseController.handler(request, h)

    expect(request.logger.error).toHaveBeenCalled()
    expect(h.view).toHaveBeenCalledWith(PUBLIC_REGISTER_VIEW_ROUTE, {
      pageTitle: 'Marine licence applications - Get permission for marine work',
      heading: 'Marine licence applications',
      resultCount: 0,
      entries: [],
      sort: 'closingDate',
      serviceUrl: routes.PUBLIC_REGISTER_BROWSE,
      errorLoading: true
    })
  })
})
