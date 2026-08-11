import { getConsultationRecordDetail, type ConsultationDetailRecord } from '../records/recordApi'

export type HistoricalCaseLoader = (
  ownerId: string,
  threadId: string,
) => Promise<ConsultationDetailRecord>

export const loadStoredEinsteinCase: HistoricalCaseLoader = (ownerId, threadId) =>
  getConsultationRecordDetail(ownerId, threadId)
