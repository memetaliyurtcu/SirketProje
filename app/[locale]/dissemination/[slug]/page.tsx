import { redirect } from "next/navigation";

export default async function DisseminationRedirectPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  // Redirect to the deliverables page which handles dissemination content
  redirect(`/${locale}/deliverables/${slug}`);
}
