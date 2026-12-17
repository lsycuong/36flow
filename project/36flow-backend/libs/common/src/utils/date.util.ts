const CAMPAIGN_TIME_ZONE_OFFSET_HOURS = 7

export function getVietnamDateParts(date: Date) {
  const shifted = new Date(date.getTime() + CAMPAIGN_TIME_ZONE_OFFSET_HOURS * 3600000)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  }
}

export function setPostTimeInVietnam(date: Date, hour: number, minute = 0) {
  const parts = getVietnamDateParts(date)
  date.setTime(Date.UTC(parts.year, parts.month, parts.day, hour - CAMPAIGN_TIME_ZONE_OFFSET_HOURS, minute, 0, 0))
}
