import lesson01 from './lesson-01.js'
import lesson02 from './lesson-02.js'
import lesson03 from './lesson-03.js'
import lesson04 from './lesson-04.js'
import lesson05 from './lesson-05.js'
import lesson06 from './lesson-06.js'
import lesson07 from './lesson-07.js'
import lesson08 from './lesson-08.js'
import lesson09 from './lesson-09.js'
import lesson10 from './lesson-10.js'
import lesson11 from './lesson-11.js'
import lesson12 from './lesson-12.js'
import { figures } from '../figures.js'

const rawLessons = [
  lesson01,
  lesson02,
  lesson03,
  lesson04,
  lesson05,
  lesson06,
  lesson07,
  lesson08,
  lesson09,
  lesson10,
  lesson11,
  lesson12,
]

function withSectionNumbers(blocks) {
  let number = 0
  return blocks.map((block) =>
    block.type === 'h2'
      ? { ...block, num: String(++number).padStart(2, '0') }
      : block,
  )
}

// схема стає останнім блоком своєї секції (перед наступним h2)
function withFigures(blocks, slug) {
  const out = [...blocks]
  for (const { lesson, after, svg, caption } of figures) {
    if (lesson !== slug) continue
    const start = out.findIndex((b) => b.type === 'h2' && b.id === after)
    if (start < 0) throw new Error(`figure: no section "${after}" in ${slug}`)
    const next = out.findIndex((b, i) => i > start && b.type === 'h2')
    out.splice(next < 0 ? out.length : next, 0, { type: 'figure', svg, caption })
  }
  return out
}

function normalizeLesson(lesson) {
  return {
    ...lesson,
    theory: withSectionNumbers(withFigures(lesson.theory, lesson.slug)),
    practice: withSectionNumbers(lesson.practice),
  }
}

export const lessons = rawLessons.map(normalizeLesson)

export const roadmap = [
  {
    number: '01',
    title: 'Зображення та фільтрація',
    short: 'Зображення й фільтри',
    note: 'пікселі, гістограми, згортка, порогування',
    available: true,
    slug: 'images-filtering',
  },
  {
    number: '02',
    title: 'Краї, морфологія, контури',
    short: 'Краї й контури',
    note: 'Sobel, Canny, морфологія, підрахунок плям',
    available: true,
    slug: 'edges-contours',
  },
  {
    number: '03',
    title: 'Нейромережі з нуля',
    short: 'Нейромережі з нуля',
    note: 'нейрон → CNN → тренувальний цикл',
    available: true,
    slug: 'neural-nets-from-zero',
  },
  {
    number: '04',
    title: 'Transfer learning на ResNet18',
    short: 'ResNet18',
    note: 'freeze/unfreeze, криві, confusion matrix',
    available: true,
    slug: 'resnet18-transfer-learning',
  },
  {
    number: '05',
    title: 'Детекція об’єктів з YOLO',
    short: 'YOLO-детекція',
    note: 'bbox, confidence, IoU, YOLO26, YOLO-World',
    available: true,
    slug: 'yolo-detection',
  },
  {
    number: '06',
    title: 'Архітектури детекторів і SAHI',
    short: 'Архітектури й SAHI',
    note: 'YOLO/DETR/RT-DETR + тайлінг для дрібних вирв',
    available: true,
    slug: 'detector-architectures-sahi',
  },
  {
    number: '07',
    title: 'Дані: збір і розмітка',
    short: 'Дані й розмітка',
    note: 'Roboflow/CVAT, формати, grouped split',
    available: true,
    slug: 'data-labeling',
  },
  {
    number: '08',
    title: 'Fine-tuning YOLO і валідація',
    short: 'Fine-tuning YOLO',
    note: 'mAP/P/R/F1 без витоку й аналіз помилок',
    available: true,
    slug: 'yolo-finetune-validation',
  },
  {
    number: '09',
    title: 'Сегментація та трекінг',
    short: 'Сегментація й трекінг',
    note: 'YOLO26-seg, SAM, ByteTrack/BoT-SORT',
    available: true,
    slug: 'segmentation-tracking',
  },
  {
    number: '10',
    title: 'Production I: drift і active learning',
    short: 'Drift і моніторинг',
    note: 'domain shift, data flywheel, моніторинг',
    available: true,
    slug: 'drift-active-learning',
  },
  {
    number: '11',
    title: 'Production II: Edge AI',
    short: 'ONNX і edge',
    note: 'ONNX, FP16/INT8, Jetson/Pi/NPU',
    available: true,
    slug: 'edge-onnx-quantization',
  },
  {
    number: '12',
    title: 'Пайплайн і capstone',
    short: 'Capstone',
    note: 'end-to-end пайплайн і захист',
    available: true,
    slug: 'pipeline-capstone',
  },
]

export function getLesson(slug) {
  return lessons.find((lesson) => lesson.slug === slug)
}
