// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import CelestialPageHero from './CelestialPageHero'

describe('CelestialPageHero 二级页视觉头图', () => {
  afterEach(cleanup)

  it('按业务场景渲染正确的视觉资产、事实与操作', () => {
    const { container } = render(
      <CelestialPageHero
        variant="time"
        icon="fortune"
        eyebrow="今日运势"
        title="看今日气象"
        description="把历法信息转成可验证的行动建议。"
        visualLabel="日月历法仪"
        action={<button type="button">重新计算</button>}
        facts={[{ label: '时区', value: 'Asia/Shanghai' }]}
      />,
    )

    expect(screen.getByRole('heading', { level: 1, name: '看今日气象' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '重新计算' })).toBeInTheDocument()
    expect(screen.getByText('Asia/Shanghai')).toBeInTheDocument()
    expect(screen.getByLabelText('日月历法仪')).toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute('src', '/secondary/celestial-almanac.jpg')
  })
})
