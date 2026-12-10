import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { contactData, cvData } from '../../data/portfolioData';
import ThemeToggle from '../ThemeToggle';
import SelectedWork from './SelectedWork';
import BankingPractice from './BankingPractice';
import StudioCareer from './StudioCareer';
import StudioPortrait from './StudioPortrait';
import { STUDIO_HEIGHT_SVH, STUDIO_ROOMS, studioFrame, studioRoomProgress, workSceneFrame } from './studioFrame';
import './spatial-studio.css';
import './studio-palette.css';

const stops = ['Identity', 'Perspective', 'Selected work', 'Banking practice', 'Conversation'];
const roomHashes = [
  ['intro', 'profile', 'studio-identity'],
  ['experience', 'studio-perspective'],
  ['work', 'studio-work'],
  ['expertise', 'studio-practice'],
  ['contact', 'studio-conversation'],
];
const readingQuery = '(prefers-reduced-motion: reduce), (max-width: 720px), (max-height: 560px)';

export default function SpatialStudio() {
  const host = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const architecture = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const progressBar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [workStage, setWorkStage] = useState(0);
  const [practiceStage, setPracticeStage] = useState(0);

  const go = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    const studio = host.current;
    const stage = viewport.current;
    if (!studio || !stage || !rail.current) return;
    if (matchMedia(readingQuery).matches) {
      const room = index === 0 ? studio : rail.current.querySelectorAll<HTMLElement>(':scope > .room-exhibit')[index];
      room?.scrollIntoView({ behavior: 'instant', block: 'start' });
      return;
    }
    const distance = studio.offsetHeight - stage.offsetHeight;
    const top = studio.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + studioRoomProgress(index) * distance, behavior });
  }, []);

  useLayoutEffect(() => {
    if (!host.current || !viewport.current || !rail.current || !architecture.current || !progressBar.current) return;
    const studio = host.current;
    const stage = viewport.current;
    const gallery = rail.current;
    const scenery = architecture.current;
    const indicator = progressBar.current;
    const rooms = Array.from(gallery.querySelectorAll<HTMLElement>(':scope > .room-exhibit'));
    const scenes = [
      { key: 'work', selector: '.work-scene', layers: '.work-station', property: '--work-reveal', select: setWorkStage },
      { key: 'practice', selector: '.practice-scene', layers: '.practice-layer', property: '--practice-reveal', select: setPracticeStage },
    ].map(scene => {
      const element = gallery.querySelector<HTMLElement>(scene.selector);
      return {
        ...scene,
        element,
        layers: Array.from(element?.querySelectorAll<HTMLElement>(scene.layers) ?? []),
        lastStage: 0,
        lastProgress: -1,
      };
    });
    const media = matchMedia(readingQuery);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let last = -1;

    function renderScene(scene: typeof scenes[number], progress: number, staticDisplay = false) {
      const { stage, lifts } = workSceneFrame(progress);
      if (progress !== scene.lastProgress) {
        scene.lastProgress = progress;
        scene.layers.forEach((layer, i) => layer.style.setProperty(scene.property, String(lifts[i])));
      }
      const selectedStage = staticDisplay ? 0 : stage;
      if (selectedStage !== scene.lastStage) {
        scene.lastStage = selectedStage;
        scene.select(selectedStage);
      }
    }

    function render() {
      raf = 0;
      if (media.matches) {
        gallery.style.removeProperty('transform');
        scenery.style.removeProperty('transform');
        if (last !== -1) rooms.forEach(room => { room.inert = false; room.removeAttribute('data-current'); });
        const entry = window.innerHeight * .92;
        const showStatic = reducedMotion.matches;
        // Read both scene positions before changing either scene's presentation.
        const progress = scenes.map(({ element }) => {
          if (showStatic) return 1;
          if (!element) return 0;
          const rect = element.getBoundingClientRect();
          const revealDistance = Math.min(window.innerHeight * .55, rect.height + 150);
          return Math.max(0, Math.min(1, (entry - rect.top) / revealDistance));
        });
        scenes.forEach((scene, i) => renderScene(scene, progress[i], showStatic));
        last = -1;
        return;
      }

      const distance = Math.max(1, studio.offsetHeight - stage.offsetHeight);
      const progress = Math.max(0, Math.min(1, -studio.getBoundingClientRect().top / distance));
      const frame = studioFrame(progress);
      const { position, depth } = frame;
      const index = Math.round(position);
      gallery.style.transform = `translate3d(${-position * 100 / STUDIO_ROOMS}%, 0, 0)`;
      scenery.style.transform = `translate3d(${Math.sin(depth * Math.PI) * 43}px, 0, ${depth * 430}px)`;
      indicator.style.transform = `scaleX(${progress})`;
      for (const scene of scenes) renderScene(scene, scene.key === 'work' ? frame.work : frame.practice);

      if (index !== last) {
        last = index;
        rooms.forEach((room, i) => {
          room.inert = i !== index;
          room.toggleAttribute('data-current', i === index);
        });
        setActive(index);
      }
    }

    function schedule() {
      if (!raf) raf = requestAnimationFrame(render);
    }

    function visitHash() {
      const hash = window.location.hash.slice(1);
      const index = roomHashes.findIndex(hashes => hashes.includes(hash));
      if (index >= 0) go(index, 'instant');
    }

    visitHash();
    render();
    window.addEventListener('hashchange', visitHash);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    media.addEventListener('change', schedule);
    reducedMotion.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('hashchange', visitHash);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      media.removeEventListener('change', schedule);
      reducedMotion.removeEventListener('change', schedule);
    };
  }, [go]);

  return (
    <section id="intro" ref={host} className="spatial-studio" style={{ '--studio-height': `${STUDIO_HEIGHT_SVH}svh` } as CSSProperties} aria-label="Portfolio studio">
      <div className="studio-viewport" ref={viewport}>
        <header className="studio-masthead">
          <a className="studio-brand" href="#intro" onClick={event => { event.preventDefault(); go(0); }}>
            <strong>Tạ Anh Luận</strong>
            <span>Banking · Product · Agentic AI</span>
          </a>
          <div className="studio-masthead-actions">
            <a href="#/dao-tao-ba">BA Mentoring</a>
            <ThemeToggle/>
          </div>
        </header>
        <div className="studio-camera">
          <div className="studio-scenery" aria-hidden="true">
            <div className="studio-world" ref={architecture}>
              <div className="room-floor"/>
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="room-portal" style={{ transform: `translateZ(${-240 - i * 430}px)` }}/>
              ))}
            </div>
          </div>
          <div className="studio-rail" ref={rail}>
              <article className="room-exhibit exhibit-identity" id="studio-identity">
                <div className="exhibit-copy">
                  <p className="room-label">01 / BANKING &amp; BFSI</p>
                  <h1>Building better<br/>banking products.</h1>
                  <p className="room-lede">Lead Business Analyst · Product Owner</p>
                  <p>Digital banking, payments, lending, and core banking integration. I use Agentic AI workflows to turn customer usage signals into roadmap recommendations.</p>
                  <div className="studio-actions">
                    <button type="button" onClick={() => go(1)}>Explore banking experience</button>
                    <a className="room-secondary" href={cvData.href} download={cvData.filename}>Download CV</a>
                  </div>
                </div>
                <StudioPortrait/>
              </article>
              <article className="room-exhibit" id="studio-perspective">
                <div className="exhibit-copy">
                  <p className="room-label">02 / BANKING EXPERIENCE</p>
                  <h2>Banking delivery<br/>in practice.</h2>
                  <p className="room-lede">Digital banking at Migros Bank, payments at BIC Bank, and corporate banking at ABBank.</p>
                  <p>My wider BFSI experience spans consumer finance and insurance transformation. Select a role to see what I worked on.</p>
                </div>
                <StudioCareer/>
              </article>
              <SelectedWork scrollStage={workStage}/>
              <BankingPractice scrollStage={practiceStage}/>
              <article className="room-exhibit" id="studio-conversation"><div className="exhibit-copy"><p className="room-label">05 / CONTACT</p><h2>Let’s talk<br/>Banking.</h2><p className="room-lede">Get in touch about digital banking delivery, Agentic AI for product discovery, or BA mentoring.</p><a className="room-contact" href={`mailto:${contactData.email}`}>{contactData.email}</a><a className="room-secondary" href={contactData.linkedin} target="_blank" rel="noreferrer">Connect on LinkedIn</a><a className="room-secondary" href="#/dao-tao-ba">Explore BA mentoring</a></div><div className="room-end-mark" aria-hidden="true">TAL</div></article>
          </div>
        </div>
        <footer className="studio-wayfinding">
          <span className="studio-scroll-note">Scroll to explore</span>
          <nav aria-label="Studio rooms">
            {stops.map((label, i) => (
              <button key={label} type="button" onClick={() => go(i)} aria-current={active === i ? 'step' : undefined}>
                {label}
              </button>
            ))}
          </nav>
          <span className="studio-count">{String(active + 1).padStart(2, '0')} / {String(STUDIO_ROOMS).padStart(2, '0')}</span>
        </footer>
        <div className="studio-distance" aria-hidden="true"><span ref={progressBar}/></div>
      </div>
    </section>
  );
}
