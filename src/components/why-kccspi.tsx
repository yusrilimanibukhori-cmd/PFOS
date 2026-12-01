import { Compass, FileCheck2, Network, ShieldCheck } from 'lucide-react';
import './why-kccspi.css';

const principles = [
  { icon: FileCheck2, number: '01', title: 'Readiness before introductions', text: 'We focus first on understanding the opportunity and organising relevant project information—so conversations can begin with context.' },
  { icon: Compass, number: '02', title: 'A process with clear boundaries', text: 'Our role is facilitation and coordination. Financing decisions, due diligence and terms remain with the independent parties involved.' },
  { icon: Network, number: '03', title: 'Relevant connections, thoughtfully made', text: 'Where a project and potential counterparties appear aligned, we may help open a conversation without implying suitability or a particular outcome.' },
];

export function WhyKccspi() {
  return (
    <section className="section why-section">
      <div className="wrap">
        <div className="section-heading">
          <div><div className="eyebrow dark"><span className="eyebrow-line"/> WHY WORK WITH KCCSPI</div><h2>A clearer way<br/>to <em>move forward.</em></h2></div>
          <p>Practical structure, transparent expectations and an independent facilitation role—designed to help stakeholders make informed decisions about their next step.</p>
        </div>
        <div className="why-grid">
          {principles.map(({ icon: Icon, number, title, text }) => (
            <article className="why-card" key={number}>
              <div className="why-card-top"><span>{number}</span><Icon size={19} strokeWidth={1.6}/></div>
              <h3>{title}</h3><p>{text}</p>
            </article>
          ))}
        </div>
        <div className="why-note"><ShieldCheck size={16}/><span>No funding promises, no representation as a capital provider—just a transparent facilitation process.</span></div>
      </div>
    </section>
  );
}
