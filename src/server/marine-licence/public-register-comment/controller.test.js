import { vi } from 'vitest'
import Wreck from '@hapi/wreck'
import Boom from '@hapi/boom'
import {
  getFromPublicRegister,
  publicRegisterCommentController,
  publicRegisterCommentSubmitController,
  PUBLIC_REGISTER_COMMENT_VIEW_ROUTE
} from '#src/server/marine-licence/public-register-comment/controller.js'
import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'

describe('#publicRegisterComment', () => {
  const applicationReference = 'MLA-2026-00001'
  const projectName = 'Harbour wall repairs'
  const backLink = `${marineLicenceRoutes.MARINE_LICENCE_VIEW_DETAILS_PUBLIC}/${applicationReference}`
  const entry = { recordReference: 'MLA/2026/00001', projectName }

  const createH = () => {
    const takeover = vi.fn()
    return {
      takeover,
      view: vi.fn().mockReturnValue({ takeover }),
      redirect: vi.fn()
    }
  }

  beforeEach(() => {
    vi.spyOn(Wreck, 'get').mockResolvedValue({ payload: entry })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('#getFromPublicRegister', () => {
    test('Should fetch the entry by application reference', async () => {
      expect(await getFromPublicRegister(applicationReference)).toEqual(entry)
      expect(Wreck.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/marine-licences\/MLA-2026-00001$/),
        expect.any(Object)
      )
    })

    test('Should pass errors through to the global error page', async () => {
      const error = Boom.forbidden()
      vi.mocked(Wreck.get).mockRejectedValueOnce(error)

      await expect(getFromPublicRegister(applicationReference)).rejects.toBe(
        error
      )
    })
  })

  describe('#publicRegisterCommentController', () => {
    test('Should show the page with the project name', async () => {
      const h = createH()

      await publicRegisterCommentController.handler(
        { params: { applicationReference } },
        h
      )

      expect(h.view).toHaveBeenCalledWith(
        PUBLIC_REGISTER_COMMENT_VIEW_ROUTE,
        expect.objectContaining({ projectName, backLink })
      )
    })
  })

  describe('#publicRegisterCommentSubmitController', () => {
    const { failAction } =
      publicRegisterCommentSubmitController.options.validate

    test('Should stay on the same page with the submitted comment', async () => {
      const h = createH()
      const payload = { comment: 'The works will affect local fishing.' }

      await publicRegisterCommentSubmitController.handler(
        { params: { applicationReference }, payload },
        h
      )

      expect(h.view).toHaveBeenCalledWith(
        PUBLIC_REGISTER_COMMENT_VIEW_ROUTE,
        expect.objectContaining({ payload, projectName, backLink })
      )
      expect(h.redirect).not.toHaveBeenCalled()
    })

    test('Should return forbidden when the application reference is invalid', async () => {
      const err = { output: { payload: { validation: { source: 'params' } } } }

      const result = await failAction(
        { params: { applicationReference: 'invalid' }, payload: {} },
        createH(),
        err
      )

      expect(result.output.statusCode).toBe(403)
    })

    test('Should show validation errors with the project name', async () => {
      const h = createH()
      const err = {
        output: { payload: { validation: { source: 'payload' } } },
        details: [
          {
            path: ['comment'],
            message: 'PUBLIC_REGISTER_COMMENT_REQUIRED',
            type: 'string.empty'
          }
        ]
      }

      await failAction(
        { params: { applicationReference }, payload: { comment: '' } },
        h,
        err
      )

      expect(h.view).toHaveBeenCalledWith(
        PUBLIC_REGISTER_COMMENT_VIEW_ROUTE,
        expect.objectContaining({ projectName, backLink })
      )
      expect(h.takeover).toHaveBeenCalled()
    })
  })
})
