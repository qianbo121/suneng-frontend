import { additionalFurnaces } from './additional-furnaces';
import productionLineHeroImages from './production-line-hero-images.json';

export type HomeProductionLine = {
  id: string;
  title: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  applicable: string;
  summary: string;
  steps: readonly string[];
  accentSteps: readonly string[];
  temperatureNote?: string;
  typicalTemperature: number;
  minimumTemperature: number;
  maximumTemperature: number;
  href: string;
};

export type HomeSingleFurnace = {
  id: string;
  animationKind: FurnaceAnimationKind;
  englishName: string;
  nameEn: string;
  name: string;
  description: string;
  descriptionEn: string;
  image: string;
  imageAlt: string;
  href: string;
};

export type FurnaceAnimationKind =
  | 'box'
  | 'trolley'
  | 'pit'
  | 'bell'
  | 'pusher'
  | 'mesh'
  | 'roller'
  | 'rotary'
  | 'shovel'
  | 'walking'
  | 'elevator'
  | 'nitriding';

export const homeProductionLines = [
  {
    id: 'roller-mesh-belt-line',
    title: '网带式连续退火与回火生产线',
    image: productionLineHeroImages['roller-mesh-belt-line'].src,
    imageAlt: productionLineHeroImages['roller-mesh-belt-line'].alt,
    imagePosition: 'center',
    applicable: '可稳定铺料的中小型钢件',
    summary: '连续退火或已淬火件回火',
    steps: ['上料布料', '加热', '保温', '受控冷却', '下料', '检验'],
    accentSteps: ['加热', '保温'],
    typicalTemperature: 950,
    temperatureNote: '温度按材料与工艺确认',
    minimumTemperature: 0,
    maximumTemperature: 1300,
    href: '/zh/products/detail/roller-mesh-belt-line',
  },
  {
    id: 'copper-wire-annealing-line',
    title: '铜丝连续退火生产线',
    image: productionLineHeroImages['copper-wire-annealing-line'].src,
    imageAlt: productionLineHeroImages['copper-wire-annealing-line'].alt,
    imagePosition: 'center',
    applicable: '铜及适用铜合金线材',
    summary: '连续退火 · 保护冷却',
    steps: ['放线', '导向牵引', '连续退火', '保护冷却', '按需干燥', '收线'],
    accentSteps: ['连续退火'],
    typicalTemperature: 650,
    temperatureNote: '温度按材料与工艺确认',
    minimumTemperature: 0,
    maximumTemperature: 1300,
    href: '/zh/products/detail/copper-wire-annealing-line',
  },
  {
    id: 'annealing-solution-line',
    title: '带材退火与固溶生产线',
    image: productionLineHeroImages['annealing-solution-line'].src,
    imageAlt: productionLineHeroImages['annealing-solution-line'].alt,
    imagePosition: 'center',
    applicable: '不锈钢及适用合金带材',
    summary: '退火或固溶 · 受控冷却',
    steps: ['开卷', '前处理', '加热', '保温', '受控冷却', '收卷'],
    accentSteps: ['加热', '保温'],
    typicalTemperature: 1050,
    temperatureNote: '温度按材料与工艺确认',
    minimumTemperature: 0,
    maximumTemperature: 1300,
    href: '/zh/products/detail/annealing-solution-line',
  },
] as const satisfies readonly HomeProductionLine[];

export const additionalChineseHomeLines = [
  {
    title: '铝合金锻造加热生产线',
    id: 'aluminum-forging-heating-line',
    description: '铝合金棒料、坯料在锻造前连续加热和均热，出炉测温后按锻机节拍送料。',
  },
  {
    title: '缠绕气瓶连续固化生产线',
    id: 'cylinder-curing-line',
    description: '纤维缠绕复合气瓶缠绕后上线，按树脂规定的温度曲线分区热风固化，再受控冷却。',
  },
] as const;

export const chineseHomeFurnaceDescriptions: Readonly<Partial<Record<string, string>>> = {
  'shovel-furnace': '叉车炉又称铲齿炉，快速淬火配置也称叉车式快速淬火炉、叉车式淬火炉。铲齿取件，快速转运。',
  'roller-hearth-furnace': '辊棒炉 · 连续输送',
};

export const chineseHomeFurnaceNotes: Readonly<Partial<Record<string, string>>> = {
  'box-furnace': '箱式炉适合多品种、小批量的模具、试制件和机械零件。工件从炉门分批装卸，每一炉都可以按这批材料的要求做退火、正火或回火。',
  'trolley-furnace': '大型铸锻件要退火、焊接结构件要做焊后去应力时，可选台车炉。重件在炉外吊装到台车上，随车整批进出炉膛，异形件可按支点布置垫块。',
  'pit-furnace': '井式炉适合长轴、辊轴和拉杆竖直装炉，按工艺做退火或回火。工件从炉顶吊入，炉内能均匀加热的长度应覆盖整段需要处理的轴身。',
  'bell-furnace': '线材盘卷、成卷带材要整卷退火时，可在罩式炉的固定炉台上装料，再落下加热罩。卷材有防氧化要求时，可按工艺选配密封内罩和保护气氛。',
  'pusher-furnace': '机械零件需要装盘定位、按固定节拍出炉时，可用推杆炉。推杆将料盘一盘接一盘送过加热区和保温区，出料端可按工艺衔接淬火、清洗和回火设备。',
  'mesh-belt-furnace': '紧固件等小件可铺在网带上连续进炉。苏能一款网带炉处理螺丝钉时，协议约定同一台炉做淬火每小时300公斤，做渗碳每小时150公斤。实际产量要看工件、装载量和渗层要求。',
  'roller-hearth-furnace': '辊底炉即辊底式热处理炉，也称辊棒炉。板材、棒材或管材在炉辊上放稳后，由炉辊连续送过各温区。根据材料和冷却方式，可做退火、正火、回火或固溶。',
  'rotary-hearth-furnace': '转底炉适合盘件、环件或锻件按工位加热。工件沿环形炉底摆放，随炉底转到出料位，装料和出料可以安排在炉体同一侧。',
  'shovel-furnace': '长棒料整批淬火时，苏能叉车炉用叉料车把工件从炉内托出，送入水槽。以每炉5吨棒料的机型为例，协议约定炉门开到位后，从棒料开始移出到整批浸没不超过30秒。',
  'walking-beam-furnace': '能横跨炉梁放稳的坯料和杆件，适合用步进炉按节拍连续加热。这款步进梁式炉用活动梁将工件抬起、向前移一步，再放回固定梁上。',
  'elevator-hearth-furnace': '这款升降式炉适合需要在炉外装卸的整筐零件。装料时炉台停在低位，随后托着料筐从下方升入固定炉体，密封后分批加热，出料时再降回装卸位置。',
  'gas-nitriding-furnace': '轴、齿轮或模具需要做表面氮化时，可按钢种选用井式气体氮化炉。工件在密封炉罐内处理，工艺要结合前道热处理、所需氮化层深度和表面硬度确定。',
};

