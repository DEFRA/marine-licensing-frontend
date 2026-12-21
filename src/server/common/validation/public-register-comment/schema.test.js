import { publicRegisterCommentSchema } from '#src/server/common/validation/public-register-comment/schema.js'

describe('#publicRegisterCommentSchema', () => {
  test('should validate when comment is provided', () => {
    const { error } = publicRegisterCommentSchema.validate({
      comment: 'The works will affect local fishing.'
    })
    expect(error).toBeUndefined()
  })

  test('should validate when comment is exactly 1000 characters', () => {
    const { error } = publicRegisterCommentSchema.validate({
      comment: 'a'.repeat(1000)
    })
    expect(error).toBeUndefined()
  })

  test('should fail on empty payload', () => {
    const { error } = publicRegisterCommentSchema.validate({})
    expect(error.message).toBe('PUBLIC_REGISTER_COMMENT_REQUIRED')
  })

  test('should fail when comment is empty', () => {
    const { error } = publicRegisterCommentSchema.validate({ comment: '' })
    expect(error.message).toBe('PUBLIC_REGISTER_COMMENT_REQUIRED')
  })

  test('should fail when comment is only whitespace', () => {
    const { error } = publicRegisterCommentSchema.validate({ comment: '   ' })
    expect(error.message).toBe('PUBLIC_REGISTER_COMMENT_REQUIRED')
  })

  test('should fail when comment exceeds 1000 characters', () => {
    const { error } = publicRegisterCommentSchema.validate({
      comment: 'a'.repeat(1001)
    })
    expect(error.message).toBe('PUBLIC_REGISTER_COMMENT_MAX_LENGTH')
  })
})
