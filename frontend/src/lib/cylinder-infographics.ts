import type { InfographicResource } from './infographics';
import { CYLINDER_QUENCH_SLUG, CYLINDER_CURING_SLUG } from './news-content-type';

const quench = {
  id: -990, slug: CYLINDER_QUENCH_SLUG, topic: 'engineering', furnaces: [], openOriginal: true,
} satisfies Partial<InfographicResource>;
const curing = {
  id: -989, slug: CYLINDER_CURING_SLUG, topic: 'selection', furnaces: ['box', 'line'], openOriginal: true,
} satisfies Partial<InfographicResource>;
const quenchArticle = 'aluminum-liner-solution-furnace-basket-weight';
const curingArticle = 'gas-cylinder-curing-batch-oven-continuous-line-selection';

export const cylinderQuenchZh: InfographicResource = {
  ...quench,
  title: '铝合金件固溶后要尽快入水，成筐气瓶用什么设备合适？',
  summary: '可选立式铝合金淬火炉，也叫落底式淬火炉。水箱先移到炉下，热料筐随后直接下降入水。验收转移时间时，要把装哪一筐、从哪一刻起表、看到什么才停表写在同一份记录里。',
  equipmentLabel: '立式铝合金淬火炉',
  image: '/images/infographics/' + CYLINDER_QUENCH_SLUG + '.png',
  imageSize: { width: 1800, height: 3845 },
  imageAlt: '铝合金气瓶成筐淬火图解，展示移动水箱就位、料筐直降入水、两种装筐规格，以及按工件或整筐确认浸没的位置。',
  rows: [
    { label: '考核规格', value: '直径 470 毫米，长度 1850 毫米，每筐 16 支。', condition: '来自另一套固定水槽铝内胆线的协议。' },
    { label: '最大规格', value: '直径 570 毫米，长度 3500 毫米，每筐 9 支。', condition: '同一协议中的另一种装法，单独核对支数和用时。' },
    { label: '工件终点', value: '最后一处瓶体没入水面并保持在水下。', condition: '按装筐图找最后入水的瓶件，核对它在筐内允许上浮的最高位置。' },
    { label: '料筐终点', value: '筐体最高处没入水面。', condition: '适用于合同约定整个料筐入水的情形。' },
  ],
  flows: [
    { title: '先移动水箱，再下降料筐', text: '苏能移动水箱方案的公开附图（CN122833250A）中，2 是炉体，4 是水箱，5 是料筐。升降机构先把料筐送进炉内加热，出炉前水箱沿导轨移至炉体正下方。加热结束后，水箱上的下拉装置牵着料筐匀速入水。' },
    { title: '记录同一次满筐动作', text: '若双方约定从炉门开始打开时计时，从这一刻到约定浸没终点之间的等待、定位和下降都要计入。保留每次读数，按项目约定的重复次数和判定方式与工艺允许的最长时间比较。' },
  ],
  paragraphs: [
    '水槽只能设在炉侧时，请厂家画出热料横移路径并说明用时。把同一组瓶径、长度、支数和装筐图交给各家，每个时间承诺都要写明对应哪一筐。',
    '筐底刚碰水时，上层瓶肩可能还露在水面。若瓶内留有空气，瓶体还可能在筐内上移。先按装筐图核对限位，再用同次带载影像，或经该装法校核的位置与水位记录，确认约定终点。水花短暂盖过瓶肩不能作为浸没证据。',
    '本筐转移用时等于约定停表时刻减去约定起表时刻。询价时附瓶坯图、装筐图和工艺允许的最长转移时间，供厂家核对水槽、热料路径和满筐验证条件。',
  ],
  conditions: ['16 支和 9 支属于固定水槽项目的两种装载约定。移动水箱专利讲的是入水动作，两种装载须按各自设备和项目核实。', '计时起点、终点、试验装法及合格判据均按项目约定。'],
  // Set sourceUrl after the Chinese companion article is live and its address has been verified.
  sourceNote: '延伸阅读：铝合金件要做固溶处理，出炉后得尽快入水。用什么设备合适？',
};

