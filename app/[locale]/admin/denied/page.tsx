import Link from "next/link"
import { ShieldX, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function AccessDeniedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md border-border/50 text-center">
        <CardHeader>
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <ShieldX className="w-8 h-8 text-destructive" />
          </div>
          <CardTitle className="text-2xl">Access Denied</CardTitle>
          <CardDescription>
            You don&apos;t have permission to access the admin panel. If you believe this is an
            error, please contact an administrator.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground">
            <p>Possible reasons:</p>
            <ul className="list-disc list-inside mt-2 space-y-1 text-left">
              <li>Your account has not been granted admin access</li>
              <li>Your admin access has been deactivated</li>
              <li>Your role does not have sufficient permissions</li>
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/login">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Login
              </Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/">Return to Website</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
