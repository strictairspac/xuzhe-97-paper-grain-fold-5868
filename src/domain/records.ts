import type { Direction, Field, Item } from '../core/types'

export const fields: Field[] = [
  {key: 'longForce', label: '长边向折力', unit: 'N', type: 'number', min: 0.01, max: 30, step: 0.01},
  {key: 'shortForce', label: '短边向折力', unit: 'N', type: 'number', min: 0.01, max: 30, step: 0.01},
  {key: 'longWhite', label: '长边向发白长度', unit: 'mm', type: 'number', min: 0, max: 40, step: 0.1},
  {key: 'shortWhite', label: '短边向发白长度', unit: 'mm', type: 'number', min: 0, max: 40, step: 0.1},
]

function pair(group: string, batch: string, n: number, longForce: number, shortForce: number, longWhite: number, shortWhite: number, note: string): Item {
  return {id: `${batch}-${n}`, name: `${group} · 第${n}对`, group, note, source: 'seed', values: {longForce, shortForce, longWhite, shortWhite}}
}

export const seedRecords: Item[] = [
  pair('松烟灰卡', 'SG', 1, 1.56, 1.95, 0.6, 3.5, '靠短边取双向试条。'),
  pair('松烟灰卡', 'SG', 2, 1.59, 1.98, 0.8, 3.7, '中部取样，短边向有连线状发白。'),
  pair('松烟灰卡', 'SG', 3, 1.54, 1.89, 0.7, 3.4, '同夹距和折角。'),
  pair('美术白页', 'AW', 1, 1.76, 1.55, 1.1, 0.6, '原纸来自同一刀，含水条件一致。'),
  pair('美术白页', 'AW', 2, 1.73, 1.51, 1.2, 0.5, '折线略有亮痕。'),
  pair('美术白页', 'AW', 3, 1.75, 1.54, 1.2, 0.7, '重复试条来自同一原纸。'),
  pair('山藤棕纸', 'BT', 1, 1.66, 1.73, 1.6, 1.5, '手工纸局部厚薄略异。'),
  pair('山藤棕纸', 'BT', 2, 1.77, 1.59, 1.4, 3.6, '试条取自中部密纹。'),
  pair('山藤棕纸', 'BT', 3, 1.54, 1.79, 1.2, 2.2, '靠原纸另一角偏薄。'),
]

// 裁切单：二十页已按原折向裁完，余下十三页待裁；补样把后十三页的折向从长边翻到短边。
export const CUT_PAGE_COUNT = 33
export const CUT_BATCHES: Record<string, string> = { SG: '松烟灰卡', AW: '美术白页', BT: '山藤棕纸' }
export const initialCutPlan = {
  batch: 'SG',
  cutPages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
  pendingPages: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33],
}
export const initialSlipDirection: Direction = '长边'

export type ReceiptRow = {
  row: number
  id: string
  name: string
  group: string
  direction: Direction
  sampledAt: string
  values: Record<string, number>
  note: string
}
export type Receipt = { id: string; receivedAt: string; label: string; rows: ReceiptRow[]; pageIds: number[] }

export const receiptRows: ReceiptRow[] = [
  {row: 1, id: 'SG-1', name: '松烟灰卡 · 第1对', group: '松烟灰卡', direction: '短边', sampledAt: '2026-12-07T10:05',
    values: {longForce: 1.86, shortForce: 1.62, longWhite: 2.9, shortWhite: 0.7}, note: '补样改读数：短边向折力由 1.95 改为 1.62，长边向由 1.56 改为 1.86。'},
  {row: 2, id: 'SG-2', name: '松烟灰卡 · 第2对', group: '松烟灰卡', direction: '短边', sampledAt: '2026-12-07T10:05',
    values: {longForce: 1.90, shortForce: 1.60, longWhite: 3.2, shortWhite: 0.9}, note: '补样改读数：双向折力按同一夹具复测。'},
  {row: 3, id: 'SG-3', name: '松烟灰卡 · 第3对', group: '松烟灰卡', direction: '短边', sampledAt: '2026-12-07T10:05',
    values: {longForce: 1.82, shortForce: 1.59, longWhite: 2.7, shortWhite: 0.6}, note: '补样改读数：短边向发白略收。'},
  {row: 4, id: 'AW-1', name: '美术白页 · 第1对', group: '美术白页', direction: '长边', sampledAt: '2026-12-07T10:22',
    values: {longForce: 1.76, shortForce: 1.55, longWhite: 1.1, shortWhite: 0.6}, note: '同值重交，读数与早班一致。'},
  {row: 5, id: 'BT-1', name: '山藤棕纸 · 第1对', group: '山藤棕纸', direction: '长边', sampledAt: '2026-12-07T10:34',
    values: {longForce: 1.66, shortForce: 1.73, longWhite: 1.6, shortWhite: 1.5}, note: '同值重交，仅补取样位置说明。'},
  {row: 6, id: 'AW-4', name: '美术白页 · 第4对', group: '美术白页', direction: '长边', sampledAt: '2026-12-07T10:22',
    values: {longForce: 1.74, shortForce: 1.52, longWhite: 1.2, shortWhite: 0.5}, note: '补样新增成对试条，补足重复数。'},
]

const row = (id: string): ReceiptRow => ({...receiptRows.find(entry => entry.id === id)!})

export const receipts: Receipt[] = [
  {id: 'ZB-1001', receivedAt: '2026-12-07T10:40', label: '松烟灰补样回执', pageIds: [], rows: ['SG-1', 'SG-2', 'SG-3'].map(row)},
  {id: 'ZB-1002', receivedAt: '2026-12-07T10:48', label: '美术白补样回执', pageIds: [], rows: ['AW-1', 'AW-4'].map(row)},
  {id: 'ZB-1003', receivedAt: '2026-12-07T11:02', label: '山藤棕补样回执', pageIds: [], rows: [row('BT-1')]},
  {id: 'ZB-1004', receivedAt: '2026-12-07T11:15', label: '松烟灰同号重交回执', pageIds: [], rows: ['SG-1', 'SG-2'].map(id => ({
    ...row(id), note: '同号重交，读数与 ZB-1001 相同，只补注取样位置。',
  }))},
]

// 二十页已裁，折向依据锁定在当时早班读数。
export const initialSlipBasis: Item[] = ['SG-1', 'SG-2', 'SG-3'].map(id => {
  const item = seedRecords.find(record => record.id === id)!
  return {...item, source: 'seed' as const, receiptId: 'ZB-0901', sampledAt: '2026-12-07T09:40'}
})