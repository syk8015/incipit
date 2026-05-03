import { Suspense } from "react";
import { redirect } from "next/navigation";
import CanvasBootstrap from "./CanvasBootstrap";

export default async function CanvasPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template } = await searchParams;

  /*
   * template UUID가 없으면 템플릿 허브로 즉시 리다이렉션.
   * 서버 사이드에서 처리되므로 브라우저에 HTML이 전달되기 전에 완료된다.
   * 빈 화면이나 에러 텍스트가 표시될 틈이 없다.
   */
  if (!template) redirect("/hub");

  return (
    <Suspense>
      <CanvasBootstrap />
    </Suspense>
  );
}
