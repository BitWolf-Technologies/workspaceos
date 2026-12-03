import { WorkspaceApp } from "@/components/workspace-app";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return <WorkspaceApp section={section} />;
}
