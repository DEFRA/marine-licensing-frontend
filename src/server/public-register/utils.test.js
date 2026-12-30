import { toRegisterEntries } from './utils.js'

describe('#toRegisterEntries', () => {
  const now = new Date('2026-12-17T10:00:00.000Z')

  const marineLicence = {
    recordType: 'marine-licence',
    recordId: '6af488a086d0d0ffbf19d2c4',
    recordReference: 'MLA/2026/10002',
    projectName: 'Marine Draft',
    marinePlanAreas: ['South Inshore', 'South Offshore'],
    activities: [
      'Maintenance of existing marine works',
      'Deposit of <something> new',
      'Removal of ***REDACTED***'
    ],
    closingDate: '2026-12-18T00:00:00.000Z'
  }

  const closes = (closingDate) =>
    toRegisterEntries([{ ...marineLicence, closingDate }], now)[0].rows.at(-1)
      .value.text

  test('links the project name to the public view details page by reference', () => {
    const [entry] = toRegisterEntries([marineLicence], now)

    expect(entry.text).toBe('Marine Draft')
    expect(entry.href).toBe(
      '/marine-licence/view-public-details/MLA-2026-10002'
    )
  })

  test('falls back to the reference when there is no project name', () => {
    const [entry] = toRegisterEntries(
      [{ ...marineLicence, projectName: undefined }],
      now
    )

    expect(entry.text).toBe('MLA/2026/10002')
  })

  test('summarises the reference, marine plan area, activities (one per line, escaped, redaction labels marked) and closing date', () => {
    const [entry] = toRegisterEntries([marineLicence], now)

    expect(entry.rows).toEqual([
      {
        key: { text: 'Application reference' },
        value: { text: 'MLA/2026/10002' }
      },
      {
        key: { text: 'Marine plan area' },
        value: { text: 'South Inshore, South Offshore' }
      },
      {
        key: { text: 'Activity' },
        value: {
          html: 'Maintenance of existing marine works<br>Deposit of &lt;something&gt; new<br>Removal of <span class="app-redaction-label">***REDACTED***</span>'
        }
      },
      {
        key: { text: 'Consultation closes' },
        value: { text: '18 December 2026 (tomorrow)' }
      }
    ])
  })

  test('leaves out rows that have no value', () => {
    const [entry] = toRegisterEntries(
      [
        {
          ...marineLicence,
          marinePlanAreas: [],
          activities: [],
          closingDate: undefined
        }
      ],
      now
    )

    expect(entry.rows).toEqual([
      {
        key: { text: 'Application reference' },
        value: { text: 'MLA/2026/10002' }
      }
    ])
  })

  test.each([
    ['2026-12-17T00:00:00.000Z', '17 December 2026 (today)'],
    ['2026-12-18T00:00:00.000Z', '18 December 2026 (tomorrow)'],
    ['2026-12-19T00:00:00.000Z', '19 December 2026 (in 2 days)'],
    ['2026-12-24T00:00:00.000Z', '24 December 2026 (in 7 days)'],
    ['2026-12-25T00:00:00.000Z', '25 December 2026'],
    ['2026-12-16T00:00:00.000Z', '16 December 2026']
  ])('shows the closing date %s as %s', (closingDate, expected) => {
    expect(closes(closingDate)).toBe(expected)
  })

  test('reads the closing date as a UTC calendar day, like the consultation pages', () => {
    expect(
      toRegisterEntries(
        [{ ...marineLicence, closingDate: '2026-06-17T23:30:00.000Z' }],
        new Date('2026-06-17T12:00:00.000Z')
      )[0].rows.at(-1).value.text
    ).toBe('17 June 2026 (today)')
  })

  test('tolerates null activities', () => {
    const [entry] = toRegisterEntries(
      [{ ...marineLicence, activities: null }],
      now
    )

    expect(entry.rows.map((row) => row.key.text)).not.toContain('Activity')
  })

  test('skips records without a reference', () => {
    expect(
      toRegisterEntries(
        [{ ...marineLicence, recordReference: undefined }, marineLicence],
        now
      )
    ).toHaveLength(1)
  })
})
