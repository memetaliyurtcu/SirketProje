export default function MaintenanceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // No separate html/body - use the app's root layout
  return <>{children}</>
}
