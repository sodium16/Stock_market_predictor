import { NextRequest, NextResponse } from "next/server";

const LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  "live-replay": () => import("@/data/api/live-replay.json"),
  "recent-replay": () => import("@/data/api/recent-replay.json"),
  market: () => import("@/data/api/market.json"),
  news: () => import("@/data/api/news.json"),
  predictions: () => import("@/data/api/predictions.json"),
  models: () => import("@/data/api/models.json"),
  simulation: () => import("@/data/api/simulation.json"),
  "unseen-transfer": () => import("@/data/api/unseen-transfer.json"),
  methodology: () => import("@/data/api/methodology.json"),
};

const PAGINATED_ENDPOINTS = new Set(["market", "news", "predictions"]);
const MAX_ROWS = 10_000;

interface GenericRow {
  event_category?: string;
  sentiment_label?: string;
  [key: string]: unknown;
}

interface PaginatedPayload {
  rows: GenericRow[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
  [key: string]: unknown;
}

function parsePagination(searchParams: URLSearchParams): { limit: number; offset: number } | NextResponse {
  const rawLimit = searchParams.get("limit") ?? "500";
  const rawOffset = searchParams.get("offset") ?? "0";
  const limit = Number(rawLimit);
  const offset = Number(rawOffset);

  if (!Number.isInteger(limit) || !Number.isInteger(offset)) {
    return NextResponse.json(
      { error: "invalid_request", detail: "limit and offset must be integers" },
      { status: 400 }
    );
  }
  if (limit < 1 || limit > MAX_ROWS || offset < 0) {
    return NextResponse.json(
      { error: "invalid_request", detail: `limit must be 1..${MAX_ROWS} and offset must be non-negative` },
      { status: 400 }
    );
  }
  return { limit, offset };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  const endpoint = segments?.length === 1 ? segments[0] : "";
  const loader = LOADERS[endpoint];
  if (!loader) {
    return NextResponse.json({ error: "not_found", detail: "unknown endpoint" }, { status: 404 });
  }

  try {
    const mod = await loader();
    const data = mod.default;

    if (PAGINATED_ENDPOINTS.has(endpoint)) {
      const parsed = parsePagination(request.nextUrl.searchParams);
      if (parsed instanceof NextResponse) {
        return parsed;
      }

      const payload = data as PaginatedPayload;
      let rows = payload.rows;

      if (endpoint === "news") {
        const category = request.nextUrl.searchParams.get("event_category");
        const sentiment = request.nextUrl.searchParams.get("sentiment_label");
        if (category) {
          rows = rows.filter((row) => row.event_category === category);
        }
        if (sentiment) {
          rows = rows.filter((row) => row.sentiment_label === sentiment);
        }
      }

      const sliced = rows.slice(parsed.offset, parsed.offset + parsed.limit);
      return NextResponse.json(
        {
          ...payload,
          pagination: {
            total: rows.length,
            limit: parsed.limit,
            offset: parsed.offset,
          },
          rows: sliced,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "artifact_missing", detail: `required saved artifact is missing: ${endpoint}.json` },
      { status: 503 }
    );
  }
}
