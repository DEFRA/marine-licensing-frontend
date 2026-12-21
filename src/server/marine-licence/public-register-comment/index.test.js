import { publicRegisterCommentRoutes } from '#src/server/marine-licence/public-register-comment/index.js'
import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'

describe('publicRegisterCommentRoutes routes', () => {
  test('get route is formatted correctly', () => {
    expect(publicRegisterCommentRoutes[0]).toEqual(
      expect.objectContaining({
        method: 'GET',
        path: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMENT
      })
    )
  })

  test('post route is formatted correctly', () => {
    expect(publicRegisterCommentRoutes[1]).toEqual(
      expect.objectContaining({
        method: 'POST',
        path: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMENT
      })
    )
  })
})
