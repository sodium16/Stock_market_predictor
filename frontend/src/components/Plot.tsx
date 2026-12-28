"use client";

import { useEffect, useRef, useState } from "react";

export function useThemeColors() {
  const read = () => {
    if (typeof window === "undefined") {
      return {
        ink: "#E8EDF2",
        secondary: "#A7B4C0",
        divider: "#2C3743",
        accent: "#7EA6F0",
        up: "#4CC39B",
        down: "#F0847A",
        chartMarket: "#7EA6F0",
        chartNews: "#B197FC",
        chartBaseline: "#A7B4C0",
        chartGrid: "#2C3743",
      };
    }
    const styles = getComputedStyle(document.documentElement);
    const get = (name: string, fallback: string) =>
      styles.getPropertyValue(name).trim() || fallback;
    return {
      ink: get("--text", "#E8EDF2"),
      secondary: get("--text-muted", "#A7B4C0"),
      divider: get("--border", "#2C3743"),
      accent: get("--accent", "#7EA6F0"),
      up: get("--up", "#4CC39B"),
      down: get("--down", "#F0847A"),
      chartMarket: get("--chart-market", "#7EA6F0"),
      chartNews: get("--chart-news", "#B197FC"),
      chartBaseline: get("--chart-baseline", "#A7B4C0"),
      chartGrid: get("--chart-grid", "#2C3743"),
    };
  };

  const [palette, setPalette] = useState(read);

  useEffect(() => {
    setPalette(read());
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setPalette(read());
    mq.addEventListener("change", onChange);
    const obs = new MutationObserver(() => setPalette(read()));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      mq.removeEventListener("change", onChange);
      obs.disconnect();
    };
  }, []);

  return palette;
}

export function buildLayout(
  ytitle: string,
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  const xaxisExtra = (extra.xaxis as Record<string, unknown>) || {};
  const yaxisExtra = (extra.yaxis as Record<string, unknown>) || {};
  return {
    height: (extra.height as number) || 320,
    margin: (extra.margin as Record<string, number>) || {
      l: 54,
      r: 16,
      t: 12,
      b: 36,
    },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { family: "var(--font-sans), system-ui, sans-serif", size: 13 },
    hovermode: (extra.hovermode as string) || "x",
    xaxis: {
      rangeslider: { visible: false },
      showspikes: true,
      spikemode: "across",
      spikesnap: "cursor",
      spikethickness: 1,
      ...xaxisExtra,
    },
    yaxis: {
      title: ytitle,
      showspikes: true,
      spikemode: "across",
      spikethickness: 1,
      ...yaxisExtra,
    },
    ...(extra.yaxis2 ? { yaxis2: extra.yaxis2 } : {}),
    ...(extra.shapes ? { shapes: extra.shapes } : {}),
    legend: { orientation: "h", y: (extra.legendY as number) ?? -0.22 },
  };
}

export function Plot({
  id,
  data,
  layout,
  ariaLabel,
}: {
  id?: string;
  data: Record<string, unknown>[];
  layout: Record<string, unknown>;
  ariaLabel: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const palette = useThemeColors();

  useEffect(() => {
    let active = true;
    let plotlyInstance: typeof import("plotly.js-dist-min") | null = null;
    const el = ref.current;
    if (!el) return;

    import("plotly.js-dist-min").then((Plotly) => {
      if (!active || !ref.current) return;
      plotlyInstance = Plotly;
      const themed = {
        ...layout,
        font: { ...(layout.font as object), color: palette.secondary },
        xaxis: {
          ...(layout.xaxis as object),
          gridcolor: palette.chartGrid,
          linecolor: palette.divider,
          spikecolor: palette.divider,
        },
        yaxis: {
          ...(layout.yaxis as object),
          gridcolor: palette.chartGrid,
          zerolinecolor: palette.divider,
          spikecolor: palette.divider,
        },
        ...(layout.yaxis2
          ? {
              yaxis2: {
                ...(layout.yaxis2 as object),
                gridcolor: palette.chartGrid,
                zerolinecolor: palette.divider,
              },
            }
          : {}),
      };
      Plotly.react(ref.current, data as never, themed as never, {
        responsive: true,
        displaylogo: false,
        modeBarButtonsToRemove: ["lasso2d", "select2d"],
      });
    });

    return () => {
      active = false;
      if (plotlyInstance && el) {
        plotlyInstance.purge(el);
      }
    };
  }, [data, layout, palette]);

  return <div id={id} ref={ref} role="img" aria-label={ariaLabel} />;
}
