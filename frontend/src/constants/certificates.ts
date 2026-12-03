export type CertificateItem = {
  id: string;
  category: 'qualification' | 'iso' | 'patent';
  title: string;
  subtitle?: string;
  certificateNo?: string;
  issuer?: string;
  initialIssuedDate?: string;
  patentNo?: string;
  announcementNo?: string;
  authorizedDate?: string;
  validUntil?: string;
  image: string;
  alt: string;
  altEn?: string;
  relatedProduct?: string;
  productEvidence?: {
    slug: string;
    linkText: { zh: string; en: string };
    abstract: { zh: string; en: string };
  };
  sortOrder: number;
  original?: string;
  verification?: { source: string; checkedAt: string; note: string };
};

export const SUNENG_QUALIFICATION_CERTIFICATES: CertificateItem[] = [
  {
    id: 'qualification-business-license',
    category: 'qualification',
    title: '营业执照副本',
    subtitle: '注册资本 5,080 万元',
    certificateNo: '91321204796529654Q',
    image: '/images/certificates/qualifications/qualification-business-license.jpg',
    alt: '江苏苏能工业炉有限公司营业执照副本，注册资本 5,080 万元',
    sortOrder: 1,
  },
  {
    id: 'qualification-high-tech-enterprise',
    category: 'qualification',
    title: '国家高新技术企业证书',
    subtitle: '2024 年认定',
    certificateNo: 'GR202432008987',
    authorizedDate: '2024 年 12 月 16 日',
    validUntil: '三年',
    image: '/images/certificates/qualifications/qualification-high-tech-enterprise.jpg',
    alt: '江苏苏能工业炉有限公司国家高新技术企业证书，证书编号 GR202432008987',
    sortOrder: 2,
  },
];

export const SUNENG_ISO_CERTIFICATES: CertificateItem[] = [
  {
    id: 'iso-9001',
    category: 'iso',
    title: 'ISO 9001 质量管理体系认证',
    subtitle: '适用于工业电阻炉、燃气炉的设计、制造',
    certificateNo: '03824Q60289R3S',
    issuer: '北京世标认证中心有限公司',
    initialIssuedDate: '2015 年 1 月 12 日',
    validUntil: '2027 年 1 月 11 日',
    image: '/images/certificates/iso/iso-9001-quality-management.jpg',
    alt: '江苏苏能工业炉有限公司 ISO 9001 质量管理体系认证证书',
    sortOrder: 1,
  },
];