export const cylinderCuringZh: InfographicResource = {
  ...curing,
  title: '气瓶固化用箱式炉还是连续炉？',
  summary: '先按每种缠绕气瓶的固化程序、自转要求和装载方式分组，再算每天要出多少合格品。订单常换程序，先核箱式炉能否分批；主力瓶型稳定，再核连续线各段停留时间和前后工序能否接上。',
  equipmentLabel: '气瓶固化炉',
  image: '/images/infographics/' + CYLINDER_CURING_SLUG + '.png',
  imageSize: { width: 1800, height: 4290 },
  imageAlt: '气瓶缠绕后固化选型图，比较箱式批次炉与连续固化线的上料、自转、前进、中间处理、产出和供货范围。',
  rows: [
    { label: '瓶型、程序变化', value: '箱式炉按可共用温度程序的瓶型分批。', condition: '连续线要核各段运行条件、换型时的换线和工装更换。' },
    { label: '等待时需要自转', value: '箱式方案确认等待发生在哪个工位，以及谁驱动自转。', condition: '连续方案确认储料位能维持自转，工装能交接进主线。' },
    { label: '预热后有中间处理', value: '箱式方案把分段、转运和状态确认计入批次。', condition: '连续方案核中间工位节拍、储料容量，以及等待和转运后的衔接。' },
    { label: '扩大合格产出', value: '箱式炉计入升降温、装卸、等待和换批，明确何时能开下一炉。', condition: '连续线核前后段能否持续供接料，并计入等待、停线与换产。' },
    { label: '瓶口或工装接口变更', value: '拿瓶口图核对中心杆能否共用、调整或更换。', condition: '连续线带工装逐段核对通过性，以及支承、驱动和交接接口。' },
  ],
  flows: [
    { title: '箱式批次炉', text: '在苏能这份箱式燃气方案中，机器人逐只上料，炉内机构送瓶就位，中心杆接触瓶口，承托或固定瓶体。各瓶分别自转，装满后整批执行共同的升温、保温和冷却程序。' },
    { title: '连续固化线', text: '工件连同工装逐段向前。自转改变瓶体的转动状态；在匀速段，通过时间等于该段行程除以前进速度。若某瓶型需更长停留，应核对各段运行条件、输送安排和实际温度历程。' },
  ],
  paragraphs: [
    '箱式指炉体形式，批次指生产组织。图中的箱式炉按批固化。即使外形相近，内胆、缠绕层或树脂体系也可能不同，只有经工艺确认可共用条件的产品才适合放在同一生产组里。',
    '有机器人不等于工件在炉内连续前进。对照设备图，分别追踪气瓶怎样上料、由哪里驱动自转、何时从一个工位进入下一个。只改上料顺序，改变不了既定线速下的通过时间。',
    '树脂工艺若需要预热后刮胶，请两家按预热、中间处理、后续固化的完整流程报价。箱式路线核操作位置、额外转运以及转入固化时的工件状态。连续路线核中间工位用时、储料和上下游节拍。缓冲位能接短时等待，长期供接失衡仍会积料。',
    '两边采用相同代表瓶型、质量要求和生产安排，比较完整周期的合格产出，并逐项写明自转储料、工装、转运、中间处理、冷却和工艺排风处理接口由谁供货。',
  ],
  conditions: ['预热后刮胶只适用于有该要求的树脂工艺。人员接近热态工件的条件由项目工艺和安全设计确认。', '询价请附代表瓶型与工装图、树脂资料、固化程序、中间处理要求、缠绕后供料安排、目标产出和厂房布置。'],
  sourceUrl: '/zh/news/' + curingArticle, sourceNote: '延伸阅读：气瓶固化用箱式炉还是连续炉？按产品和工序选生产线',
};

export const cylinderQuenchEn: InfographicResource = {
  ...quench,
  title: 'Which furnace can quench a basket of aluminum cylinders promptly after solution heat treatment?',
  summary: 'A vertical drop-bottom aluminum quench furnace lets the hot basket descend directly into a tank positioned beneath the furnace. To verify transfer time, specify the load, the event that starts the clock and the part that must be under water when timing stops.',
  equipmentLabel: 'Drop-bottom aluminum quench furnace',
  image: '/images/infographics/' + CYLINDER_QUENCH_SLUG + '-en.png',
  imageSize: { width: 1440, height: 2777 },
  imageAlt: 'Drop-bottom cylinder quenching guide with the mobile-tank patent drawing, two basket loads and three views of immersion.',
  rows: [
    { label: 'Acceptance load', value: '470 mm diameter × 1,850 mm long; 16 liners per basket.', condition: 'From a separate aluminum-liner line with a fixed tank.' },
    { label: 'Largest size', value: '570 mm diameter × 3,500 mm long; 9 liners per basket.', condition: 'A different load in the same agreement. Verify it separately.' },
    { label: 'Workpiece endpoint', value: 'The last part of the last cylinder is submerged and stays below the surface.', condition: 'Locate that cylinder on the loading drawing and check how high it can float against the basket restraints.' },
    { label: 'Basket endpoint', value: 'The highest point of the basket passes below the water surface.', condition: 'Use this endpoint when the contract requires the whole basket to be submerged.' },
  ],
  flows: [
    { title: 'Position the water tank before the hot basket leaves the furnace', text: 'In Suneng’s published mobile-tank design (CN122833250A), item 2 is the furnace, 4 the tank and 5 the basket. The lift raises the loaded basket for heating. Before discharge, the tank travels on rails into position below the furnace. At the end of heating, a pull-down device on the tank draws the basket into the water at a uniform speed.' },
    { title: 'Time one complete run with the specified load', text: 'If timing starts when the door begins to open, include all subsequent waiting, positioning and basket descent up to the agreed immersion endpoint. Retain each reading. Use the agreed repeat count and acceptance rule to compare the results with the maximum transfer time allowed by the process.' },
  ],
  paragraphs: [
    'If the tank can only fit beside the furnace, ask the supplier to draw the hot-load travel path and state how long horizontal transfer takes. Give each bidder the same cylinder diameter, length, piece count and loading drawing. Match each quoted time to a specific load.',
    'When the basket bottom touches water, a top-row cylinder shoulder may still be dry. Trapped air can make a hollow cylinder rise within its restraints. Use footage of the same loaded run, or position and water-level records validated for that loading arrangement. A splash over a shoulder does not establish immersion.',
    'Transfer time equals the agreed stop time minus the agreed start time. Send the cylinder blank drawing, loading arrangement and process time limit with the inquiry so the supplier can check the tank position, hot-load path and full-basket test conditions.',
  ],
  conditions: ['The 16- and 9-piece examples belong to the fixed-tank agreement. The mobile-tank patent describes the transfer mechanism. Confirm capacity for the actual machine and load.', 'Agree the start event, endpoint, test load and pass criteria for the specific project.'],
  sourceUrl: '/en/news/' + quenchArticle, sourceNote: 'Related reading: Does the rated load of an aluminum cylinder-liner solution furnace include the basket weight?',
};

