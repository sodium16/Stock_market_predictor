"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, History } from "lucide-react";
import { LiveReplay, NewsRow, SimRow, TimelineRow } from "@/components/LiveReplay";
import { ErrorPanel, PageSkeleton } from "@/components/PageState";
import { fetchApi } from "@/lib/api";

interface LiveReplayPayload {
  instrument: string;
  timeline: TimelineRow[];
  simulation: SimRow[];
  news: NewsRow[];
}

export default function ReplayPage() {
  const [mode, setMode] = useState<"test" | "recent">("test");
  const [data, setData] = useState<LiveReplayPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((targetMode: "test" | "recent") => {
    setError(null);
    setData(null);
    const endpoint = targetMode === "recent" ? "/recent-replay" : "/live-replay";
    fetchApi<LiveReplayPayload>(endpoint)
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load(mode);
  }, [mode, load]);

  return (
    <div className="stack">
      <div className="controls" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className={`btn icon-inline ${mode === "test" ? "primary" : ""}`}
          onClick={() => setMode("test")}
        >
          <History size={14} strokeWidth={2} aria-hidden="true" />
          2022 Test Set (182 days)
        </button>
        <button
          type="button"
          className={`btn icon-inline ${mode === "recent" ? "primary" : ""}`}
          onClick={() => setMode("recent")}
        >
          <CalendarClock size={14} strokeWidth={2} aria-hidden="true" />
          Past 30 days — ITA (Nov–Dec 2026)
        </button>
      </div>

      {error ? (
        <ErrorPanel message={error} onRetry={() => load(mode)} />
      ) : !data ? (
        <PageSkeleton blocks={3} />
      ) : (
        <LiveReplay
          key={mode}
          timeline={data.timeline}
          newsRows={data.news}
          simRows={data.simulation}
          instrument={data.instrument}
        />
      )}
    </div>
  );
}
