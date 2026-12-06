import lesson01 from './lesson-01'
import lesson02 from './lesson-02'
import lesson03 from './lesson-03'

export const lessons = [lesson01, lesson02, lesson03]

export const roadmap = [
  {
    number: '01',
    title: 'Тренувальний цикл PyTorch',
    short: 'Цикл PyTorch',
    note: 'Перехід з hosted-Roboflow на локальне тренування',
    available: true,
    slug: 'pytorch-training-loop',
  },
  {
    number: '02',
    title: 'Валідація без витоку, mAP, F1',
    short: 'Валідація й mAP',
    note: 'mAP не ставили через витік — тут виправляємо',
    available: true,
    slug: 'validation-metrics',
  },
  {
    number: '03',
    title: 'Transfer learning і fine-tuning',
    short: 'Fine-tuning',
    note: '/9 → /15, доменний розрив',
    available: true,
    slug: 'transfer-learning-finetune',
  },
  {
    number: '04',
    title: 'Дрібні об’єкти, SAHI, тайлінг',
    short: 'SAHI і дрібні об’єкти',
    note: 'повнота 65–82 %, мінімальна вирва 3,74 м',
    available: false,
  },
  {
    number: '05',
    title: 'Архітектури й бенчмарк',
    short: 'Бенчмарк архітектур',
    note: '«YOLOv11 vs YOLO26» у тезах',
    available: false,
  },
  {
    number: '06',
    title: 'Сегментація, YOLO26-seg, SAM',
    short: 'Сегментація й SAM',
    note: 'точна площа й обсяг замість ×0,51',
    available: false,
  },
  {
    number: '07',
    title: 'Доменний зсув, active learning',
    short: 'Доменний зсув',
    note: 'мозаїка ↔ ортофото, сезони, хибні на текстури',
    available: false,
  },
  {
    number: '08',
    title: 'ONNX, квантизація, edge',
    short: 'ONNX і edge',
    note: 'заявлений бортовий БпЛА',
    available: false,
  },
  {
    number: '09',
    title: 'Наскрізний пайплайн і capstone',
    short: 'Capstone',
    note: 'збірка всього в дисертацію',
    available: false,
  },
]

export function getLesson(slug) {
  return lessons.find((lesson) => lesson.slug === slug)
}
