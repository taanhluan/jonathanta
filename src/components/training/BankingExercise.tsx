import { useState } from 'react';
import { BookOpenCheck, Fingerprint, Landmark } from 'lucide-react';
import { bankingExerciseDetails, trainingDomains } from '../../data/trainingContent';
import './banking-exercise.css';

const steps = trainingDomains[0].flow;
const icons = [BookOpenCheck, Fingerprint, Landmark];

export default function BankingExercise() {
  const [active, setActive] = useState(1);
  const detail = bankingExerciseDetails[active];

  return <section className="banking-exercise" aria-labelledby="banking-exercise-title">
    <header className="banking-exercise-head">
      <span>Mô phỏng Banking</span>
      <h2 id="banking-exercise-title">Mở tài khoản trực tuyến</h2>
    </header>
    <div className="banking-exercise-stage" aria-hidden="true">
      <div className="banking-exercise-grid"/>
      <div className="banking-exercise-channel">
        {steps.map((step, index) => {
          const Icon = icons[index];
          return <div className="banking-exercise-module" data-active={active === index} key={step}>
            <div className="banking-exercise-object">
              <span className="banking-exercise-top"><Icon size={30}/></span>
            </div>
            <span className="banking-exercise-index">0{index + 1}</span>
          </div>;
        })}
      </div>
    </div>
    <div className="banking-exercise-controls" role="group" aria-label="Các bước mở tài khoản trực tuyến">
      {steps.map((item, index) => <button
        key={item}
        type="button"
        aria-pressed={active === index}
        aria-controls="banking-exercise-detail"
        onClick={() => setActive(index)}
      >{item}</button>)}
    </div>
    <div id="banking-exercise-detail" aria-live="polite" className="banking-exercise-detail">
      <strong>{detail.title}</strong>
      <p>{detail.detail}</p>
    </div>
  </section>;
}
