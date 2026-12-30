import { ACTIVITY_LABELS } from '#src/server/common/constants/activities.js'
import { getActivityVariantFromSubType } from '#src/server/common/helpers/activity-details/activity-variants.js'
import { SUBTYPES_REQUIRING_CONSTRUCTION_DRAWING } from '#src/server/marine-licence/site-details/type-of-activity/constants.js'

const ACTIVITY_SUB_TYPE_MAP = {
  'construction-type-1': {
    label: 'Construction of new marine works',
    heading: "What you're constructing",
    externalUserHeading: 'What is being constructed'
  },
  'construction-type-2': {
    label: 'Maintenance of existing marine works',
    heading: "What you're maintaining",
    externalUserHeading: 'What is being maintained'
  },
  'construction-type-3': {
    label:
      'Alteration or improvement, including extending, of existing marine works',
    heading: "What you're altering or improving",
    externalUserHeading: 'What is being altered or improved'
  },
  'deposit-type-1': {
    label: 'Continuation of existing deposit activity',
    heading: "What deposit activity you're continuing",
    externalUserHeading: 'What deposit activity is being continued'
  },
  'deposit-type-2': {
    label: 'Deposit of something new',
    heading: "What new deposit activity you're doing",
    externalUserHeading: 'What new deposit activity is being done'
  },
  'deposit-type-3': {
    label: 'Replacing existing object',
    heading:
      "What deposit activity you're doing that replaces an existing object",
    externalUserHeading:
      'What deposit activity is being done that replace an existing object'
  },
  'removal-type-1': {
    label: 'One off first time removal',
    heading: "What you're removing for the first time on a one off basis",
    externalUserHeading: 'What is being removed for the first time'
  },
  'removal-type-2': {
    label: 'Removal as part of an ongoing or routine activity',
    heading: "What you're removing on an ongoing basis",
    externalUserHeading: 'What is being removed on an ongoing basis'
  },
  'removal-type-3': {
    label: 'Removal for replacement',
    heading: "What you're removing as part of replacement activity",
    externalUserHeading: 'What is being removed as part of replacement activity'
  },
  'removal-type-4': {
    label: 'Removal for relocation',
    heading: "What you're removing for relocation",
    externalUserHeading: 'What is being removed for relocation'
  }
}

const OTHER_ACTIVITY_PREFIXES = {
  construction: 'Other structures',
  deposit: 'Other deposits',
  removal: 'Other substances or objects'
}

const UNKNOWN_SUB_TYPE_HEADING = 'Activities'

export const formatActivitySubTypeHeading = (activitySubType) =>
  ACTIVITY_SUB_TYPE_MAP[activitySubType]?.heading ?? null

export const formatActivitySubTypeExternalUserHeading = (activitySubType) =>
  ACTIVITY_SUB_TYPE_MAP[activitySubType]?.externalUserHeading ?? null

export const formatActivitySubTypeLabel = (activitySubType) =>
  ACTIVITY_SUB_TYPE_MAP[activitySubType]?.label ?? null

export const getOtherActivityLabel = (activityType, otherText) => {
  const prefix = OTHER_ACTIVITY_PREFIXES[activityType]
  return prefix ? `${prefix}: ${otherText}` : otherText
}

export const formatCompletionDate = (completionDate) => {
  if (typeof completionDate === 'string') {
    return completionDate
  }

  if (!completionDate?.date) {
    return null
  }
  return completionDate.date === 'no'
    ? 'Not needed to be completed by a certain date'
    : completionDate.reason
}

export const formatActivityMonths = (activityMonths) => {
  if (typeof activityMonths === 'string') {
    return activityMonths
  }

  if (!activityMonths?.months) {
    return null
  }
  return activityMonths.months === 'no' ? 'No' : activityMonths.details
}

export const mapActivitySelections = (activities, activityType) => {
  if (typeof activities === 'string') {
    return [activities]
  }

  return (activities?.selections ?? []).map((selection) =>
    selection === 'other'
      ? getOtherActivityLabel(activityType, activities.otherActivity)
      : ACTIVITY_LABELS[selection]
  )
}

export const formatActivityDuration = (activityDuration = {}) => {
  if (typeof activityDuration === 'string') {
    return activityDuration
  }

  const { years, months } = activityDuration

  if (years == null || months == null) {
    return null
  }

  const yearLabel = years > 1 ? 'years' : 'year'

  if (months === 0) {
    return `${years} ${yearLabel}`
  }

  const monthLabel = months > 1 ? 'months' : 'month'

  if (years === 0) {
    return `${months} ${monthLabel}`
  }

  return `${years} ${yearLabel}, ${months} ${monthLabel}`
}

// Consultees receive redacted text in place of the sub type code, so the real heading is neither available nor safe to show
const getUnknownSubTypeHeading = (activitySubType) =>
  activitySubType && !ACTIVITY_SUB_TYPE_MAP[activitySubType]
    ? UNKNOWN_SUB_TYPE_HEADING
    : null

export const parseActivityDetails = (siteDetails) => {
  const activityDetails = siteDetails.activityDetails ?? []

  return activityDetails.map((activity) => ({
    ...activity,
    activityDuration: formatActivityDuration(activity.activityDuration),
    activitySubType:
      formatActivitySubTypeLabel(activity.activitySubType) ??
      activity.activitySubType,
    activityHeading:
      formatActivitySubTypeHeading(activity.activitySubType) ??
      getUnknownSubTypeHeading(activity.activitySubType),
    activityHeadingExternalUser:
      formatActivitySubTypeExternalUserHeading(activity.activitySubType) ??
      getUnknownSubTypeHeading(activity.activitySubType),
    activityLink: `/marine-licence/activity-details/${getActivityVariantFromSubType(activity.activitySubType)}`,
    requiresConstructionDrawing:
      SUBTYPES_REQUIRING_CONSTRUCTION_DRAWING.includes(
        activity.activitySubType
      ),
    activities: mapActivitySelections(
      activity.activities,
      activity.activityType
    ),
    completionDate: formatCompletionDate(activity.completionDate),
    activityMonths: formatActivityMonths(activity.activityMonths)
  }))
}
