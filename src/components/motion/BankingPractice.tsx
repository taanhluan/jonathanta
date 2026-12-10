import { useRef, useState, type KeyboardEvent } from 'react';
import './banking-practice.css';

const layers = [
  {
    id: 'domain',
    label: 'Banking domain',
    title: 'Map the transaction journey.',
    detail: 'Trace the business rules, system hand-offs and exception paths before scoping a change.',
    project: 'BIC Bank Cambodia',
    evidence: 'Centralized Payment Hub and AML integration.',
  },
  {
    id: 'decisions',
    label: 'BA/PO decisions',
    title: 'Turn constraints into priorities.',
    detail: 'Balance customer needs, business value and compliance requirements when ordering the backlog.',
    project: 'Migros Bank',
    evidence: 'Digital banking backlog and product roadmap.',
  },
  {
    id: 'delivery',
    label: 'Controlled delivery',
    title: 'Connect requirements to rollout.',
    detail: 'Make channel and core banking dependencies visible so teams can plan and validate delivery.',
    project: 'ABBank',
    evidence: 'Backbase and T24 integration, eKYC and transaction banking.',
  },
] as const;

export default function BankingPractice({ scrollStage }: { scrollStage: number }) {
  const [selection, setSelection] = useState<{ stage: number; layer: number } | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = selection?.stage === scrollStage ? selection.layer : scrollStage;

  // A manual selection belongs to the current scroll stage.
  if (selection && selection.stage !== scrollStage) setSelection(null);

  function select(index: number, focus: boolean) {
    setSelection({ stage: scrollStage, layer: index });
    if (focus) tabRefs.current[index]?.focus({ preventScroll: true });
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const destinations: Record<string, number> = {
      ArrowLeft: (index + layers.length - 1) % layers.length,
      ArrowRight: (index + 1) % layers.length,
      Home: 0,
      End: layers.length - 1,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next, true);
  }

  return (
    <article className="room-exhibit banking-practice" id="studio-practice" aria-labelledby="practice-title">
      <div className="exhibit-copy">
        <p className="room-label">04 / BANKING PRACTICE</p>
        <h2 id="practice-title">How I work<br/>in banking.</h2>
        <p className="room-lede">From customer journeys to controlled delivery.</p>
        <p className="practice-intro">My BA and product ownership practice across digital banking, payments and core integrations.</p>
        <p className="practice-breadth"><strong>Broader BFSI experience</strong><br/>Consumer finance and insurance transformation</p>
      </div>
      <div className="practice-workbench">
        <div className="practice-scene" role="group" aria-label="Banking practice layers">
          <div className="practice-grid" aria-hidden="true"/>
          <div className="practice-stack">
            <div className="practice-base" aria-hidden="true"/>
            {layers.map((layer, index) => (
              <div key={layer.id} className={`practice-layer practice-layer-${layer.id}`} data-active={active === index}>
                <button
                  className="practice-surface"
                  type="button"
                  aria-label={`Explore ${layer.label}`}
                  tabIndex={-1}
                  onClick={() => select(index, true)}
                >
                  <span className={`practice-drawing practice-drawing-${layer.id}`} aria-hidden="true">
                    <i/><i/><i/>
                  </span>
                  <span className="practice-edge-label" aria-hidden="true">0{index + 1}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="practice-tabs" role="tablist" aria-label="Banking workbench layers">
          {layers.map(({ id, label }, index) => (
            <button
              key={id}
              ref={element => { tabRefs.current[index] = element; }}
              id={`practice-tab-${id}`}
              type="button"
              role="tab"
              tabIndex={index === active ? 0 : -1}
              aria-selected={index === active}
              aria-controls={`practice-panel-${id}`}
              onClick={() => select(index, false)}
              onKeyDown={event => navigate(event, index)}
            >
              <span aria-hidden="true">0{index + 1}</span>{label}
            </button>
          ))}
        </div>
        <div className="practice-panels">
          {layers.map((layer, index) => (
            <div key={layer.id} className="practice-panel" id={`practice-panel-${layer.id}`} role="tabpanel" aria-labelledby={`practice-tab-${layer.id}`} tabIndex={0} hidden={active !== index}>
              <h3>{layer.title}</h3>
              <p>{layer.detail}</p>
              <p className="practice-example"><strong>{layer.project}</strong><span>{layer.evidence}</span></p>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
