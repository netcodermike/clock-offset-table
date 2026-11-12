import { readFileSync } from 'node:fs'

function analyze({instant, zones}) {
  if (typeof instant !== 'string' || !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(instant) ||
      !Number.isFinite(Date.parse(instant)) || !Array.isArray(zones) || !zones.length ||
      zones.some(zone => typeof zone !== 'string') || new Set(zones).size !== zones.length) {
    throw new Error('Expected an ISO timestamp with offset and a distinct zone list')
  }
  const at = new Date(instant)
  const table = zones.map(zone => {
    const format = new Intl.DateTimeFormat('en-CA', {
      timeZone:zone, year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',
      hourCycle:'h23',timeZoneName:'longOffset',
    })
    const parts = Object.fromEntries(format.formatToParts(at).map(({type,value})=>[type,value]))
    return {zone,date:parts.year+'-'+parts.month+'-'+parts.day,time:parts.hour+':'+parts.minute,offset:parts.timeZoneName}
  })
  return {zones:table.length,dates:new Set(table.map(row=>row.date)).size,table}
}

try {
  if (process.argv.length !== 3) throw new Error('Usage: node app.mjs input.json')
  console.log(JSON.stringify(analyze(JSON.parse(readFileSync(process.argv[2], 'utf8')))))
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
