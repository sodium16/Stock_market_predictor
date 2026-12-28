"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Wallet } from "lucide-react";
import { ErrorPanel, PageSkeleton } from "@/components/PageState";
import { Plot, buildLayout, useThemeColors } from "@/components/Plot";
import { fetchApi, money, pct } from "@/lib/api";
import { strategyLabel } from "@/lib/labels";

interface StrategySummary {
  strategy: string;
  final_value: number;
  total_return: number;
  sharpe_ratio: number | null;
  number_of_trades: number;
  max_drawdown: number;
  stop_loss_count?: number;
  take_profit_count?: number;
}

interface SimulationPayload {
  agent: { per_seed: StrategySummary[] };
  benchmarks: Record<string, StrategySummary>;
  rows: Array<{ strategy: string; session_date: string; portfolio_value: number }>;
}

export default function SimulationPage() {
  const palette = useThemeColors();
  const [data, setData] = useState<SimulationPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setData(null);
    fetchApi<SimulationPayload>("/simulation?limit=10000")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorPanel message={error} onRetry={load} />;
  if (!data) return <PageSkeleton blocks={2} />;

  const cashBaseline: StrategySummary = {
    strategy: "cash",
    final_value: 100000,
    total_return: 0,
    sharpe_ratio: null,
    number_of_trades: 0,
    max_drawdown: 0,
  };

  const strategies = [
    cashBaseline,
    ...data.agent.per_seed,
    ...Object.values(data.benchmarks),
  ].sort((a, b) => b.total_return - a.total_return);

  const grouped: Record<string, Array<{ session_date: string; portfolio_value: number }>> = {};
  for (const row of data.rows) {
    (grouped[row.strategy] ??= []).push(row);
  }

  let agentIdx = 0;
  const agentShades = [palette.chartMarket, palette.chartNews, palette.accent];
  const traces: Record<string, unknown>[] = Object.entries(grouped).map(([name, rows]) => {
    const isAgent = name.startsWith("ppo_") || name === "confidence_scaled";
    const color = isAgent ? agentShades[agentIdx++ % agentShades.length] : palette.chartBaseline;
    return {
      x: rows.map((r) => r.session_date),
      y: rows.map((r) => r.portfolio_value),
      name: strategyLabel(name),
      type: "scatter",
      mode: "lines",
      line: {
        color,
        width: isAgent ? 2.2 : 1.5,
        dash: isAgent ? "solid" : "dot",
      },
    };
  });

  const firstDates = Object.values(grouped)[0]?.map((r) => r.session_date) || [];
  if (firstDates.length > 0) {
    traces.push({
      x: firstDates,
      y: firstDates.map(() => 100000),
      name: "Cash",
      type: "scatter",
      mode: "lines",
      line: { color: palette.chartBaseline, width: 1.4, dash: "dot" },
    });
  }

  return (
    <div className="stack">
      <header className="page-header">
        <h2 className="icon-inline">
          <Wallet size={20} strokeWidth={1.75} aria-hidden="true" />
          Trading simulation
        </h2>
        <p>
          <strong>The agent does not reliably beat cash</strong> — only one of three training runs
          ended above $100,000 on the 182 unseen test days.
        </p>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2 className="icon-inline">
            <Award size={18} strokeWidth={1.75} aria-hidden="true" />
            Final comparison
          </h2>
          <span className="label">Sorted by total return</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Strategy</th>
                <th className="num">Final value</th>
                <th className="num">Return</th>
                <th className="num">Sharpe</th>
                <th className="num">Trades</th>
                <th className="num">Max drawdown</th>
                <th className="num">SL / TP exits</th>
              </tr>
            </thead>
            <tbody>
              {strategies.map((s) => (
                <tr key={s.strategy}>
                  <td>{strategyLabel(s.strategy)}</td>
                  <td className="num">{money(s.final_value)}</td>
                  <td className={`num ${s.total_return >= 0 ? "up-text" : "down-text"}`}>
                    {(s.total_return >= 0 ? "↑ +" : "↓ ") + pct(s.total_return)}
                  </td>
                  <td className="num">
                    {s.sharpe_ratio !== null ? s.sharpe_ratio.toFixed(2) : "—"}
                  </td>
                  <td className="num">{s.number_of_trades}</td>
                  <td className="num">{pct(s.max_drawdown)}</td>
                  <td className="num">
                    {s.stop_loss_count !== undefined || s.take_profit_count !== undefined
                      ? `${s.stop_loss_count ?? 0} / ${s.take_profit_count ?? 0}`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divider-top label">
          <p style={{ marginBottom: 4 }}>
            <strong>Agent, run 1/2/3:</strong> Same method trained three times with different
            random starts. <strong>Buy and hold:</strong> Buy on day one and do nothing else.
          </p>
          <p style={{ marginBottom: 0 }}>
            <strong>Sharpe ratio:</strong> Return compared with how bumpy the ride was; higher is
            better. <strong>Max drawdown:</strong> Biggest fall from a high point.{" "}
            <strong>Confidence-scaled:</strong> Scales share count with model confidence, with a
            2% stop loss and 4% take profit.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Portfolio value over unseen sessions</h2>
          <span className="label">Agent runs in blue; benchmarks in grey</span>
        </div>
        <Plot
          id="sim-equity"
          ariaLabel="Simulated portfolio value"
          data={traces}
          layout={buildLayout("USD", {
            height: 360,
            xaxis: { type: "category", nticks: 10 },
          })}
        />
      </section>
    </div>
  );
}
