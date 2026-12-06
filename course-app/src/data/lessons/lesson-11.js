import base from './archive/edge.js'

const fixCrossReference = (block) => {
  if (block.type === 'p' && typeof block.text === 'string' && block.text.includes('занятті 5')) {
    return { ...block, text: block.text.replace('занятті 5', 'занятті 6') }
  }
  return block
}

export default {
  ...base,
  number: '11',
  slug: 'edge-onnx-quantization',
  title: 'Production II: Edge AI — ONNX, квантизація, бенчмарк',
  subtitle: 'Від .pt до INT8 на борту: формат × розмір × latency × mAP',
  eyebrow: 'Заняття 11',
  time: '55 хв теорії · 100 хв практики',
  source: 'Beetroot Academy, заняття 11 · personal-course/08',
  tags: ['ONNX', 'INT8', 'edge'],
  result:
    'ONNX-модель + FP16/INT8 варіанти + таблиця «формат × розмір × latency × mAP».',
  theory: base.theory.map(fixCrossReference),
  practice: base.practice.map(fixCrossReference),
}
