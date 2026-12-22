import { Link } from 'react-router-dom'
import ReportPageHeader from '../../components/admin/reports/ReportPageHeader'
import { reportGroups } from './reports/reportConfig'

const Reports = () => (
  <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto pb-2">
    <ReportPageHeader back={false} title="Reports" />

    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
      {reportGroups.map((group) => (
        <section key={group.title} className="min-w-0 border border-border bg-white p-2.5 sm:p-3">
          <h2 className="mb-2 text-sm font-semibold text-dark">{group.title}</h2>
          <div className="flex flex-col gap-1.5">
            {group.reports.map((report) => (
              <Link
                key={report.path}
                to={report.path}
                className="block text-[11px] font-medium leading-4 text-blue-600 hover:text-blue-700 hover:underline sm:text-xs"
                title={report.label}
              >
                {report.label}
                {report.future && <span className="ml-1 text-[9px] uppercase text-secondary">(Future)</span>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  </div>
)

export default Reports
