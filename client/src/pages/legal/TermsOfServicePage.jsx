import { useEffect, useState } from 'react';
import LegalLayout from '../../components/legal/LegalLayout';
import { SITE } from '../../config/site';
import termsDoc from '../../content/legal/terms';
import { fetchServices } from '../../services/api';

export default function TermsOfServicePage() {
  const [servicesList, setServicesList] = useState([]);

  useEffect(() => {
    let active = true;
    fetchServices({ limit: 20 })
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          setServicesList(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const enrichedDoc = {
    ...termsDoc,
    sections: termsDoc.sections.map((sec) => {
      if (sec.id !== 'our-services' || servicesList.length === 0) return sec;
      return {
        ...sec,
        body: [
          `${SITE.brand} offers ${servicesList.length} specialized services and fixed INR packages:`,
          { list: servicesList.map((srv) => `${srv.title} — ${srv.description}`) },
          ...sec.body.slice(1),
        ],
      };
    }),
  };

  return <LegalLayout doc={enrichedDoc} />;
}
