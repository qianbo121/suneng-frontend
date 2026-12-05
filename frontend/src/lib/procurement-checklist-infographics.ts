import type { InfographicResource } from './infographics';
import { ALUMINUM_TRANSFER_CHECKLIST_SLUG, CRANKSHAFT_CHECKLIST_SLUG } from './news-content-type';

const crankshaft = {
  id: -1011, slug: CRANKSHAFT_CHECKLIST_SLUG, topic: 'procurement', furnaces: ['mesh-belt', 'line'],
  openOriginal: true, flows: [], sourceUrl: 'https://www.jssngyl.cn/zh/news/crankshaft-mesh-belt-quench-temper-supplier-selection',
} satisfies Partial<InfographicResource>;

const aluminum = {
  id: -1012, slug: ALUMINUM_TRANSFER_CHECKLIST_SLUG, topic: 'engineering', furnaces: ['line'],
  openOriginal: true, flows: [], sourceUrl: 'https://www.jssngyl.cn/zh/news/aluminum-solution-quench-transfer-time-acceptance',
} satisfies Partial<InfographicResource>;

export const crankshaftGraphic: InfographicResource = {
  ...crankshaft,
  title: '曲轴调质用网带线选厂家，先核这 3 份资料',
  summary: '用自己的曲轴图纸核对厂家给出的排料图、整线布置图和负载试车记录，看协议里的年产量对应哪一种曲轴、哪一种班制。',
  equipmentLabel: '网带炉',
  image: '/images/infographics/crankshaft-mesh-belt-purchasing-checklist.png',
  imageAlt: '曲轴网带线采购核对图，列出铺料排布、淬火到回火的五段流程，以及核对协议产量所需的带料记录。',
  rows: [
    { label: '排料图', value: '按曲轴图纸和单件重量核对每排件数、排距、摆放方向。', condition: '本例淬火网带工作区宽 1,200 毫米，加热段长 13,800 毫米。带宽相同，换一种排布，每排件数也可能变化。' },
    { label: '整线布置图', value: '托辊网带淬火炉 → 带换热器的淬火槽 → 提升机 → 热风回火炉 → 喷淋冷却室。', condition: '跟同一批曲轴逐段核对停留时间、交接和每小时处理量，尤其要看回火段能否接住前段出料。' },
    { label: '负载试车记录', value: '记录试验曲轴的规格、实际运行时长、合格件数和检验结果。', condition: '拿同一规格的试验记录对照技术协议，另行约定验收产量。' },
  ],
  paragraphs: [
    '先把自己的工件图纸和单件重量交给厂家，请对方在铺料图上标出摆放方向、每排件数和排距。仅知道工作区宽度，还算不出每小时能放多少件。',
    '接着跟同一批曲轴走完整条线，核对淬火、提升交接、回火和喷淋冷却。采购时要问清各段怎样衔接，以及回火和冷却能处理多少件。',
    '江苏苏能工业炉有限公司这份协议列出的曲轴淬火调质最大产量约 100 万件/年，具体随工件尺寸、材料结构和热处理要求而变化。询价时可把自己的代表规格带入同样的核对步骤。',
  ],
  conditions: ['把代表规格、生产班制、有效运行时间和合格件统计方法写进验收约定。'],
  sourceNote: '在官网阅读配套文章《曲轴要做调质，用网带线连续生产，选厂家时看哪几份资料？》',
};

export const aluminumGraphic: InfographicResource = {
  ...aluminum,
  title: '铝合金固溶后快速入水，转移时间怎么约定、怎么验收？',
  summary: '用一套立式固溶炉的铝内胆协议，核对计时起止、满载三次的平均值，以及整线带料验收要留哪些记录。',
  equipmentLabel: '立式固溶炉',
  image: '/images/infographics/aluminum-solution-quench-transfer-checklist.png',
  imageAlt: '铝内胆固溶入水验收图，说明移动式炉体、固定水槽，料框向下入水时的计时起止，以及满载三次测量和性能核验。',
  rows: [
    { label: '计时起止', value: '炉门开启后，料框开始下降时启动秒表。整个料框没入水面时停止。', condition: '人工挂钩、脱钩和等待时间不计入这 12 秒。' },
    { label: '转移时间', value: '按考核规格满载连续测 3 次，三次用时之和除以 3。', condition: '本协议以平均不超过 12 秒为判据；逐次保留秒表原始读数。' },
    { label: '带料验收', value: '各台设备连续运行 3 个炉次或累计正常运行 72 小时，以先达到者为准。', condition: '检查有无影响使用的故障，并核验铝内胆的力学性能。' },
  ],
  paragraphs: [
    '这套高压缠绕瓶铝内胆生产线采用立式固溶炉。移动式炉体、固定水槽，料框向下入水。时效在另一道工序进行。',
    '同样写“转移时间”，起点可能不同。若买方从炉门开始开启就计时，应把开门到料框开始下降这段也列入约定，才好比较厂家的测量结果。',
    '现场将三次满载读数、设备运行记录和工件检测结果对应到同一考核批次，分别核对转移时间、运行情况和工件性能。',
  ],
  conditions: ['12 秒对应图中的设备、负载和计时起止。换工件或换转移机构时，允许时间按买方工艺重新约定。'],
  sourceNote: '在官网阅读配套文章《铝合金固溶后要快速入水，选炉厂家时怎么约定转移时间、怎么验收？》',
};

