import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import { DEFAULT_SORT, parseSortQuery, sortConsultations } from './sort.js'

dayjs.extend(utc)

const row = ({
  ref,
  name = 'Project',
  areas = ['South inshore'],
  type = 'REQUEST_FOR_ADVICE',
  status = 'RESPONSE_NEEDED',
  closing = '2026-12-10',
  received = '2026-11-26',
  assignee
}) => ({
  assignee,
  projectName: name,
  applicationReference: ref,
  marinePlanAreas: areas,
  consultationType: type,
  consultationStatus: status,
  closingDate: closing ? dayjs.utc(closing) : null,
  receivedDate: received ? dayjs.utc(received) : null
})

const refs = (rows) =>
  rows.map(({ applicationReference }) => applicationReference)

const sortBy = (rows, sort, order = 'asc') =>
  refs(sortConsultations(rows, { sort, order }))

describe('#parseSortQuery', () => {
  test('defaults to closing date ascending', () => {
    expect(parseSortQuery({})).toEqual({ sort: 'closingDate', order: 'asc' })
    expect(parseSortQuery(undefined)).toEqual(DEFAULT_SORT)
  })

  test('accepts a valid column and order', () => {
    expect(parseSortQuery({ sort: 'reference', order: 'desc' })).toEqual({
      sort: 'reference',
      order: 'desc'
    })
  })

  test('falls back to the default for an unknown column', () => {
    expect(parseSortQuery({ sort: 'unknown', order: 'desc' })).toEqual(
      DEFAULT_SORT
    )
  })

  test('uses ascending for an unknown order', () => {
    expect(parseSortQuery({ sort: 'type', order: 'sideways' })).toEqual({
      sort: 'type',
      order: 'asc'
    })
  })
})

