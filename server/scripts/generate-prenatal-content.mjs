/**
 * 生成孕 1–40 周内容包与待产包清单 JSON（科普口径，带来源标注）。
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const prenatalDir = join(root, 'content/prenatal');

const SOURCE = 'ACOG / NHS / WHO 公开资料改写';

function trimester(week) {
  if (week <= 12) return 'early';
  if (week <= 27) return 'mid';
  return 'late';
}

const babyTemplates = {
  early: (w) =>
    `第 ${w} 周宝宝仍在快速发育中，器官与身体结构持续分化，变化多在体内进行。`,
  mid: (w) =>
    `第 ${w} 周宝宝活动增多，感官与运动系统继续成熟，你可能开始更明显地感受到胎动。`,
  late: (w) =>
    `第 ${w} 周宝宝体重增加、为出生做准备，胎位与入盆情况可结合产检与医生沟通。`,
};

const motherTemplates = {
  early: () =>
    '你可能出现疲倦、恶心或乳房胀痛等早孕反应，注意休息与少量多餐。',
  mid: () =>
    '腹部逐渐增大，注意姿势与适度活动，按时完成产检项目。',
  late: () =>
    '临近预产期，留意规律宫缩、破水与胎动变化，有异常及时联系产检医生。',
};

const prepareTemplates = {
  early: () => '记录末次月经与产检安排，保持均衡饮食与充足睡眠。',
  mid: () => '了解待产医院流程，可与家人讨论分娩与产后支持计划。',
  late: (w) =>
    w >= 32
      ? '整理待产包与证件资料，确认入院路线与紧急联系人。'
      : '开始了解分娩准备与产后照护要点，按周完成待产包清单。',
};

const items = [];
for (let w = 1; w <= 40; w += 1) {
  const t = trimester(w);
  items.push({
    pregnancyWeek: w,
    babyChange: babyTemplates[t](w),
    motherChange: motherTemplates[t](),
    prepareTask: prepareTemplates[t](w),
    safetyTip:
      '如出现剧烈腹痛、阴道大量出血、破水、胎动明显减少或胸闷气短等，请及时就医或联系产检医生。',
    sourceName: SOURCE,
    reviewStatus: 'approved',
    sortOrder: w * 10,
  });
}

const weeksPayload = {
  version: 'prenatal-phase1',
  contentVersion: 'prenatal-1-40',
  items,
};

const bagCategories = [
  { key: 'documents', label: '证件资料' },
  { key: 'mom', label: '妈妈用品' },
  { key: 'baby', label: '宝宝用品' },
  { key: 'feeding', label: '喂养用品' },
  { key: 'discharge', label: '出院准备' },
];

const bagItems = [
  ['documents', 'hospital_bag_id_card', '身份证 / 医保卡', '放入固定文件袋，产检资料可一并整理。', 32, true],
  ['documents', 'hospital_bag_maternity_book', '母子健康手册 / 产检本', '历次产检记录便于入院查阅。', 28, true],
  ['mom', 'hospital_bag_clothes', '哺乳衣 / 换洗衣物', '准备 2–3 套舒适衣物，便于产后更换。', 34, false],
  ['mom', 'hospital_bag_hygiene', '产妇卫生用品', '按医院清单准备卫生巾、护理垫等。', 34, true],
  ['mom', 'hospital_bag_snacks', '能量零食与温水杯', '分娩过程中补充能量，具体遵医嘱。', 36, false],
  ['baby', 'hospital_bag_clothes_baby', '新生儿衣物与包被', '根据季节准备，避免过厚。', 36, true],
  ['baby', 'hospital_bag_diaper', '纸尿裤 / 湿巾', '少量即可，出院后可再补充。', 36, true],
  ['feeding', 'hospital_bag_feeding', '奶瓶 / 吸奶器（如计划使用）', '是否携带可与产检医生沟通。', 36, false],
  ['discharge', 'hospital_bag_car_seat', '出院交通与婴儿安全座椅', '提前熟悉安装方式，确保安全出行。', 38, false],
  ['discharge', 'hospital_bag_home', '回家用品与联系人', '确认家人接送与回家后照护安排。', 38, true],
].map(([category, code, title, description, recommendedStartWeek, required], index) => ({
  code,
  category,
  title,
  description,
  recommendedStartWeek,
  required,
  sourceName: SOURCE,
  sortOrder: (index + 1) * 10,
}));

mkdirSync(prenatalDir, { recursive: true });
writeFileSync(
  join(prenatalDir, 'prenatal-weeks.1-40.json'),
  `${JSON.stringify(weeksPayload, null, 2)}\n`,
  'utf8',
);
writeFileSync(
  join(prenatalDir, 'hospital-bag-checklist.json'),
  `${JSON.stringify(
    {
      version: 'hospital-bag-phase1',
      categories: bagCategories,
      items: bagItems,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

console.log('Wrote prenatal-weeks.1-40.json and hospital-bag-checklist.json');
