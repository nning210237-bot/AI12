import { NextResponse } from "next/server";
import { seedStore, store } from "@/lib/store";

export async function GET(_: Request, { params }: { params: { courseId: string } }) {
  seedStore();
  const course = store.courses.find((item: any) => item.id === params.courseId || item.code === params.courseId);
  if (!course) return NextResponse.json({ ok: false, error: "找不到課程" }, { status: 404 });

  const caseItem = store.cases.find((item: any) => item.id === course.caseId);
  if (!caseItem) return NextResponse.json({ ok: false, error: "找不到案例" }, { status: 404 });

  return NextResponse.json({ ok: true, course, case: caseItem });
}
