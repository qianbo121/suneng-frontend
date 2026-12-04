import type { InfographicResource } from './infographics';
import { BEARING_RING_INFOGRAPHIC_SLUG } from './news-content-type';

const shared = {
  id: -1010,
  slug: BEARING_RING_INFOGRAPHIC_SLUG,
  topic: 'procurement',
  furnaces: ['mesh-belt'],
  openOriginal: true,
} satisfies Partial<InfographicResource>;

const article = 'bearing-ring-mesh-belt-quench-temper-supplier-checks';

export const bearingRingInfographic: InfographicResource = {
  ...shared,
  title: '小型轴承套圈用网带线淬火回火，选厂家时核对这 4 件事',
  summary: '带上代表性套圈样件、工件图纸和目标件数，请厂家用试样记录说明四件事：铺料稳不稳、变形怎么量、每小时能出多少合格件，以及已有案例能否对上你的工件。',
  equipmentLabel: '网带炉',
  image: '/images/infographics/bearing-ring-mesh-belt-supplier-checklist.png',
  imageAlt: '小型轴承套圈网带线采购核对清单，分四栏说明铺料与交接、变形测量、合格产量计算和同类案例核查。',
  rows: [
    { label: '铺料与交接', value: '记录每排件数、排距和摆放方向。', condition: '选易倾倒、易套叠的规格。能平放的先试单层，留出带边和件间空间，再看出炉交接和入淬姿态。' },
    { label: '变形', value: '在网带中间和两侧取同批、同规格样件，逐件编号。', condition: '入炉前测圆度和端面翘曲。回火后按约定交付状态，在相同位置用同一方法复测。' },
    { label: '合格产量', value: '合格件／小时＝按图检验合格的出料件数 ÷ 实际统计小时数。', condition: '完成约定的冷却、清洗等步骤，同一时段分别记录进料数、出料数和合格件数。' },
    { label: '同类案例', value: '逐项核对套圈、材料、尺寸、装载方式、淬火介质和交付状态。', condition: '请厂家提供铺料、变形和合格出料记录，再比较报价。' },
  ],
  paragraphs: [
    '铺料上限＝每排件数 × 带速 ÷ 排距。带速用米／小时，排距用米，结果是件／小时。用同一批样件走过铺料试排、出炉交接和入淬，记下倾倒、套叠的位置。调整后重新核对每排件数。',
    '重量上限＝这批套圈已核定的整线处理量（公斤／小时）÷ 单件重量（公斤／件）。两种上限取较小值来估算进料。调整带速时，还要核对工件在有效加热段的停留时间。',
    '记录每个编号的装载位置、入淬姿态、前后测量值和判定限值。后续需要磨削的套圈，还要核对最大变形处的加工余量。',
  ],
  flows: [],
  conditions: ['比较产量前，先约定统计时段、图纸的合格判据，以及统计到哪一道工序。', '核对厂家的同类经验时，请对方指出记录中具体处理的是哪种套圈。'],
  sourceNote: '小型轴承套圈用网带线淬火回火，选厂家时怎么核对铺料、变形和合格产量？',
  sourceUrl: '/zh/news/' + article,
};

export const bearingRingInfographicEn: InfographicResource = {
  ...shared,
  title: 'Small bearing rings on a mesh-belt quench and temper line: four checks for choosing a supplier',
  summary: 'Take representative rings, the part drawing and your target piece count to the supplier. Ask for trial records covering loading and transfer, distortion, accepted output per hour and comparable applications.',
  equipmentLabel: 'Mesh-belt furnace',
  image: '/images/infographics/bearing-ring-mesh-belt-supplier-checklist-en.png',
  imageAlt: 'Four procurement checks for small bearing rings on a mesh-belt line, with trial-loading, distortion and accepted-output calculations and a checklist for comparing applications.',
  rows: [
    { label: 'Loading and transfer', value: 'Record rings per row, row pitch and orientation.', condition: 'Choose sizes prone to tipping or nesting. Try a single layer where rings can lie flat, leave clearance, and observe furnace discharge and quench entry.' },
    { label: 'Distortion', value: 'Number rings of the same size and batch at the centre and both edges of the belt.', condition: 'Measure roundness and end-face warpage before heating. After tempering, repeat at the same points with the same method in the agreed delivery condition.' },
    { label: 'Accepted output', value: 'Accepted pieces per hour = discharged pieces passing the drawing checks ÷ actual observation hours.', condition: 'Count feed, discharge and accepted pieces separately over the same period, after agreed steps such as cooling and washing.' },
    { label: 'Comparable applications', value: 'Match the ring, material, dimensions, loading method, quench medium and delivery condition.', condition: 'Ask for loading, distortion and accepted-output records before comparing quotations.' },
  ],
  paragraphs: [
    'Layout limit = rings per row × belt speed ÷ row pitch. Use metres per hour for speed and metres for pitch to get pieces per hour. Follow the same sample batch through loading, discharge and quench entry. Record where rings tip or nest, and recount the rings per row after adjustments.',
    'Weight limit = verified line throughput for these rings (kg/h) ÷ mass per ring (kg/piece). Use the lower of the two limits to estimate feed. When changing belt speed, check residence time in the effective heating zone.',
    'For each numbered ring, record belt position, orientation at quench entry, before-and-after measurements and the acceptance limit. If grinding follows, check the machining allowance at the point of greatest distortion.',
  ],
  flows: [],
  conditions: ['Agree the counting period, drawing criteria and final process step before comparing output.', 'For a reference project, ask which specific bearing ring is identified in the trial records.'],
  sourceNote: 'Read the companion article on checking loading, distortion and accepted output for small bearing rings.',
  sourceUrl: '/en/news/' + article,
};
