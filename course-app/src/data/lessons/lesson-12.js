import base from './archive/capstone.js'

const updateArtifacts = (block) => {
  if (
    block.type === 'ul' &&
    block.items?.some((item) => item.includes('занять 1–8'))
  ) {
    return {
      ...block,
      items: block.items.map((item) => item.replace('занять 1–8', 'занять 1–11')),
    }
  }
  return block
}

export default {
  ...base,
  number: '12',
  slug: 'pipeline-capstone',
  title: 'Фінал: наскрізний пайплайн і capstone',
  subtitle: 'Збір → розмітка → тренування → валідація → деплой → моніторинг',
  eyebrow: 'Заняття 12',
  time: '45 хв теорії · 120 хв практики',
  source: 'Beetroot Academy, заняття 12 · personal-course/09',
  tags: ['pipeline', 'reproducibility', 'capstone'],
  result:
    'End-to-end пайплайн + короткий reproducibility-README, готовий блок для дисертації та захисту.',
  theory: base.theory.map(updateArtifacts),
  practice: base.practice.map(updateArtifacts),
}
