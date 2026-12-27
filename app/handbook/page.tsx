import type { Metadata } from 'next';
import Link from 'next/link';
import { DETAILS, NOTICE, RULES } from '@/lib/handbook';
import { Brand } from '../brand';
import '../board.css';
import './handbook.css';

export const metadata: Metadata = {
  title: 'Handbook and Rules | Pickle Play',
  description: 'Tournament details and rules.',
};

export default function Handbook() {
  return (
    <main className="sheet">
      <div className="mast">
        <Brand />
        <Link href="/" className="mast-link">
          Back to scores
        </Link>
      </div>

      <article className="session">
        <h1 className="session-name">Handbook and Rules</h1>
        {NOTICE && <p className="note">{NOTICE}</p>}

        <section className="block" aria-labelledby="details">
          <h2 className="block-title" id="details">
            Tournament details
          </h2>
          <dl className="details">
            {DETAILS.map((detail) => (
              <div key={detail.label}>
                <dt>{detail.label}</dt>
                <dd>{detail.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="block" aria-labelledby="rules">
          <h2 className="block-title" id="rules">
            Rules
          </h2>
          <div className="pair-grid">
            {RULES.map((rule) => (
              <section key={rule.title}>
                <h3 className="group-title">{rule.title}</h3>
                <ul className="rule-points">
                  {rule.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      </article>
    </main>
  );
}
