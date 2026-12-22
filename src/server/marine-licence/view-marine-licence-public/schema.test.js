import { viewMarineLicencePublicParamsSchema } from '#src/server/marine-licence/view-marine-licence-public/schema.js'

describe('#viewMarineLicencePublicParamsSchema', () => {
  test('accepts a URL-safe application reference', () => {
    const { error } = viewMarineLicencePublicParamsSchema.validate({
      applicationReference: 'MLA-2026-10001'
    })
    expect(error).toBeUndefined()
  })

  test.each([
    ['the stored form with slashes', 'MLA/2026/10001'],
    ['a guid', '507f1f77bcf86cd799439011'],
    ['a wrong prefix', 'EXE-2026-10001'],
    ['a short number', 'MLA-2026-1001'],
    ['trailing characters', 'MLA-2026-10001x'],
    ['an empty string', '']
  ])('rejects %s', (_description, applicationReference) => {
    const { error } = viewMarineLicencePublicParamsSchema.validate({
      applicationReference
    })
    expect(error).toBeDefined()
  })

  test('rejects a missing application reference', () => {
    const { error } = viewMarineLicencePublicParamsSchema.validate({})
    expect(error).toBeDefined()
  })
})
