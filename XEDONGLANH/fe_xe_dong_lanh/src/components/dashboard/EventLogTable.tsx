"use client";

import { useMemo, useState } from "react";
import { useInView } from "react-intersection-observer";
import { eventLabel, formatDate } from "@/lib/utils";
import { EventLog } from "@/types";

export function EventLogTable({ events }: { events: EventLog[] }) {
  const [visible, setVisible] = useState(10);
  const { ref } = useInView({
    onChange: (inView) => {
      if (inView) setVisible((count) => Math.min(events.length, count + 10));
    },
  });
  const shown = useMemo(() => events.slice(0, visible), [events, visible]);

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-wide text-white/35">
          <tr>
            <th className="px-4 py-3">Thời gian</th>
            <th className="px-4 py-3">Loại sự kiện</th>
            <th className="px-4 py-3">Mô tả</th>
            <th className="px-4 py-3">Metadata</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((event) => (
            <tr key={event._id} className="border-t border-cyan-400/10">
              <td className="whitespace-nowrap px-4 py-4 text-white/50">
                {formatDate(event.createdAt)}
              </td>
              <td className="px-4 py-4 text-cyan-300">
                {eventLabel(event.eventType)}
              </td>
              <td className="px-4 py-4">{event.description}</td>
              <td className="max-w-48 truncate px-4 py-4 font-mono text-xs text-white/40">
                {JSON.stringify(event.metadata)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {visible < events.length && (
        <div ref={ref} className="p-3 text-center text-xs text-white/40">
          Đang tải thêm...
        </div>
      )}
      {!events.length && (
        <p className="p-6 text-center text-sm text-white/45">
          Chưa có sự kiện nào.
        </p>
      )}
    </div>
  );
}
