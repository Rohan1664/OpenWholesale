import ReportPageHeader from '../../../components/admin/reports/ReportPageHeader'

const FutureReport = ({ config }) => (
  <div className="flex h-full min-h-0 flex-col gap-2 overflow-auto">
    <ReportPageHeader title={config.title} />
    <div className="border border-border bg-white p-6 text-center text-sm text-secondary">
      Future update
    </div>
  </div>
)

export default FutureReport
