import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ConsultationRecordShareErrorAlert } from './ConsultationRecordShareErrorAlert'

describe('ConsultationRecordShareErrorAlert', () => {
  it('renders a visible share error alert when present', () => {
    const markup = renderToStaticMarkup(<ConsultationRecordShareErrorAlert shareError="分享快照创建失败" />)

    expect(markup).toContain('role="alert"')
    expect(markup).toContain('分享快照创建失败')
  })
})