export const crankshaftGraphicEn: InfographicResource = {
  ...crankshaft,
  title: 'Choosing a mesh-belt line for crankshafts: three records to check',
  summary: 'Ask for the loading layout, timing at each stage and a loaded trial. Match the supplier’s annual output figure to your crankshaft, shift pattern and acceptance criteria.',
  equipmentLabel: 'Mesh-belt furnace',
  image: '/images/infographics/crankshaft-mesh-belt-purchasing-checklist-en.png',
  imageAlt: 'Buyer’s checklist for a crankshaft line, covering belt layout, transfer from quenching to tempering and trial records for accepted output.',
  rows: [
    { label: 'Loading layout', value: 'Use the part drawing and mass to confirm pieces per row, row pitch and orientation.', condition: 'The example quench furnace has a working width of 1,200 mm and a heated length of 13,800 mm.' },
    { label: 'Line timing', value: 'Roller-supported mesh-belt furnace → quench tank with heat exchanger → elevator → hot-air tempering furnace → spray cooling chamber.', condition: 'Follow one batch through every stage and check dwell times, transfers and hourly output.' },
    { label: 'Loaded trial', value: 'Record part size, running hours, accepted pieces and inspection results.', condition: 'Compare trial records for the same part with the agreement, then set the output for acceptance.' },
  ],
  paragraphs: [
    'Ask the supplier to mark orientation, pieces per row and row pitch on the layout. Two layouts can fit different numbers of crankshafts across the same belt width.',
    'Follow the same batch through quenching, lifting, tempering and cooling. Check whether the tempering stage can accept the rate of discharge from quenching.',
    'One Jiangsu Suneng Industrial Furnace Co., Ltd. agreement lists a maximum of about one million quenched and tempered crankshafts per year. The figure depends on part size, material structure and heat-treatment requirements.',
  ],
  conditions: ['Agree the representative part, shift pattern, effective running time and how accepted pieces will be counted.'],
  sourceNote: 'Read the companion article on choosing a crankshaft line (in Chinese).',
};

export const aluminumGraphicEn: InfographicResource = {
  ...aluminum,
  title: 'Aluminium solution treatment: how to time and verify transfer to water',
  summary: 'A composite-cylinder liner line shows how to define the stopwatch interval, average three loaded trials and verify equipment operation and part properties.',
  equipmentLabel: 'Vertical solution furnace',
  image: '/images/infographics/aluminum-solution-quench-transfer-checklist-en.png',
  imageAlt: 'Aluminium liner acceptance checklist showing the transfer timing points, three full-load readings, equipment run and mechanical-property checks.',
  rows: [
    { label: 'Timing points', value: 'After the door opens, start when the basket begins to descend. Stop when the entire basket is submerged.', condition: 'Manual hooking, unhooking and waiting time are not counted in the 12 seconds.' },
    { label: 'Transfer time', value: 'Take three consecutive stopwatch readings at full load for the agreed liner size. Divide their sum by three.', condition: 'The agreement sets a maximum average of 12 seconds. Keep all three readings.' },
    { label: 'Loaded acceptance', value: 'For each unit, run three consecutive furnace loads or accumulate 72 hours of normal operation, whichever comes first.', condition: 'Check for faults affecting use and verify that the liners meet the mechanical-property requirements.' },
  ],
  paragraphs: [
    'The vertical solution furnace on this composite-cylinder liner line has a movable furnace body and a fixed water tank. The basket descends into the water. Ageing takes place in a separate operation.',
    'A buyer timing from the start of door opening will include an extra interval. Agree on both timing points before comparing test results.',
    'Keep the stopwatch readings, equipment operating log and workpiece test report together for the same acceptance batch.',
  ],
  conditions: ['The 12-second limit applies to the agreed equipment, load and timing points. If the workpiece or transfer mechanism changes, agree a new allowable transfer time to suit the buyer’s process.'],
  sourceNote: 'Read the companion article on quench transfer and acceptance (in Chinese).',
};