export const SUNENG_PATENT_CERTIFICATES: CertificateItem[] = [
  {
    id: 'patent-01-high-precision-temperature-control-resistance-furnace',
    category: 'patent',
    title: '一种高精度温控电阻炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2022 2 2709511.3',
    authorizedDate: '2023-03-21',
    image:
      '/images/certificates/patents/patent-01-high-precision-temperature-control-resistance-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种高精度温控电阻炉',
    relatedProduct: '电阻炉',
    sortOrder: 1,
  },
  {
    id: 'patent-02-high-precision-temperature-control-gas-heat-treatment-furnace',
    category: 'patent',
    title: '一种高精度温控燃气热处理炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 2012213.3',
    authorizedDate: '2024-02-06',
    image:
      '/images/certificates/patents/patent-02-high-precision-temperature-control-gas-heat-treatment-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种高精度温控燃气热处理炉',
    relatedProduct: '燃气热处理炉',
    sortOrder: 2,
  },
  {
    id: 'patent-03-gas-electric-mesh-belt-quenching-furnace',
    category: 'patent',
    title: '一种新型气电两用型网带式淬火炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 2444850.8',
    announcementNo: 'CN 220887613 U',
    productEvidence: {
      slug: 'mesh-belt-furnace',
      linkText: { zh: '查看网带炉配置', en: 'View the mesh-belt furnace' },
      abstract: {
        zh: '传送辊把工件送到网板上，气压缸带动网板降入淬液筒，工件随网板一起转动淬火。',
        en: 'Rollers deliver the parts onto a mesh plate, which a pneumatic cylinder lowers into the quench tank as the plate and parts rotate together.',
      },
    },
    authorizedDate: '2024-05-03',
    image: '/images/certificates/patents/patent-03-gas-electric-mesh-belt-quenching-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种新型气电两用型网带式淬火炉',
    relatedProduct: '网带式淬火炉',
    sortOrder: 3,
  },
  {
    id: 'patent-04-box-type-resistance-furnace',
    category: 'patent',
    title: '一种箱式电阻炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 2637862.2',
    authorizedDate: '2024-04-16',
    image: '/images/certificates/patents/patent-04-box-type-resistance-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种箱式电阻炉',
    relatedProduct: '箱式电阻炉',
    sortOrder: 4,
  },
  {
    id: 'patent-05-stainless-steel-strip-continuous-solution-heat-treatment-line',
    category: 'patent',
    title: '一种不锈钢带连续固溶热处理生产线',
    subtitle: '发明专利证书',
    patentNo: 'ZL 2024 1 0954737.0',
    announcementNo: 'CN 118497482 B',
    productEvidence: {
      slug: 'annealing-solution-line',
      linkText: { zh: '查看带材退火固溶生产线', en: 'View the strip annealing and solution-treatment line' },
      abstract: {
        zh: '喷火头沿不锈钢带的宽度方向往复移动，从钢带的上下两面加热。',
        en: 'Burner heads move back and forth across the width of the stainless steel strip, heating it from above and below.',
      },
    },
    authorizedDate: '2024-11-12',
    image:
      '/images/certificates/patents/patent-05-stainless-steel-strip-continuous-solution-heat-treatment-line.jpg',
    alt: '江苏苏能工业炉有限公司发明专利证书：一种不锈钢带连续固溶热处理生产线',
    relatedProduct: '连续固溶热处理生产线',
    sortOrder: 5,
  },
  {
    id: 'patent-06-gas-heated-rapid-solution-aluminum-tooth-furnace',
    category: 'patent',
    title: '一种燃气加热快速固溶铲齿炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 0962402.4',
    announcementNo: 'CN 219890161 U',
    productEvidence: {
      slug: 'shovel-furnace',
      linkText: { zh: '查看叉车炉配置', en: 'View the fork-handling furnace' },
      abstract: {
        zh: '固溶处理结束后，两扇炉门自动打开，出料机构把铲齿送出炉外。',
        en: 'After solution treatment, the two furnace doors open automatically and the discharge mechanism moves the treated teeth out of the chamber.',
      },
    },
    authorizedDate: '2023-10-24',
    image:
      '/images/certificates/patents/patent-06-gas-heated-rapid-solution-aluminum-tooth-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种燃气加热快速固溶铲齿炉',
    relatedProduct: '燃气固溶炉',
    sortOrder: 6,
  },
  {
    id: 'patent-07-box-type-gas-cylinder-curing-furnace',
    category: 'patent',
    title: '一种箱式燃气气瓶固化炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 2460630.4',
    announcementNo: 'CN 221192230 U',
    productEvidence: {
      slug: 'cylinder-curing-line',
      linkText: { zh: '查看缠绕气瓶固化生产线', en: 'View the composite cylinder curing line' },
      abstract: {
        zh: '箱式固化炉顶部的热风机通过热风管和伸缩管，向位置可调的出气嘴送风。',
        en: 'A fan on top of the box-type curing furnace supplies hot air through a duct and an extendable tube to an adjustable outlet.',
      },
    },
    authorizedDate: '2024-06-21',
    image: '/images/certificates/patents/patent-07-box-type-gas-cylinder-curing-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种箱式燃气气瓶固化炉',
    relatedProduct: '固化炉',
    sortOrder: 7,
  },
  {
    id: 'patent-08-chain-plate-aluminum-rod-electric-heating-furnace',
    category: 'patent',
    title: '一种链板式铝棒电加热炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 0962404.3',
    authorizedDate: '2023-11-21',
    image:
      '/images/certificates/patents/patent-08-chain-plate-aluminum-rod-electric-heating-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种链板式铝棒电加热炉',
    relatedProduct: '电加热炉',
    sortOrder: 8,
  },
  {
    id: 'patent-09-high-efficiency-melting-furnace',
    category: 'patent',
    title: '一种高效熔化炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 2786412.X',
    authorizedDate: '2024-05-24',
    image: '/images/certificates/patents/patent-09-high-efficiency-melting-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种高效熔化炉',
    relatedProduct: '熔化炉',
    sortOrder: 9,
  },
  {
    id: 'patent-10-annealing-furnace-roller-scraper-cleaning-device',
    category: 'patent',
    title: '退火炉置用炉辊面刮刀清理装置',
    subtitle: '发明专利证书',
    patentNo: 'ZL 2024 1 1279031.5',
    authorizedDate: '2024-12-31',
    image:
      '/images/certificates/patents/patent-10-annealing-furnace-roller-scraper-cleaning-device.jpg',
    alt: '江苏苏能工业炉有限公司发明专利证书：退火炉置用炉辊面刮刀清理装置',
    relatedProduct: '退火炉',
    sortOrder: 10,
  },
  {
    id: 'patent-11-forging-furnace',
    category: 'patent',
    title: '一种锻造炉',
    subtitle: '发明专利证书',
    patentNo: 'ZL 2019 1 0040506.8',
    authorizedDate: '2020-07-03',
    image: '/images/certificates/patents/patent-11-forging-furnace.jpg',
    alt: '江苏苏能工业炉有限公司发明专利证书：一种锻造炉',
    relatedProduct: '锻造炉',
    sortOrder: 11,
  },
  {
    id: 'patent-12-fast-cooling-resistance-furnace',
    category: 'patent',
    title: '一种快速冷却的电阻炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 3064629.6',
    authorizedDate: '2024-07-12',
    image: '/images/certificates/patents/patent-12-fast-cooling-resistance-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种快速冷却的电阻炉',
    relatedProduct: '电阻炉',
    sortOrder: 12,
  },
  {
    id: 'patent-13-thermal-insulation-resistance-furnace',
    category: 'patent',
    title: '一种保温效果好的电阻炉',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2023 2 2637826.6',
    authorizedDate: '2024-04-16',
    image: '/images/certificates/patents/patent-13-thermal-insulation-resistance-furnace.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种保温效果好的电阻炉',
    relatedProduct: '电阻炉',
    sortOrder: 13,
  },
  {
    id: 'patent-14-high-precision-electric-hot-air-oven',
    category: 'patent',
    title: '一种高精度电热热风烘箱',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2022 2 2710288.4',
    authorizedDate: '2023-03-21',
    image: '/images/certificates/patents/patent-14-high-precision-electric-hot-air-oven.jpg',
    alt: '江苏苏能工业炉有限公司实用新型专利证书：一种高精度电热热风烘箱',
    relatedProduct: '热风烘箱',
    sortOrder: 14,
  },
  {
    id: 'patent-15-aluminum-alloy-gas-cylinder-quenching-equipment',
    category: 'patent',
    title: '一种铝合金气瓶淬火设备',
    subtitle: '发明专利证书',
    patentNo: 'ZL 2026 1 1339664.X',
    announcementNo: 'CN 122833250 B',
    authorizedDate: '2026-11-10',
    image: '/images/certificates/patents/patent-15-aluminum-alloy-gas-cylinder-quenching-equipment.jpg',
    alt: '江苏苏能工业炉有限公司《一种铝合金气瓶淬火设备》发明专利证书',
    altEn: 'Jiangsu Suneng Industrial Furnace Co., Ltd. invention patent certificate for Quenching Equipment for Aluminum-Alloy Gas Cylinders',
    productEvidence: {
      slug: 'aluminum-solution-aging-line',
      linkText: { zh: '查看铝合金固溶时效生产线', en: 'View the aluminum solution-treatment and aging line' },
      abstract: {
        zh: '在这项气瓶专利中，水箱沿导轨移到固溶炉体正下方，张紧下拉装置再把装有气瓶的料筐匀速拉入水中。',
        en: 'After the water tank moves along rails to a position directly below the solution-treatment furnace, a tensioning mechanism lowers the cylinder basket into the water at a steady speed.',
      },
    },
    sortOrder: 15,
    verification: { source: 'http://epub.cnipa.gov.cn/cred/CN122833250B', checkedAt: '2026-12-03', note: '核对授权证书首页及证书二维码。' },
  },
  {
    id: 'patent-16-mesh-belt-furnace-exhaust-device',
    category: 'patent',
    title: '一种网带炉排气装置',
    subtitle: '实用新型专利证书',
    patentNo: 'ZL 2024 2 0855204.2',
    announcementNo: 'CN 222912310 U',
    authorizedDate: '2025-05-27',
    image: '/images/certificates/patents/patent-16-mesh-belt-furnace-exhaust-device.jpg',
    alt: '江苏苏能工业炉有限公司《一种网带炉排气装置》实用新型专利证书',
    altEn: 'Jiangsu Suneng Industrial Furnace Co., Ltd. utility model patent certificate for Exhaust Device for Mesh-Belt Furnaces',
    productEvidence: {
      slug: 'mesh-belt-furnace',
      linkText: { zh: '查看网带炉配置', en: 'View the mesh-belt furnace' },
      abstract: {
        zh: '抽风机抽出炉内废气，经集气罩引入处理箱，由过滤网拦截颗粒物、活性炭板吸附有害气体，排气管内壁则由电机带动的毛刷辊清理，拆下螺栓即可抽出毛刷辊。',
        en: 'An exhaust fan draws waste gas out of the furnace. A collection hood directs the gas into a treatment box, where a filter screen traps particles and an activated carbon panel adsorbs harmful gases. A motor drives a brush roller that cleans the inside of the exhaust duct. Removing the bolt allows the roller to be pulled out.',
      },
    },
    sortOrder: 16,
    verification: {
      source: 'http://epub.cnipa.gov.cn/cred/CN222912310U',
      checkedAt: '2026-12-03',
      note: '授权信息已核对证书首页及二维码。设备结构依据授权公告 CN 222912310 U 首页的（57）摘要。',
    },
  },
];

// Preserve the existing asset URLs; the ISO scan contains both language originals.
for (const item of [
  ...SUNENG_QUALIFICATION_CERTIFICATES,
  ...SUNENG_ISO_CERTIFICATES,
  ...SUNENG_PATENT_CERTIFICATES,
]) {
  item.original = item.image;
  item.verification ??= {
    source: item.image,
    checkedAt: '2026-09-05',
    note:
      item.category === 'patent'
        ? '接入现有原件；第 6 项按原件核对为铲齿炉，第 10 项原件保留置用；第 5、10、11 项为发明专利。'
        : '沿用仓库已核实记录与原件；ISO 原图包含中文和英文证书。',
  };
}
