import { useLayoutEffect, useState, type KeyboardEvent } from 'react';
import { Database, ListChecks, ScanSearch } from 'lucide-react';
import { caseStudies, featuredBankingCase } from '../../data/portfolioData';
import './studio-work.css';

const bankingCase = featuredBankingCase;
const steps = [
  {
    id: 'collect',
    label: 'Collect signals',
    title: 'Capture product usage',
    copy: 'Automate collection of customer usage signals needed for a product question and organize them by journey step.',
    example: 'Aggregate account opening starts, verification retries, and completed applications by step.',
    icon: Database,
  },
  {
    id: 'analyze',
    label: 'Analyze behavior',
    title: 'Find recurring friction',
    copy: 'Compare usage across journey steps to find where customers retry, stall, or leave. Use those patterns to form hypotheses for product review.',
    example: 'Frequent verification retries suggest an onboarding problem worth investigating.',
    icon: ScanSearch,
  },
  {
    id: 'roadmap',
    label: 'Shape the roadmap',
    title: 'Turn a finding into a product decision',
    copy: 'Propose roadmap priorities for Product Owner review, with evidence, expected customer benefit, and a way to test each proposal.',
    example: 'Test a way to resume verification. Track return and completion rates.',
    icon: ListChecks,
  },
] as const;

function CaseScene({ active, selected, onSelect }: {
  active: number;
  selected: number | null;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="work-scene" data-active={active}>
      <div className="work-scene-floor" aria-hidden="true"/>
      <div className="work-scene-route" aria-hidden="true"/>
      {steps.map(({ id }, index) => (
        <div key={id} className={`work-station work-station-${id}`} data-active={active === index} data-picked={selected === index} aria-hidden="true">
          <div className="work-station-shadow"/>
          <div className="work-station-volume">
            <div className="work-station-detail">
              <div className="work-station-base"/>
              <div className="work-station-motif">
                <i/><i/>{id !== 'analyze' && <i/>}
              </div>
            </div>
          </div>
          <span className="work-station-marker">{String(index + 1).padStart(2, '0')}</span>
        </div>
      ))}
      <div className="work-scene-picks" role="group" aria-label="3D case diagram">
        {steps.map(({ id, label }, index) => (
          <button key={id} type="button" tabIndex={-1} aria-label={`Show ${label.toLowerCase()} in diagram`} onClick={() => onSelect(index)}/>
        ))}
      </div>
    </div>
  );
}

export default function SelectedWork({ scrollStage }: { scrollStage: number }) {
  const [selected, setSelected] = useState<number | null>(null);
  const active = selected ?? scrollStage;
  const step = steps[active];

  useLayoutEffect(() => { setSelected(null); }, [scrollStage]);

  function select(index: number) {
    setSelected(index);
    document.getElementById(`work-tab-${steps[index].id}`)?.focus({ preventScroll: true });
  }

  function selectWithKeyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const destinations: Record<string, number> = {
      ArrowRight: (index + 1) % steps.length,
      ArrowLeft: (index + steps.length - 1) % steps.length,
      Home: 0,
      End: steps.length - 1,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
  }

  return (
    <article className="room-exhibit studio-work" id="studio-work">
      <div className="exhibit-copy work-intro-copy">
        <p className="room-label">03 / SELECTED WORK</p>
        <p className="work-topic">Agentic AI case study</p>
        <h2>Signals to<br/>roadmap.</h2>
        <p className="work-role">I use an AI agent to turn customer usage into evidence for product strategy and roadmap recommendations.</p>
        <details className="work-other">
          <summary>More banking work</summary>
          <div className="work-other-list">
            <details name="studio-other-project">
              <summary>{bankingCase.title} · {bankingCase.organization}</summary>
              <p>{bankingCase.role} · {bankingCase.period}</p>
              <p>{bankingCase.problem}</p>
              <p>{bankingCase.decision}</p>
              <p>{bankingCase.outcome}</p>
              <a className="work-source" href={`${import.meta.env.BASE_URL}Ta-Anh-Luan-CV.pdf`} target="_blank" rel="noreferrer">
                View the project in my CV
              </a>
            </details>
            {caseStudies.slice(0, 3).map(item => (
              <details key={item.title} name="studio-other-project">
                <summary>{item.title}</summary>
                <p>{item.context}</p>
                <p>{item.actions}</p>
                <p><strong>Result</strong> {item.outcome}</p>
              </details>
            ))}
          </div>
        </details>
      </div>
      <section className="work-infographic" aria-label="Agentic AI workflow">
        <CaseScene active={active} selected={selected} onSelect={select}/>
        <div className="work-step-tabs" role="tablist" aria-label="Case stages">
          {steps.map(({ id, label, icon: Icon }, index) => (
            <button
              key={id}
              id={`work-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-controls={`work-panel-${id}`}
              tabIndex={index === active ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={event => selectWithKeyboard(event, index)}
            >
              <span className="work-tab-index"><Icon size={16} aria-hidden="true"/> 0{index + 1}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="work-step-panels">
          {steps.map(item => (
            <div key={item.id} id={`work-panel-${item.id}`} className="work-step-panel" role="tabpanel" aria-labelledby={`work-tab-${item.id}`} tabIndex={0} hidden={item.id !== step.id}>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
              <p className="work-example"><strong>Illustrative banking example</strong> {item.example}</p>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
