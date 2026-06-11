"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-lg p-8 text-center">
        <h2 className="text-xl font-semibold">
          Không thể tải dữ liệu giám sát
        </h2>
        <p className="mt-3 text-sm text-white/60">
          Kết nối có thể bị gián đoạn. Vui lòng thử lại hoặc kiểm tra dịch vụ
          backend.
        </p>
        <Button className="mt-6" onClick={reset}>
          Thử lại
        </Button>
      </Card>
    </main>
  );
}
