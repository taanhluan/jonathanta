import { useRef } from 'react';
import PortraitMesh from './PortraitMesh';
import './studio-portrait.css';

export default function StudioPortrait() {
  const photo = useRef<HTMLImageElement>(null);

  return (
    <figure className="studio-portrait">
      <div className="studio-portrait-stage">
        <div className="studio-portrait-back" aria-hidden="true"/>
        <div className="studio-portrait-light" aria-hidden="true"/>
        <div className="studio-portrait-plinth" aria-hidden="true"/>
        <div className="studio-portrait-photo">
          <PortraitMesh photo={photo}/>
          <img
            ref={photo}
            src={`${import.meta.env.BASE_URL}ta-anh-luan-studio-wave.webp`}
            alt="Tạ Anh Luận"
            width={840}
            height={1050}
            fetchPriority="high"
          />
        </div>
      </div>
      <figcaption>Vietnam · Global delivery</figcaption>
    </figure>
  );
}