export const cylinderCuringEn: InfographicResource = {
  ...curing,
  title: 'Batch oven or continuous line for curing wound gas cylinders?',
  summary: 'Group the cylinders by cure schedule, rotation and loading requirements before comparing daily output. Frequent recipe changes favor checking a batch layout first. For a stable product mix, check whether one line can provide the required residence times and keep adjoining operations in step.',
  equipmentLabel: 'Gas cylinder curing oven',
  image: '/images/infographics/' + CYLINDER_CURING_SLUG + '-en.png',
  imageSize: { width: 1440, height: 3597 },
  imageAlt: 'Wound-cylinder curing guide comparing a gas-fired batch oven with a continuous line, including neck support, rotation, travel and supply scope.',
  rows: [
    { label: 'Changing models or schedules', value: 'Batch: group compatible recipes and allow for program and fixture changes.', condition: 'Line: can models share each zone’s operating conditions? How are fixtures and runs changed?' },
    { label: 'Rotation while waiting', value: 'Batch: identify the waiting station and the drive that rotates the cylinder.', condition: 'Line: can the buffer maintain rotation and transfer the fixture into the main line?' },
    { label: 'Intermediate operation', value: 'Batch: allow for separate stages, transfer and a check of the workpiece condition.', condition: 'Line: match station time to upstream and downstream rates, including waits and transfers.' },
    { label: 'Higher accepted output', value: 'Batch: count heating, cooling, loading, unloading, waits and changeover before the next batch.', condition: 'Line: check sustained feeding and discharge, residence time, stops and product changes.' },
    { label: 'Neck or fixture changes', value: 'Batch: check the neck drawing against the center rod. Can it be shared, adjusted or replaced?', condition: 'Line: check clearance, support, drive and handoff interfaces for the complete fixture in every section.' },
  ],
  flows: [
    { title: 'Gas-fired batch oven', text: 'In Suneng’s batch design, a robot loads cylinders one at a time. An internal mechanism positions each cylinder. A center rod contacts the cylinder neck opening to support or secure it. Each cylinder rotates individually; once loaded, the batch shares one heating, holding and cooling program.' },
    { title: 'Continuous curing line', text: 'Cylinders travel with their fixtures through successive zones. Rotation turns each cylinder about its own axis. In a constant-speed section, residence time equals travel distance divided by forward speed. Check the actual temperature history as well as the time spent in each zone.' },
  ],
  paragraphs: [
    'Box describes the oven shape; batch describes how production is organized. The box oven shown operates in batches. Similar-looking cylinders may have different liners, winding layers or resin systems. Group models only after confirming that they can share the required operating conditions.',
    'Trace loading, axial rotation and forward travel separately. A robot can load a batch oven. Changing the order of loading or increasing rotation speed does not lengthen travel time through a zone at a fixed conveyor speed.',
    'If the resin process calls for scraping after preheating, request a complete quote for preheat, intermediate treatment and final cure. For a batch layout, identify the work area, additional transfers and the cylinder condition required for the next stage. For a continuous layout, match station time, buffer capacity and the adjoining feed rates. A buffer can absorb short waits; persistent rate differences cause a backlog.',
    'Compare accepted output over a full production cycle using the same representative models, quality requirements and schedule. List who supplies rotating buffers, fixtures, handling, intermediate treatment, cooling and process-exhaust connections.',
  ],
  conditions: ['Post-preheat scraping applies only where the resin process calls for it. The project process and safety design must establish conditions for personnel working near hot parts.', 'Include representative cylinder and fixture drawings, resin data, cure schedules, intermediate steps, winding output, target accepted output and the plant layout with the inquiry.'],
  sourceUrl: '/en/news/' + curingArticle, sourceNote: 'Related reading: Batch oven or continuous line for gas cylinder curing? Start with the product and process.',
};
