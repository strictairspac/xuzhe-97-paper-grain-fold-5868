import type { Direction, Finding, Item, Mark, Parameters, Result } from '../core/types'

export type PairRow = {item: Item; difference: number; whiteDelta: number}
export type GroupAssessment = {
  name: string
  rows: PairRow[]
  validPairs: number
  mid: number
  spread: number
  referenceDirection: Direction
  direction: Direction
  decided: boolean
  strong: boolean
  inconsistent: boolean
  opposite: PairRow[]
  issues: string[]
}
export type Assessment = {
  groups: GroupAssessment[]
  invalidItems: Item[]
  folded: number
  validPairs: number
}
const show = (value: number) => value.toFixed(1)
function bounded(value: string | number | undefined, fallback: number, lower: number, upper: number) {
  const parsed = value === undefined || String(value).trim() === '' ? NaN : Number(value)
  return Number.isFinite(parsed) ? Math.min(upper, Math.max(lower, parsed)) : fallback
}
function median(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
function settings(parameters: Parameters) {
  return {
    minPairs: Math.ceil(bounded(parameters.minPairs, 3, 2, 10)),
    minDiff: bounded(parameters.minimumContrast, 9, 1, 100),
    maxSpread: bounded(parameters.maxSpread, 12, 0, 100),
    allowedWhite: bounded(parameters.whiteAllowance, 1, 0, 40),
  }
}
function sampleTime(item: Item) {
  const parsed = Date.parse(item.sampledAt ?? '')
  return Number.isFinite(parsed) ? parsed : -Infinity
}
export function laterSample(candidate: Item, kept: Item) {
  const [a, b] = [sampleTime(candidate), sampleTime(kept)]
  return a > b || (a === b && (candidate.receiptId ?? '') > (kept.receiptId ?? ''))
}
export function assess(items: Item[], parameters: Parameters): Assessment {
  const { minPairs, minDiff, maxSpread, allowedWhite } = settings(parameters)

  // 同号试条可能被补样重交。只保留较晚实测的一条；读数完全相同的重交只算一次。
  const latest = new Map<string, Item>()
  let folded = 0
  for (const item of items) {
    const kept = latest.get(item.id)
    if (!kept) latest.set(item.id, item)
    else if (laterSample(item, kept)) {
      latest.set(item.id, item)
      folded += 1
    } else {
      folded += 1
    }
  }

  const grouped = new Map<string, PairRow[]>()
  const invalidItems: Item[] = []
  for (const item of latest.values()) {
    const rows = grouped.get(item.group) ?? []
    grouped.set(item.group, rows)
    const {longForce, shortForce, longWhite, shortWhite} = item.values
    const [a, b, aw, bw] = [longForce, shortForce, longWhite, shortWhite].map(value => bounded(value, NaN, -Infinity, Infinity))
    if (![a, b, aw, bw].every(Number.isFinite) || a <= 0 || b <= 0 || a > 30 || b > 30
      || aw < 0 || bw < 0 || aw > 40 || bw > 40) {
      invalidItems.push(item)
      continue
    }
    rows.push({item, difference: 200 * (b - a) / (a + b), whiteDelta: aw - bw})
  }

  const groups: GroupAssessment[] = []
  for (const [name, rows] of grouped) {
    const diffs = rows.map(row => row.difference)
    const mid = diffs.length ? median(diffs) : 0
    const spread = diffs.length ? Math.max(...diffs) - Math.min(...diffs) : 0
    const referenceDirection: Direction = mid >= 0 ? '长边' : '短边'
    const opposite = rows.filter(row => row.whiteDelta * (mid >= 0 ? 1 : -1) > allowedWhite + 1e-9)
    const split = diffs.some(difference => difference * mid < 0)
    const issues: string[] = []
    if (rows.length < minPairs) issues.push(`至少需 ${minPairs} 对有效记录`)
    if (Math.abs(mid) < minDiff) issues.push('双向折力差偏小')
    if (spread > maxSpread || split) issues.push(split ? '重复试条方向相反' : '折力差极差偏大')
    if (Math.abs(mid) >= minDiff && opposite.length) issues.push(`发白反向 ${opposite.length} 对`)
    groups.push({
      name, rows, validPairs: rows.length, mid, spread, referenceDirection, direction: referenceDirection,
      decided: !issues.length, strong: Math.abs(mid) >= minDiff, inconsistent: spread > maxSpread || split,
      opposite, issues,
    })
  }
  return { groups, invalidItems, folded, validPairs: groups.reduce((sum, group) => sum + group.validPairs, 0) }
}
export function evaluate(items: Item[], parameters: Parameters): Result {
  const { minDiff } = settings(parameters)
  const assessment = assess(items, parameters)
  const marks: Mark[] = []
  const batches: Finding[] = []
  const samples: Finding[] = []
  let agreedLong = 0
  let agreedShort = 0
  let inconsistent = 0
  let invalid = assessment.invalidItems.length

  for (const group of assessment.groups) {
    if (group.decided) {
      if (group.mid > 0) agreedLong += 1
      else agreedShort += 1
    }
    if (group.inconsistent) inconsistent += 1
    const values = group.rows.length
      ? `${group.rows.length} 对有效，中位折力差 ${show(group.mid)}%，极差 ${show(group.spread)} 个百分点。`
      : '当前没有有效试条。'
    batches.push({id: 'paper-' + group.name, title: group.name,
      value: group.issues.length ? '复核后裁切' : `折线平行${group.referenceDirection}`,
      detail: values + (group.issues.length ? `复核项：${group.issues.join('、')}。` : '可按此向安排装订版式。'),
      tone: group.issues.length ? 'warn' : 'good'})
    if (group.rows.length) marks.push({label: group.name, group: '纸批中位数', value: group.mid, limit: group.mid >= 0 ? minDiff : -minDiff})
    for (const row of group.rows) {
      samples.push({id: row.item.id, title: row.item.name, value: `${show(row.difference)}%`,
        detail: `长边向比短边向多发白 ${show(row.whiteDelta)} mm。正折力差表示长边向省力。` + (row.item.sampledAt ? `按较晚实测 ${row.item.sampledAt.slice(11, 16)} 判读。` : ''),
        tone: group.opposite.includes(row) && group.strong ? 'warn' : 'neutral'})
    }
  }
  for (const item of assessment.invalidItems) {
    samples.push({id: item.id, title: item.name, value: '读数有缺', detail: '补齐双向正折力和两向发白长度。', tone: 'warn'})
  }
  const decided = agreedLong + agreedShort
  const metrics = [
    {label: '长边折线', value: `${agreedLong} 批`, detail: '可顺原纸长边试折'},
    {label: '短边折线', value: `${agreedShort} 批`, detail: '可顺原纸短边试折'},
    {label: '重复差异', value: `${inconsistent} 批`, detail: '极差超限或至少一对方向相反'},
    {label: '读数有缺', value: `${invalid} 对`, detail: '这部分记录暂不参与折向判读'},
  ]
  if (assessment.folded) metrics.push({label: '同号重交', value: `${assessment.folded} 条`, detail: '按较晚实测只计一次，已折叠'})
  return {
    headline: assessment.groups.length ? `${decided} 批可给折向，${assessment.groups.length - decided} 批需复核` : '请先登记同一纸批的双向试条',
    summary: '正的纸批中位差表示折线沿长边时较省力，负值表示沿短边较省力。重复方向和发白记录一并复核。',
    metrics,
    findings: [...batches, ...samples],
    plot: {title: '纸批双向折力差中位数', unit: '%', variant: 'bars', marks},
  }
}
