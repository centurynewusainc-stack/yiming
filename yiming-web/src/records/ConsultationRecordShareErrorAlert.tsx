export const ConsultationRecordShareErrorAlert = ({ shareError }: { shareError: string | null }) => {
  if (!shareError) {
    return null
  }

  return (
    <p role="alert" className="rounded-2xl border border-[#7A1F1F] bg-[#2A0F0F] px-4 py-3 text-sm text-[#FFB3B3]">
      {shareError}
    </p>
  )
}
