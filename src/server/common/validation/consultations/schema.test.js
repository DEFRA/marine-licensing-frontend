import { consultationsFilterSchema } from './schema.js'

const ASSIGNEE_ID = '3f2a1b7c-5d4e-4f6a-8b9c-0d1e2f3a4b5c'

describe('consultationsFilterSchema', () => {
  test('accepts an empty payload', () => {
    expect(consultationsFilterSchema.validate({}).error).toBeUndefined()
  })

  test('turns single form values into arrays and closingSoon into a boolean', () => {
    const { error, value } = consultationsFilterSchema.validate({
      show: 'assigned-to-someone-else',
      assignee: ASSIGNEE_ID,
      type: 'REQUEST_FOR_ADVICE',
      closingSoon: 'true',
      area: 'South Inshore',
      sort: 'reference',
      order: 'desc'
    })

    expect(error).toBeUndefined()
    expect(value).toEqual({
      show: 'assigned-to-someone-else',
      assignee: [ASSIGNEE_ID],
      type: ['REQUEST_FOR_ADVICE'],
      closingSoon: true,
      area: ['South Inshore'],
      sort: 'reference',
      order: 'desc'
    })
  })

  test('strips assignees unless show is assigned-to-someone-else', () => {
    const { error, value } = consultationsFilterSchema.validate({
      show: 'unassigned',
      assignee: [ASSIGNEE_ID]
    })

    expect(error).toBeUndefined()
    expect(value).toEqual({ show: 'unassigned' })
  })

  test.each([
    ['an unknown show value', { show: 'everyone' }],
    ['an unknown type', { type: 'OTHER' }],
    ['an unknown area', { area: 'Atlantis' }],
    [
      'a non-uuid assignee',
      { show: 'assigned-to-someone-else', assignee: 'x' }
    ],
    ['an unknown key', { status: 'RESPONDED' }],
    ['an over-long sort', { sort: 'x'.repeat(51) }]
  ])('rejects %s', (_, payload) => {
    expect(consultationsFilterSchema.validate(payload).error).toBeDefined()
  })
})
