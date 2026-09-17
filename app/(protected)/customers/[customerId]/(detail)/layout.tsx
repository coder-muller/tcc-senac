import { CustomerDetailLayout } from "@/components/protected/customers/customer-detail-layout"

export default function CustomerDetailRouteLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <CustomerDetailLayout>{children}</CustomerDetailLayout>
}
