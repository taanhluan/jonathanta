import { useEffect, useState } from 'react';
import TrainingPage from './TrainingPage';
import Portfolio from './Portfolio';

const mentoringHash = '#/dao-tao-ba';
const metadata = {
  training: {
    title: 'BA Mentoring ngành Ngân hàng | Tạ Anh Luận',
    description: 'Đào tạo và mentoring Business Analyst ngành Ngân hàng, từ Fresher đến Senior. Thực hành nghiệp vụ, phân tích hệ thống và khám phá Agentic AI cho BA.',
  },
  portfolio: {
    title: 'Tạ Anh Luận | Banking Product Owner & Senior Business Analyst',
    description: 'Tạ Anh Luận, banking Product Owner and Senior Business Analyst. Digital banking delivery, BFSI experience, and Agentic AI workflows for product strategy.',
  },
};

export default function App() {
  const [training, setTraining] = useState(() => window.location.hash.startsWith(mentoringHash));

  useEffect(() => {
    const update = () => setTraining(window.location.hash.startsWith(mentoringHash));
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    const page = training ? metadata.training : metadata.portfolio;
    document.documentElement.lang = training ? 'vi' : 'en';
    document.querySelector('meta[name="description"]')?.setAttribute('content', page.description);
    document.title = page.title;
    if (training) window.scrollTo(0, 0);
    else if (window.location.hash === '#intro') {
      const frame = requestAnimationFrame(() => document.getElementById('intro')?.scrollIntoView());
      return () => cancelAnimationFrame(frame);
    }
  }, [training]);

  return training ? <TrainingPage/> : <Portfolio/>;
}
