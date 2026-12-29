import {
  publicRegisterCommentController,
  publicRegisterCommentSubmitController
} from '#src/server/marine-licence/public-register-comment/controller.js'
import { marineLicenceRoutes } from '#src/server/common/constants/routes.js'

export const publicRegisterCommentRoutes = [
  {
    method: 'GET',
    path: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMENT,
    ...publicRegisterCommentController
  },
  {
    method: 'POST',
    path: marineLicenceRoutes.MARINE_LICENCE_PUBLIC_REGISTER_COMMENT,
    ...publicRegisterCommentSubmitController
  }
]