export const homeSingleFurnaces = [
  {
    id: 'box-furnace',
    animationKind: 'box',
    englishName: 'BOX FURNACE',
    nameEn: 'Box Furnace',
    name: '箱式炉',
    description: '中小型件 · 小批量处理',
    descriptionEn:
      'General heat treatment for small and medium workpieces and short production runs.',
    image: '/images/home/product-center/reviewed-20260909/box-furnace-v1.png',
    imageAlt: '箱式热处理炉设备',
    href: '/zh/products/detail/box-furnace',
  },
  {
    id: 'trolley-furnace',
    animationKind: 'trolley',
    englishName: 'TROLLEY FURNACE',
    nameEn: 'Trolley Furnace',
    name: '台车炉',
    description: '大型重件 · 周期式处理',
    descriptionEn: 'Batch heat treatment for large and heavy workpieces with trolley loading.',
    image: '/images/home/product-center/reviewed-20260909/trolley-furnace-v1.png',
    imageAlt: '台车式热处理炉设备',
    href: '/zh/products/detail/trolley-furnace',
  },
  {
    id: 'pit-furnace',
    animationKind: 'pit',
    englishName: 'PIT FURNACE',
    nameEn: 'Pit Furnace',
    name: '井式炉',
    description: '轴杆长件 · 竖向装炉',
    descriptionEn: 'Vertical heat treatment for shafts, rods and other long workpieces.',
    image: '/images/home/product-center/reviewed-20260909/pit-furnace-v2.png',
    imageAlt: '井式热处理炉设备',
    href: '/zh/products/detail/pit-furnace',
  },
  {
    id: 'bell-furnace',
    animationKind: 'bell',
    englishName: 'BELL FURNACE',
    nameEn: 'Bell Furnace',
    name: '罩式炉',
    description: '卷材线材 · 整体热处理',
    descriptionEn:
      'Batch and protective-atmosphere heat treatment for coils, wire and stacked loads.',
    image: '/images/home/product-center/reviewed-20260909/bell-furnace-v2.png',
    imageAlt: '罩式热处理炉设备',
    href: '/zh/products/detail/bell-furnace',
  },
  {
    id: 'pusher-furnace',
    animationKind: 'pusher',
    englishName: 'PUSHER FURNACE',
    nameEn: 'Pusher Furnace',
    name: '推杆炉',
    description: '批量工件 · 节拍式处理',
    descriptionEn: 'Continuous heat treatment with paced tray or carrier pushing.',
    image: '/images/home/product-center/reviewed-20260909/pusher-furnace-v1.png',
    imageAlt: '推杆式热处理炉设备',
    href: '/zh/products/detail/pusher-furnace',
  },
  {
    id: 'mesh-belt-furnace',
    animationKind: 'mesh',
    englishName: 'MESH BELT FURNACE',
    nameEn: 'Mesh Belt Furnace',
    name: '网带炉',
    description: '小型零件 · 连续处理',
    descriptionEn: 'Continuous annealing and tempering for small parts and standard components.',
    image: '/images/home/product-center/reviewed-20260909/mesh-belt-furnace-v1.png',
    imageAlt: '网带式热处理炉设备',
    href: '/zh/products/detail/mesh-belt-furnace',
  },
  {
    id: 'roller-hearth-furnace',
    animationKind: 'roller',
    englishName: 'ROLLER HEARTH FURNACE',
    nameEn: 'Roller Hearth Furnace',
    name: '辊底炉',
    description: '板材棒材 · 连续输送',
    descriptionEn: 'Continuous roller conveying heat treatment for plates, bars and regular loads.',
    image: '/images/home/product-center/reviewed-20260909/roller-hearth-furnace-v1.png',
    imageAlt: '辊底式热处理炉设备',
    href: '/zh/products/detail/roller-hearth-furnace',
  },
  {
    id: 'rotary-hearth-furnace',
    animationKind: 'rotary',
    englishName: 'ROTARY HEARTH FURNACE',
    nameEn: 'Rotary Hearth Furnace',
    name: '转底炉',
    description: '环形炉底 · 节拍加热',
    descriptionEn: 'Rhythmic and uniform heating on a rotating hearth for compact process flow.',
    image: '/images/home/product-center/reviewed-20260909/rotary-hearth-furnace-v3.png',
    imageAlt: '转底式热处理炉设备',
    href: '/zh/products/detail/rotary-hearth-furnace',
  },
  ...additionalFurnaces,
] as const satisfies readonly HomeSingleFurnace[];
