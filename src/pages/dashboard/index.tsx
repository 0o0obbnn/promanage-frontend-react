import React, { Suspense } from 'react'
import { useEffectiveRole } from '@/hooks/useEffectiveRole'
import { UserRole } from '@/types/global'

const PMWorkbench = React.lazy(() =>
  import('./workbenches/PMWorkbench').then((m) => ({ default: m.PMWorkbench }))
)
const DevWorkbench = React.lazy(() =>
  import('./workbenches/DevWorkbench').then((m) => ({ default: m.DevWorkbench }))
)
const QAWorkbench = React.lazy(() =>
  import('./workbenches/QAWorkbench').then((m) => ({ default: m.QAWorkbench }))
)
const ExecWorkbench = React.lazy(() =>
  import('./workbenches/ExecWorkbench').then((m) => ({ default: m.ExecWorkbench }))
)
const ProductManagerWorkbench = React.lazy(() =>
  import('./workbenches/ProductManagerWorkbench').then((m) => ({ default: m.ProductManagerWorkbench }))
)
const ExtAuditorWorkbench = React.lazy(() =>
  import('./workbenches/ExtAuditorWorkbench').then((m) => ({ default: m.ExtAuditorWorkbench }))
)
const ExtCustomerWorkbench = React.lazy(() =>
  import('./workbenches/ExtCustomerWorkbench').then((m) => ({ default: m.ExtCustomerWorkbench }))
)
const ExtVendorWorkbench = React.lazy(() =>
  import('./workbenches/ExtVendorWorkbench').then((m) => ({ default: m.ExtVendorWorkbench }))
)
const AdminWorkbench = React.lazy(() =>
  import('./workbenches/AdminWorkbench').then((m) => ({ default: m.AdminWorkbench }))
)
const ViewerWorkbench = React.lazy(() =>
  import('./workbenches/ViewerWorkbench').then((m) => ({ default: m.ViewerWorkbench }))
)

export const Dashboard = () => {
  const role = useEffectiveRole()

  const renderWorkbench = () => {
    switch (role) {
      case UserRole.PROJECT_MANAGER:
        return <PMWorkbench />
      case UserRole.DEVELOPER:
        return <DevWorkbench />
      case UserRole.VIEWER:
        return <ViewerWorkbench />
      case UserRole.QA:
        return <QAWorkbench />
      case UserRole.EXECUTIVE:
        return <ExecWorkbench />
      case UserRole.PRODUCT_MANAGER:
        return <ProductManagerWorkbench />
      case UserRole.SUPER_ADMIN:
        return <AdminWorkbench />
      case UserRole.EXTERNAL_AUDITOR:
        return <ExtAuditorWorkbench />
      case UserRole.EXTERNAL_CUSTOMER:
        return <ExtCustomerWorkbench />
      case UserRole.EXTERNAL_VENDOR:
        return <ExtVendorWorkbench />
      default:
        return (
          <div className="flex items-center justify-center min-h-[50vh]">
            <div className="text-gray-500">Invalid role...</div>
          </div>
        )
    }
  }

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-gray-500">Loading workbench...</div>
        </div>
      }
    >
      {renderWorkbench()}
    </Suspense>
  )
}
