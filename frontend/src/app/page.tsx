import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, Database, HelpCircle, Layers, ShieldCheck } from "lucide-react";

export default function OverviewPage() {
  return (
    <div className="stack">
      <header className="page-header">
        <h2 className="icon-inline">
          <Compass size={20} strokeWidth={1.75} aria-hidden="true" />
          Does geopolitical news help predict the market?
        </h2>
        <p>
          A fair, leak-free test on S&amp;P 500 (SPY) daily prices and 5,930 political headlines.
        </p>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2>How the test works</h2>
          <Link href="/replay" className="btn primary icon-inline">
            Open Replay
            <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
        <div className="flow-diagram">
          <div className="flow-step">
            <h3>1. News and prices</h3>
            <p className="label" style={{ margin: 0 }}>
              SPY daily prices (2018–2022) and 5,930 HuffPost political headlines.
            </p>
          </div>
          <div className="flow-step">
            <h3>2. Labels and features</h3>
            <p className="label" style={{ margin: 0 }}>
              Headlines are tagged by topic and tone using only news published before the open.
            </p>
          </div>
          <div className="flow-step">
            <h3>3. Prediction / Trading</h3>
            <p className="label" style={{ margin: 0 }}>
              A model predicts Up or Down; a separate agent practises trading with pretend money.
            </p>
          </div>
          <div className="flow-step">
            <h3>4. Results</h3>
            <p className="label" style={{ margin: 0 }}>
              Measured once on 182 unseen days in 2022 against simple baselines.
            </p>
          </div>
        </div>
      </section>

      <div className="overview-grid">
        <section className="panel">
          <h2 className="icon-inline">
            <HelpCircle size={18} strokeWidth={1.75} aria-hidden="true" />
            The question
          </h2>
          <p>
            Does geopolitical news help predict whether the S&amp;P 500 (ticker SPY) goes up or
            down the next day?
          </p>

          <h2 className="icon-inline">
            <Database size={18} strokeWidth={1.75} aria-hidden="true" />
            The data
          </h2>
          <p>
            SPY daily prices from 2018 to 2022 (1,259 trading days) and 5,930 political
            headlines from HuffPost.
          </p>

          <h2 className="icon-inline">
            <Layers size={18} strokeWidth={1.75} aria-hidden="true" />
            The method
          </h2>
          <p style={{ marginBottom: 0 }}>
            Headlines are labelled by event type and sentiment, then a prediction model forecasts
            tomorrow&apos;s direction, while a separate trading agent practises buying and selling
            with pretend money.
          </p>
        </section>

        <section className="panel">
          <h2 className="icon-inline">
            <CheckCircle2 size={18} strokeWidth={1.75} aria-hidden="true" />
            The honest answer
          </h2>
          <p>
            <strong>News gave a modest lift with the ensemble</strong> (balanced accuracy 0.548 with
            news vs. 0.519 without, still close to chance), and{" "}
            <strong>the trading agent did not reliably beat holding cash</strong>.
          </p>

          <h2 className="icon-inline">
            <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
            Why it can be trusted
          </h2>
          <p style={{ marginBottom: 0 }}>
            Everything is tested on <strong>182 unseen days</strong> (April–December 2022) that
            neither the model nor the agent ever trained on, with strict cutoffs so no future
            price or headline can leak in.
          </p>
        </section>
      </div>
    </div>
  );
}
