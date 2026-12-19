import { ReportProvider } from "@/components/interview/report"

export default function InterviewLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <ReportProvider>{children}</ReportProvider>
}
