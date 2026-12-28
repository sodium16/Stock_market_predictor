"use client";

import { useCallback, useEffect, useState } from "react";
import { GitCompare, Table2 } from "lucide-react";
import { ErrorPanel, PageSkeleton } from "@/components/PageState";
import { Plot, buildLayout, useThemeColors } from "@/components/Plot";
import { fetchApi, pct } from "@/lib/api";

interface MovementMetrics {
  rows?: number;
  accuracy?: number;
  balanced_accuracy: number;
  predicted_positive?: number;
  actual_positive?: number;
  confusion_matrix?: {
    rows_true_negative_col_predicted: [number, number];
    rows_true_positive_col_predicted: [number, number];
  };
}

interface ModelsPayload {
  news_classifier: {
    naive_accuracy: number;
    test: {
      accuracy: number;
      balanced_accuracy: number;
      cohen_kappa: number;
      macro_average: { f1: number };
    };
  };
  movement_models: {
    naive_majority: MovementMetrics;
    market_only: MovementMetrics;
    market_plus_news: MovementMetrics;
  };
}

export default function ModelsPage() {
  const palette = useThemeColors();
  const [data, setData] = useState<ModelsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setData(null);
    fetchApi<ModelsPayload>("/models")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorPanel message={error} onRetry={load} />;
  if (!data) return <PageSkeleton blocks={2} />;

  const m = data.movement_models;
  const newsModel = m.market_plus_news;
  const cm = newsModel.confusion_matrix;
  const tn = cm ? cm.rows_true_negative_col_predicted[0] : 0;
  const fp = cm ? cm.rows_true_negative_col_predicted[1] : 0;
  const fn = cm ? cm.rows_true_positive_col_predicted[0] : 0;
  const tp = cm ? cm.rows_true_positive_col_predicted[1] : 0;
  const totalDays = newsModel.rows ?? tn + fp + fn + tp;
  const actualUp = tp + fn;
  const actualDown = tn + fp;
  const predUp = tp + fp;
  const predDown = tn + fn;
  const upRecall = actualUp ? Math.round((tp / actualUp) * 100) : 0;
  const downRecall = actualDown ? Math.round((tn / actualDown) * 100) : 0;
  const rawAccPct = totalDays ? Math.round(((tp + tn) / totalDays) * 100) : 0;
  const alwaysDownPct = totalDays ? Math.round((actualDown / totalDays) * 100) : 0;

  const rows = [
    { name: "Naive baseline (always Up)", val: m.naive_majority.balanced_accuracy },
    { name: "Market only", val: m.market_only.balanced_accuracy },
    { name: "Market + news", val: newsModel.balanced_accuracy },
  ];

  return (
    <div className="stack">
      <header className="page-header">
        <h2 className="icon-inline">
          <GitCompare size={20} strokeWidth={1.75} aria-hidden="true" />
          Model comparison
        </h2>
        <p>
          <strong>Adding news did not improve over classic market patterns</strong> — balanced
          accuracy was {newsModel.balanced_accuracy.toFixed(3)} with news vs.{" "}
          {m.market_only.balanced_accuracy.toFixed(3)} market-only on {totalDays} unseen
          sessions (66 of which, after 27 Sep 2022, had no news data).
        </p>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2>Next-day movement balanced accuracy</h2>
          <span className="label">0.50 marks random chance</span>
        </div>
        <Plot
          id="model-dots"
          ariaLabel="Balanced accuracy dot plot"
          data={[
            {
              x: rows.map((r) => r.val),
              y: rows.map((r) => r.name),
              type: "scatter",
              mode: "markers+text",
              text: rows.map((r) => r.val.toFixed(3)),
              textposition: "top center",
              marker: { size: 12, color: palette.chartMarket },
              name: "Balanced accuracy",
            },
          ]}
          layout={buildLayout("", {
            height: 240,
            margin: { l: 190, r: 24, t: 16, b: 44 },
            xaxis: { title: "Balanced accuracy (0.50 = random chance)", range: [0.4, 0.62] },
            yaxis: { title: "" },
            shapes: [
              {
                type: "line",
                yref: "paper",
                y0: 0,
                y1: 1,
                x0: 0.5,
                x1: 0.5,
                line: { color: palette.chartBaseline, width: 1.5, dash: "dot" },
              },
            ],
          })}
        />
        <p className="label" style={{ marginTop: 8, marginBottom: 4 }}>
          What to notice: the Market + news ensemble reaches{" "}
          {newsModel.balanced_accuracy.toFixed(3)} balanced accuracy vs.{" "}
          {m.market_only.balanced_accuracy.toFixed(3)} market-only, though both remain modest
          over 182 days.
        </p>
        <p className="label" style={{ marginBottom: 0 }}>
          <strong>Balanced accuracy:</strong> Score that treats up days and down days equally;
          50% is no better than guessing.
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Predicted vs. actual (Market + news on {totalDays} unseen days)</h2>
          <span className="label">
            Why {newsModel.balanced_accuracy.toFixed(3)} balanced accuracy happens
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th></th>
                <th className="num">Actual Up ({actualUp} days)</th>
                <th className="num">Actual Down ({actualDown} days)</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Predicted Up</td>
                <td className="num">
                  {tp} ({upRecall}% of up days)
                </td>
                <td className="num">{fp}</td>
                <td className="num">{predUp}</td>
              </tr>
              <tr>
                <td>Predicted Down</td>
                <td className="num">{fn}</td>
                <td className="num">
                  {tn} ({downRecall}% of down days)
                </td>
                <td className="num">{predDown}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="label" style={{ marginTop: 12, marginBottom: 0 }}>
          The model predicted <strong>Up on {predUp} of {totalDays} days</strong> while the
          market actually rose on <strong>{actualUp}</strong>. It was right on {tp + tn} days (
          {rawAccPct}%); always saying &quot;Down&quot; would have been right on {actualDown} (
          {alwaysDownPct}%). Averaging {upRecall}% recall on up days and {downRecall}% on down
          days gives {(newsModel.balanced_accuracy * 100).toFixed(1)}% balanced accuracy.
        </p>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="icon-inline">
            <Table2 size={18} strokeWidth={1.75} aria-hidden="true" />
            News classifier vs. naive baseline
          </h2>
          <span className="label">Evaluated on 200 human-labelled headlines</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                <th className="num">Accuracy</th>
                <th className="num">Balanced accuracy</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Naive baseline (always General or unclear)</td>
                <td className="num">{pct(data.news_classifier.naive_accuracy)}</td>
                <td className="num">50.00%</td>
              </tr>
              <tr>
                <td>Rule classifier</td>
                <td className="num">{pct(data.news_classifier.test.accuracy)}</td>
                <td className="num">{pct(data.news_classifier.test.balanced_accuracy)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <details style={{ marginTop: 12 }}>
          <summary className="label" style={{ cursor: "pointer" }}>
            Technical details
          </summary>
          <p className="label" style={{ marginTop: 8, marginBottom: 0 }}>
            Rule classifier macro F1: {data.news_classifier.test.macro_average.f1.toFixed(3)} ·
            Cohen&apos;s κ: {data.news_classifier.test.cohen_kappa.toFixed(3)} (naive κ = 0.000).
            High raw accuracy reflects the 90% majority class rather than rare-event recall.
          </p>
        </details>
      </section>
    </div>
  );
}
