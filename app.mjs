import { readFileSync } from 'node:fs'

function parseInstant(instant) {
  const syntax = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/
  const match = typeof instant === 'string' && syntax.exec(instant)
  if (!match) throw new Error('Expected an ISO timestamp with an explicit offset')
  const [, yearText, monthText, dayText] = match
  const year = Number(yearText), month = Number(monthText), day = Number(dayText)
  const february = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28
  const days = [31, february, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const at = new Date(instant)
  if (month < 1 || month > 12 || day < 1 || day > days[month - 1] || !Number.isFinite(at.getTime())) {
    throw new Error('Expected a valid ISO calendar date and time')
  }
  return at
}

function formatYear(year) {
  if (year >= 0 && year <= 9999) return String(year).padStart(4, '0')
  return (year < 0 ? '-' : '+') + String(Math.abs(year)).padStart(6, '0')
}

function analyze({ instant, zones, includeSeconds = false }) {
  const at = parseInstant(instant)
  if (!Array.isArray(zones) || !zones.length || zones.some(zone => typeof zone !== 'string') ||
      new Set(zones).size !== zones.length || typeof includeSeconds !== 'boolean') {
    throw new Error('Expected an ISO timestamp with offset and a distinct zone list')
  }
  const table = zones.map(zone => {
    const format = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, calendar: 'iso8601', era: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: includeSeconds ? '2-digit' : undefined,
      hourCycle: 'h23', timeZoneName: 'longOffset',
    })
    const parts = Object.fromEntries(format.formatToParts(at).map(({ type, value }) => [type, value]))
    const year = parts.era === 'BC' ? 1 - Number(parts.year) : Number(parts.year)
    const date = formatYear(year) + '-' + parts.month + '-' + parts.day
    const time = parts.hour + ':' + parts.minute + (includeSeconds ? ':' + parts.second : '')
    return { zone, date, time, offset: parts.timeZoneName }
  })
  return { utcInstant: at.toISOString(), zones: table.length, dates: new Set(table.map(row => row.date)).size, table }
}

try {
  if (process.argv.length !== 3) throw new Error('Usage: node app.mjs input.json')
  console.log(JSON.stringify(analyze(JSON.parse(readFileSync(process.argv[2], 'utf8')))))
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
