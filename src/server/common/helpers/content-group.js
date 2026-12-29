export const contentGroups = {
  HOME: 'home',
  SUBMISSION: 'submission',
  EXEMPTION: 'exemption',
  MARINE_LICENCE: 'marine licence',
  IAT: 'iat',
  CONSULTATION: 'consultation',
  PUBLIC_REGISTER: 'public register',
  VIEW_DETAILS: 'view details',
  GUIDANCE: 'guidance',
  HELP: 'help',
  ADMIN: 'admin',
  OTHER: 'other'
}

// Ordered: the first matching prefix wins, so exceptions sit above the
// general rule for their journey.
const rules = [
  ['/marine-licence/redaction', contentGroups.ADMIN],
  ['/marine-licence/location-csv-download', contentGroups.ADMIN],
  ['/marine-licence/view-details', contentGroups.VIEW_DETAILS],
  ['/marine-licence/view-public-details', contentGroups.VIEW_DETAILS],
  ['/marine-licence/consultation-details', contentGroups.CONSULTATION],
  ['/marine-licence/consultation-response', contentGroups.CONSULTATION],
  ['/marine-licence/assign-consultation', contentGroups.CONSULTATION],
  ['/marine-licence/notification-of-application', contentGroups.CONSULTATION],
  ['/marine-licence/request-for-advice', contentGroups.CONSULTATION],
  ['/marine-licence/comment', contentGroups.PUBLIC_REGISTER],
  ['/marine-licence', contentGroups.MARINE_LICENCE],

  ['/exemption/view-details', contentGroups.VIEW_DETAILS],
  ['/exemption/view-public-details', contentGroups.VIEW_DETAILS],
  ['/exemption', contentGroups.EXEMPTION],

  ['/journey/self-service', contentGroups.IAT],
  ['/home', contentGroups.HOME],
  ['/submissions', contentGroups.SUBMISSION],
  ['/consultations', contentGroups.CONSULTATION],
  ['/public-register', contentGroups.PUBLIC_REGISTER],
  ['/view-details', contentGroups.VIEW_DETAILS],
  ['/guidance', contentGroups.GUIDANCE],
  ['/help', contentGroups.HELP],
  ['/admin', contentGroups.ADMIN],

  ['/about', contentGroups.OTHER],
  ['/declaration', contentGroups.OTHER],
  ['/confirm-agent', contentGroups.OTHER],
  ['/confirm-employee', contentGroups.OTHER],
  ['/confirm-individual', contentGroups.OTHER],
  ['/need-to-create-defra-account-as-individual', contentGroups.OTHER],
  ['/need-to-create-defra-account-as-employee', contentGroups.OTHER],
  ['/{any*}', contentGroups.OTHER]
]

const matches = (routePath, prefix) =>
  routePath === prefix || routePath.startsWith(`${prefix}/`)

export const findContentGroup = (routePath) =>
  rules.find(([prefix]) => matches(routePath, prefix))?.[1]

export const getContentGroup = (routePath = '') =>
  findContentGroup(routePath) ?? contentGroups.OTHER
