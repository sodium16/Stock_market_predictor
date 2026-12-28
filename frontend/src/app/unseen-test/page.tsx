"use client";

import { useCallback, useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { ErrorPanel, PageSkeleton } from "@/components/PageState";
import { Plot, buildLayout, useThemeColors } from "@/components/Plot";
import { fetchApi, pct } from "@/lib/api";
import { formatDate } from "@/lib/labels";

interface TransferMetrics {
  rows: number;
  accuracy: number;
  balanced_accuracy: number;
  roc_auc: number | null;
}

interface TransferDataset {
  symbol: string;
  description: string;
  market_only: TransferMetrics;
  market_plus_news: TransferMetrics;
}

interface UnseenTransferPayload {
  model_type: string;
  trained_on: string;
  unseen_news: {
    source: string;
    articles: number;
    text_scope: string;
  };
  test_period: {
    sessions: number;
    first_session: string;
    last_session: string;
  };
  datasets: TransferDataset[];
}

export default function UnseenTestPage() {
  const palette = useThemeColors();
  const [data, setData] = useState<UnseenTransferPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setData(null);
    fetchApi<UnseenTransferPayload>("/unseen-transfer")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorPanel message={error} onRetry={load} />;
  if (!data) return <PageSkeleton blocks={2} />;

  return (
    <div className="stack">
      <header className="page-header">
        <h2 className="icon-inline">
          <FlaskConical size={20} strokeWidth={1.75} aria-hidden="true" />
          Test for another dataset (unseen)
        </h2>
        <p>
          How does the trained model perform zero-shot on{" "}
          <strong>{data.unseen_news.articles.toLocaleString()} unseen World News &amp; Business headlines</strong>{" "}
          and two unseen ETFs (QQQ and XLE)?
        </p>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2>Zero-shot transfer results</h2>
          <span className="label">
            Trained on {data.trained_on} · Tested{" "}
            {formatDate(data.test_period.first_session)} to{" "}
            {formatDate(data.test_period.last_session)} ({data.test_period.sessions} sessions)
          </span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dataset</th>
                <th className="num">Market-only acc</th>
                <th className="num">Market-only bal acc</th>
                <th className="num">Market-only AUC</th>
                <th className="num">With unseen news acc</th>
                <th className="num">With unseen news bal acc</th>
                <th className="num">With unseen news AUC</th>
              </tr>
            </thead>
            <tbody>
              {data.datasets.map((d) => (
                <tr key={d.symbol}>
                  <td>
                    <strong>{d.symbol}</strong>
                    <div className="label">{d.description}</div>
                  </td>
                  <td className="num">{pct(d.market_only.accuracy)}</td>
                  <td className="num">{d.market_only.balanced_accuracy.toFixed(3)}</td>
                  <td className="num">
                    {d.market_only.roc_auc !== null ? d.market_only.roc_auc.toFixed(3) : "—"}
                  </td>
                  <td className="num">{pct(d.market_plus_news.accuracy)}</td>
                  <td className="num">{d.market_plus_news.balanced_accuracy.toFixed(3)}</td>
                  <td className="num">
                    {d.market_plus_news.roc_auc !== null
                      ? d.market_plus_news.roc_auc.toFixed(3)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Balanced accuracy &amp; ranking (AUC) on unseen datasets</h2>
          <span className="label">0.50 marks random chance</span>
        </div>
        <Plot
          id="unseen-transfer-plot"
          ariaLabel="Unseen dataset transfer performance"
          data={[
            {
              x: data.datasets.map((d) => d.symbol),
              y: data.datasets.map((d) => d.market_only.balanced_accuracy),
              name: "Market-only balanced accuracy",
              type: "bar",
              marker: { color: palette.chartMarket },
            },
            {
              x: data.datasets.map((d) => d.symbol),
              y: data.datasets.map((d) => d.market_plus_news.balanced_accuracy),
              name: "With unseen news balanced accuracy",
              type: "bar",
              marker: { color: palette.chartNews },
            },
            {
              x: data.datasets.map((d) => d.symbol),
              y: data.datasets.map((d) => d.market_plus_news.roc_auc ?? 0.5),
              name: "With unseen news ROC-AUC",
              type: "scatter",
              mode: "markers+text",
              text: data.datasets.map((d) => (d.market_plus_news.roc_auc ?? 0.5).toFixed(3)),
              textposition: "top center",
              marker: { size: 11, color: palette.up },
            },
          ]}
          layout={buildLayout("Score", {
            height: 320,
            yaxis: { range: [0.4, 0.62] },
            shapes: [
              {
                type: "line",
                xref: "paper",
                x0: 0,
                x1: 1,
                y0: 0.5,
                y1: 0.5,
                line: { color: palette.chartBaseline, width: 1.2, dash: "dot" },
              },
            ],
          })}
        />
        <p className="label" style={{ marginTop: 8, marginBottom: 0 }}>
          What to notice: adding unseen World News &amp; Business headlines lifts accuracy and
          ranking (AUC) on broad indices (SPY and QQQ), while sector-specific XLE needs its own
          training data.
        </p>
      </section>
    </div>
  );
}
