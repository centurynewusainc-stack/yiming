import { hasValidConsultationChartSignal } from '../consultation/chartSignalGate'
import { filterChartProgramSignals } from '../consultation/programSignals'
import type { ConsultationMethod, ConsultationReport } from '../consultation/types'

export type MethodQualityAudit = {
  method: ConsultationMethod
  chartSignalValid: boolean
  deterministicSignalCount: number
  deterministicCoverage: 0 | 1
  knowledgeReferenceCount: number
  traceable: boolean
}

/** 发布质量度量：只认可程序门禁通过且报告中真实出现的程序信号。 */
export const auditMethodReport = (
  method: ConsultationMethod,
  divinationData: unknown,
  report: ConsultationReport,
): MethodQualityAudit => {
  const chartSignalValid = hasValidConsultationChartSignal(method, divinationData)
  const deterministicSignalCount = filterChartProgramSignals(report.divinationBasis.coreSignals).length
  const knowledgeReferenceCount = report.knowledgeReferences?.length ?? 0
  return {
    method,
    chartSignalValid,
    deterministicSignalCount,
    deterministicCoverage: chartSignalValid && deterministicSignalCount > 0 ? 1 : 0,
    knowledgeReferenceCount,
    traceable: chartSignalValid ? deterministicSignalCount > 0 : deterministicSignalCount === 0,
  }
}
