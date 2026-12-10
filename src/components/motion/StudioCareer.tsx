import { useState } from 'react';
import { aboutData, experiences } from '../../data/portfolioData';
import './studio-career.css';

function CareerLogo({ file, onDark = false }: { file: string; onDark?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <span className="studio-career-logo" data-dark={onDark || undefined}>
      <img
        src={`${import.meta.env.BASE_URL}logos/${file}`}
        alt=""
        width={86}
        height={27}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

export default function StudioCareer() {
  return (
    <div className="room-document studio-career" role="region" aria-labelledby="studio-career-heading" tabIndex={0}>
      <div className="studio-career-heading">
        <h3 id="studio-career-heading">Career experience</h3>
        <a href={`${import.meta.env.BASE_URL}Ta-Anh-Luan-CV.pdf`} target="_blank" rel="noreferrer">View CV</a>
      </div>
      {experiences.map(experience => (
        <details key={experience.company} name="studio-career-role" className="studio-career-role">
          <summary>
            {experience.brand && <CareerLogo {...experience.brand}/>}
            <span className="studio-career-title">
              <strong>{experience.brand?.name ?? 'Independent practice'}</strong>
              <span>{experience.role} · {experience.period}</span>
            </span>
            <span className="studio-career-toggle" aria-hidden="true"/>
          </summary>
          <div className="studio-career-content">
            {experience.client && (
              <div className="studio-career-client">
                <CareerLogo {...experience.client}/>
                <span>Client project · {experience.client.name}</span>
              </div>
            )}
            <p className="studio-career-location">{experience.location}</p>
            <p>{experience.summary}</p>
            <ul>{experience.responsibilities.map(item => <li key={item}>{item}</li>)}</ul>
            {experience.result && (
              <p className="studio-career-result"><strong>Documented result</strong>{experience.result}</p>
            )}
          </div>
        </details>
      ))}
      <details className="studio-career-profile">
        <summary>About my working approach</summary>
        <div className="studio-career-content">
          {aboutData.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </details>
    </div>
  );
}
