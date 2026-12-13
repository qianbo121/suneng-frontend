import type { InfographicResource } from './infographics';

export const supplierSelectionInfographics: InfographicResource[] = [
  {
    id: -1015,
    slug: 'circlip-retaining-ring-mesh-belt-selection',
    title: '卡簧、挡圈怕变形，淬火回火网带线怎么选？',
    summary: '给容易翻面或勾挂的薄件逐件编号。试铺时记它在网带上的位置，回火后找回同一件，按图纸核对开口尺寸和平面度。',
    topic: 'selection',
    equipmentLabel: '网带炉',
    furnaces: ['mesh-belt', 'line'],
    image: '/images/infographics/circlip-retaining-ring-mesh-belt-selection.png',
    imageAlt: '卡簧和挡圈网带线选厂图解，展示样件 A01 从入炉前、网带左中右位置试铺到回火后复测的记录方法。',
    imageSize: { width: 1024, height: 1536 },
    openOriginal: true,
    rows: [
      { label: '入炉前', value: '选容易翻面或勾挂的规格，逐件编号。', condition: '按约定的支承和测点量开口尺寸、平面度，留下初值。' },
      { label: '试铺交接', value: '从单层开始，观察网带左侧、中部和右侧。', condition: '记下翻面或套叠的位置；调过间距后，重新数每排件数。' },
      { label: '回火后', value: '找回同一编号，在约定的交付状态复测。', condition: '沿用入炉前的支承、测点和测量方法。' },
    ],
    flows: [
      { title: '图纸给成品限值', text: '用回火后的最终读数验收开口尺寸或平面度。硬度按图纸另验。' },
      { title: '图纸另有前后变化量要求', text: '以同一件样件入炉前和回火后的两次读数核对变化量。' },
    ],
    paragraphs: [
      '江苏苏能工业炉有限公司可按卡簧、挡圈图纸评估连续淬火回火线，用代表样件确认铺料和复测条件。',
      '河南天利热工装备股份有限公司的设备页列有小型合金件、五金件的淬火和回火。询价时，还要核对这批薄件的交接方式和试样条件。',
      '浙江佳辉炉业有限公司的不锈钢卡簧设备页写的是光亮固溶、去应力退火。工件同名时，仍需按图纸逐项核对所需的淬火和回火工序。',
    ],
    conditions: [
      '请两家各交一份逐件记录，列明样件编号、网带位置、测点、入炉前读数、回火后读数和图纸限值。图中 A01 为编号例子。',
      '如果只拿到整盘平均值，请补最易变形规格的逐件数据。',
    ],
    sourceNote: '苏能网带炉可试铺的工件与条件',
    sourceUrl: '/zh/products/detail/mesh-belt-furnace',
    references: [
      { label: '天利《网带淬火生产线》（页面未标日期）', href: 'http://www.tianligongyelu.com/proinfo/21.html' },
      { label: '佳辉《不锈钢卡簧光亮热处理炉》（2022 年 4 月 13 日）', href: 'http://www.cxjhfi.com/products_view.asp?id=1672' },
    ],
  },
  {
    id: -1014,
    slug: 'forklift-quench-water-entry-timing',
    title: '叉车式快速淬火炉怎么比入水时间？',
    summary: '长棒料的 30 秒和不锈钢管件、法兰的 50 秒，分别是两套设备在不同装载条件下的协议上限。比较报价，先对齐重量、起表动作和停表动作。',
    topic: 'engineering',
    equipmentLabel: '叉车炉',
    furnaces: [],
    image: '/images/infographics/forklift-quench-water-entry-timing.png',
    imageAlt: '叉车式快速淬火炉入水计时图解，比较两套协议的装载与时限，并用三幅设备图标出开门、工件外移和整批浸没。',
    imageSize: { width: 1536, height: 2304 },
    openOriginal: true,
    rows: [
      { label: '长棒料淬火', value: 'RX4-850-12，每炉 5 吨，仅计棒料。', condition: '协议上限 30 秒。从炉门开到位、棒料开始外移起，到整批棒料全部浸没止。' },
      { label: '不锈钢管件、法兰固溶', value: 'RX4-420-11，每炉 7 吨，工件与料筐合计。', condition: '协议上限 50 秒。从工件开始向炉外移动起，到整批工件全部浸没止。' },
    ],
    flows: [
      { title: '把起表动作指清楚', text: '图中①是炉门开始打开，②是工件开始外移，③是整批工件全部浸没。苏能这两套配置均按②到③约定。' },
      { title: '按同一口径比报价', text: '其他报价若从①开始计时，先请厂家按相同的起表、停表动作说明时限。实际用时查对应装载的一炉计时记录。' },
    ],
    paragraphs: [
      '武汉市汉口电炉有限责任公司的设备页介绍移动叉车转运热工件，以及单炉单车配置。询价时，请对方按本批装载画出炉门、叉车和水槽位置，圈出计时动作。',
      '湖州中科炉业科技有限公司于 2025 年 3 月 27 日报道，其为客户定制的 30 吨电加热叉车炉已完成安装调试。要比较入水用时，还需工件和装载方式相近的一炉计时记录。',
      '江苏苏能工业炉有限公司在长棒料淬火和管件、法兰固溶的技术协议里分别约定了装载重量与入水时限。把工件净重、含筐总重和整批浸没要求一并交给厂家核对配置。',
    ],
    conditions: [
      '询价单同一行填写工件净重、是否含筐、起表动作、停表动作和协议时限，附上工件尺寸、整炉装载方式与水槽位置。',
      '30 秒、50 秒各自对应表中那套设备和装载。核验本批实际用时，须看对应计时记录。',
    ],
    sourceNote: '苏能叉车炉两套配置的装载与计时说明',
    sourceUrl: '/zh/products/detail/shovel-furnace',
    references: [
      { label: '汉口电炉叉车式快速淬火炉设备页（页面未标日期）', href: 'https://www.hkfurnace.cn/products/chl_ccskschl.shtml' },
      { label: '中科炉业 30 吨电加热叉车炉安装调试报道（2025 年 3 月 27 日）', href: 'http://www.hxdianlu.net/marticle_view.asp?id=438' },
    ],
  },
  {
    id: -1013,
    slug: 'chain-plates-pins-mesh-belt-selection',
    title: '链片和销轴连续淬火回火，网带线厂家怎么选？',
    summary: '链片看薄边会不会搭接，销轴看交接时会不会滚到一侧。两种工件分开试铺、分开复测，再按各自每小时的合格件数比较报价。',
    topic: 'selection',
    equipmentLabel: '网带炉',
    furnaces: ['mesh-belt', 'line'],
    image: '/images/infographics/chain-plates-pins-mesh-belt-selection.png',
    imageAlt: '链片与销轴网带线选厂图解，用两幅试铺图说明薄边搭接、销轴聚集，并列出两种工件的复测与合格产量算法。',
    imageSize: { width: 1024, height: 1536 },
    openOriginal: true,
    rows: [
      { label: '两孔链片', value: '按拟生产摆向平放，记录每排件数和排距，跟到网带末端看薄边搭接。', condition: '图纸要求平面度时，同一片在入炉前、回火后按同一基准复测。' },
      { label: '圆柱形销轴', value: '同规格单独试铺，看交接时是否滚向一侧、挤在一起。改变摆向后重新计数。', condition: '图纸要求直线度时，保留同一根销轴的前后读数；硬度按图纸指定的位置和方法检验。' },
    ],
    flows: [
      { title: '理论进料（件／小时）', text: '每米稳定铺料件数 × 工艺带速（米／小时）。' },
      { title: '合格出件（件／小时）', text: '该时段合格出料件数 ÷ 实际统计小时数。链片、销轴各报一行，另记换料和停机。' },
    ],
    paragraphs: [
      '江苏苏能工业炉有限公司可按链片、销轴的材料、尺寸和图纸评估网带连续淬火回火线。先用样件确认摆料方式，走完淬火和回火后再复测变形。',
      '江苏丰东热技术有限公司的 UM 设备页列有链条，也列出淬火和回火工艺。询价时请厂家核对具体链片或销轴的交接方式，以及报价配置实际包含的工序。',
      '要求同类业绩时，请厂家提供能对应本次工件、设备和项目阶段的记录。比较报价时，用同规格工件每小时的合格件数。',
    ],
    conditions: [
      '链片和销轴分别记录试铺、复测和合格出件数。理论进料量只能用来核对铺料与带速。',
      '图纸给出测量基准或硬度检验位置时，两家的试样都沿用相同要求。',
    ],
    sourceNote: '苏能网带炉的链片、销轴试铺与复测条件',
    sourceUrl: '/zh/products/detail/mesh-belt-furnace',
    references: [
      { label: '丰东《UM网带式连续气体渗碳淬火炉》（页面未标日期）', href: 'http://www.fengdong.com/product/946.htm' },
    ],
  },
];
