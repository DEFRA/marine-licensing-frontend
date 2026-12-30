import { consultationAssignSchema } from '#src/server/marine-licence/consultation-assign/schema.js'

describe('#consultationAssignSchema', () => {
  const userId = '3f9c2a1e-0000-4000-8000-000000000001'

  test.each([
    ['multiple consultation ids', { consultationIds: ['id-1', 'id-2'] }],
    ['a selected user', { consultationIds: ['id-1'], user: userId }]
  ])('accepts %s', (_description, payload) => {
    const { error } = consultationAssignSchema.validate(payload)
    expect(error).toBeUndefined()
  })

  test.each(['open', 'closed'])('accepts the %s view', (consultationView) => {
    const { error, value } = consultationAssignSchema.validate({
      consultationIds: ['id-1'],
      consultationView
    })
    expect(error).toBeUndefined()
    expect(value.consultationView).toBe(consultationView)
  })

  test('defaults to the open view', () => {
    const { value } = consultationAssignSchema.validate({
      consultationIds: ['id-1']
    })
    expect(value.consultationView).toBe('open')
  })

  test('falls back to the open view for an unknown view', () => {
    const { error, value } = consultationAssignSchema.validate({
      consultationIds: ['id-1'],
      consultationView: 'missed'
    })
    expect(error).toBeUndefined()
    expect(value.consultationView).toBe('open')
  })

  test('converts a single consultation id to an array of one', () => {
    const { error, value } = consultationAssignSchema.validate({
      consultationIds: 'id-1'
    })
    expect(error).toBeUndefined()
    expect(value.consultationIds).toEqual(['id-1'])
  })

  test('fails when consultationIds is missing', () => {
    const { error } = consultationAssignSchema.validate({ user: userId })
    expect(error?.message).toBe('CONSULTATIONS_REQUIRED')
  })

  test('fails when user is empty', () => {
    const { error } = consultationAssignSchema.validate({
      consultationIds: ['id-1'],
      user: ''
    })
    expect(error?.message).toBe('CONSULTATION_USER_REQUIRED')
  })

  test('fails when user is not a valid id', () => {
    const { error } = consultationAssignSchema.validate({
      consultationIds: ['id-1'],
      user: 'not-a-guid'
    })
    expect(error?.message).toBe('CONSULTATION_USER_REQUIRED')
  })

  test('fails when consultationIds is not an array of strings', () => {
    const { error } = consultationAssignSchema.validate({
      consultationIds: [1]
    })
    expect(error).toBeDefined()
  })

  test('fails when an unknown field is sent', () => {
    const { error } = consultationAssignSchema.validate({
      consultationIds: ['id-1'],
      other: 'value'
    })
    expect(error).toBeDefined()
  })
})