describe('#sortConsultations', () => {
  test('does not mutate the input', () => {
    const rows = [row({ ref: 'MLA/2026/2' }), row({ ref: 'MLA/2026/1' })]
    sortConsultations(rows, { sort: 'reference', order: 'asc' })
    expect(refs(rows)).toEqual(['MLA/2026/2', 'MLA/2026/1'])
  })

  describe('Reference', () => {
    const rows = [
      row({ ref: 'MLA/2026/10010' }),
      row({ ref: 'MLA/2026/10009' }),
      row({ ref: 'MLA/2025/10011' })
    ]

    test('sorts numbers by value', () => {
      expect(sortBy(rows, 'reference')).toEqual([
        'MLA/2025/10011',
        'MLA/2026/10009',
        'MLA/2026/10010'
      ])
    })

    test('reverses on desc', () => {
      expect(sortBy(rows, 'reference', 'desc')).toEqual([
        'MLA/2026/10010',
        'MLA/2026/10009',
        'MLA/2025/10011'
      ])
    })
  })

  describe('Application name', () => {
    const rows = [
      row({ ref: 'MLA/2026/10010', name: 'Pontoon 10' }),
      row({ ref: 'MLA/2026/10009', name: 'Pontoon 9' }),
      row({ ref: 'MLA/2026/10012', name: 'anchor' }),
      row({ ref: 'MLA/2026/10011', name: 'Anchor' })
    ]

    test('sorts alphanumerically, then by reference', () => {
      expect(sortBy(rows, 'applicationName')).toEqual([
        'MLA/2026/10011',
        'MLA/2026/10012',
        'MLA/2026/10009',
        'MLA/2026/10010'
      ])
    })

    test('reverses the name only on desc; reference tie-break stays ascending', () => {
      expect(sortBy(rows, 'applicationName', 'desc')).toEqual([
        'MLA/2026/10010',
        'MLA/2026/10009',
        'MLA/2026/10011',
        'MLA/2026/10012'
      ])
    })
  })

  describe('Marine plan area', () => {
    const rows = [
      row({ ref: 'MLA/2026/4', areas: ['South West inshore'] }),
      row({ ref: 'MLA/2026/3', areas: [] }),
      row({
        ref: 'MLA/2026/2',
        areas: ['South inshore'],
        closing: '2026-12-12'
      }),
      row({
        ref: 'MLA/2026/10',
        areas: ['South inshore', 'South West inshore'],
        closing: '2026-12-11'
      }),
      row({
        ref: 'MLA/2026/1',
        areas: ['South inshore'],
        closing: '2026-12-11'
      })
    ]

    test('sorts by first area, then closing date, then reference; no areas last', () => {
      expect(sortBy(rows, 'marinePlanArea')).toEqual([
        'MLA/2026/1',
        'MLA/2026/10',
        'MLA/2026/2',
        'MLA/2026/4',
        'MLA/2026/3'
      ])
    })
  })

  describe('Type', () => {
    const rows = [
      row({
        ref: 'MLA/2026/4',
        type: 'APPLICATION_NOTIFICATION',
        closing: '2026-12-05'
      }),
      row({
        ref: 'MLA/2026/3',
        type: 'REQUEST_FOR_ADVICE',
        closing: '2026-12-09'
      }),
      row({
        ref: 'MLA/2026/2',
        type: 'REQUEST_FOR_ADVICE',
        closing: '2026-12-08'
      }),
      row({
        ref: 'MLA/2026/1',
        type: 'REQUEST_FOR_ADVICE',
        closing: '2026-12-08'
      })
    ]

    test('Request for advice first, then closing date, then reference', () => {
      expect(sortBy(rows, 'type')).toEqual([
        'MLA/2026/1',
        'MLA/2026/2',
        'MLA/2026/3',
        'MLA/2026/4'
      ])
    })
  })

  describe('Status', () => {
    const rows = [
      row({
        ref: 'MLA/2026/4',
        status: 'NO_RESPONSE_NEEDED',
        closing: '2026-12-05'
      }),
      row({
        ref: 'MLA/2026/3',
        status: 'RESPONSE_NEEDED',
        closing: '2026-12-09'
      }),
      row({
        ref: 'MLA/2026/2',
        status: 'RESPONSE_NEEDED',
        closing: '2026-12-08'
      }),
      row({
        ref: 'MLA/2026/1',
        status: 'RESPONSE_NEEDED',
        closing: '2026-12-08'
      })
    ]

    test('Response needed first, then closing date, then reference', () => {
      expect(sortBy(rows, 'status')).toEqual([
        'MLA/2026/1',
        'MLA/2026/2',
        'MLA/2026/3',
        'MLA/2026/4'
      ])
    })

    test('Responded after For information', () => {
      const closedRows = [
        row({ ref: 'MLA/2026/6', status: 'RESPONDED', closing: '2026-11-01' }),
        row({
          ref: 'MLA/2026/5',
          status: 'NO_RESPONSE_NEEDED',
          closing: '2026-11-10'
        })
      ]

      expect(sortBy(closedRows, 'status')).toEqual(['MLA/2026/5', 'MLA/2026/6'])
    })
  })

  describe('Closing date', () => {
    const rows = [
      row({ ref: 'MLA/2026/5', closing: null }),
      row({ ref: 'MLA/2026/4', closing: '2026-12-20' }),
      row({ ref: 'MLA/2026/3', closing: '2026-12-10', received: '2026-11-27' }),
      row({ ref: 'MLA/2026/2', closing: '2026-12-10', received: '2026-11-26' }),
      row({ ref: 'MLA/2026/10', closing: '2026-12-10', received: '2026-11-26' })
    ]

    test('earliest first, then oldest received, then reference; missing closing date last', () => {
      expect(sortBy(rows, 'closingDate')).toEqual([
        'MLA/2026/2',
        'MLA/2026/10',
        'MLA/2026/3',
        'MLA/2026/4',
        'MLA/2026/5'
      ])
    })

    test('reverses only the closing date on desc; missing closing date stays last', () => {
      expect(sortBy(rows, 'closingDate', 'desc')).toEqual([
        'MLA/2026/4',
        'MLA/2026/2',
        'MLA/2026/10',
        'MLA/2026/3',
        'MLA/2026/5'
      ])
    })
  })

  describe('Received', () => {
    const rows = [
      row({ ref: 'MLA/2026/4', received: '2026-11-28' }),
      row({ ref: 'MLA/2026/3', received: '2026-11-20', closing: '2026-12-11' }),
      row({ ref: 'MLA/2026/2', received: '2026-11-20', closing: '2026-12-10' }),
      row({ ref: 'MLA/2026/1', received: '2026-11-20', closing: '2026-12-10' })
    ]

    test('oldest first, then closing date, then reference', () => {
      expect(sortBy(rows, 'received')).toEqual([
        'MLA/2026/1',
        'MLA/2026/2',
        'MLA/2026/3',
        'MLA/2026/4'
      ])
    })
  })

  describe('Assigned to', () => {
    const rows = [
      row({ ref: 'MLA/2026/5', assignee: 'Sally Self' }),
      row({
        ref: 'MLA/2026/4',
        assignee: 'Casey Consultee',
        closing: '2026-12-11'
      }),
      row({
        ref: 'MLA/2026/3',
        assignee: 'Casey Consultee',
        closing: '2026-12-10'
      }),
      row({ ref: 'MLA/2026/2', closing: '2026-12-11' }),
      row({ ref: 'MLA/2026/1', closing: '2026-12-11' })
    ]

    test('unassigned first, then forename, then closing date, then reference', () => {
      expect(sortBy(rows, 'assignedTo')).toEqual([
        'MLA/2026/1',
        'MLA/2026/2',
        'MLA/2026/3',
        'MLA/2026/4',
        'MLA/2026/5'
      ])
    })
  })
})
