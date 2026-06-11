import Link from "next/link";
import { Card } from "@/components/ui/Card";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-md p-8 text-center">
        <p className="text-sm uppercase tracking-[0.26em] text-cyan-400">404</p>
        <h1 className="mt-3 text-2xl font-semibold">Không tìm thấy màn hình</h1>
        <p className="mt-3 text-sm text-white/60">
          Đường dẫn này không tồn tại trong trung tâm điều khiển.
        </p>
        <Link
          href="/overview"
          className="mt-6 inline-block rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-ocean-950"
        >
          Về tổng quan
        </Link>
      </Card>
    </main>
  );
}
