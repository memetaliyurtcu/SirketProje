import type React from "react"
import Header from "@/components/header"
import Footer from "@/components/footer"

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="w-full overflow-x-hidden">
      <Header />
      <main className="min-h-screen pt-16 w-full overflow-x-hidden">{children}</main>
      <Footer />
    </div>
  )
}
