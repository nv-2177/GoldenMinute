import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Ambulance, Languages, MapPin, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import type { Incident } from '../types';

type Lang = 'en' | 'ta' | 'hi';

const COPY: Record<
  Lang,
  {
    title: string;
    etaLabel: string;
    stepsTitle: string;
    steps: string[];
  }
> = {
  en: {
    title: 'Bystander First-Aid Guide',
    etaLabel: 'Ambulance ETA',
    stepsTitle: 'While you wait for the ambulance',
    steps: [
      'Ensure the scene is safe. Turn on hazard lights and place a warning triangle if available.',
      'Do not move the injured person unless there is immediate fire or traffic danger.',
      'If the victim is unconscious but breathing, keep their airway clear without twisting the neck.',
      'Apply firm, gentle pressure with a clean cloth to any heavy bleeding.',
      'Keep the victim calm and warm until paramedics arrive.',
    ],
  },
  ta: {
    title: 'உதவியாளர் முதலுதவி வழிகாட்டி',
    etaLabel: 'ஆம்புலன்ஸ் வருகை நேரம்',
    stepsTitle: 'ஆம்புலன்ஸ் வரும் வரை செய்ய வேண்டியவை',
    steps: [
      'விபத்து நடந்த இடம் பாதுகாப்பாக உள்ளதா என்பதை உறுதிப்படுத்தவும்.',
      'தீ அல்லது போக்குவரத்து ஆபத்து இல்லையெனில் காயமடைந்தவரை நகர்த்த வேண்டாம்.',
      'காயமடைந்தவர் சுயநினைவின்றி இருந்தால், கழுத்தை திருப்பாமல் மூச்சுக்குழாயை தெளிவாக வைத்திருக்கவும்.',
      'அதிக இரத்தப்போக்கு இருந்தால் சுத்தமான துணியால் மெதுவாக அழுத்தம் கொடுக்கவும்.',
      'மருத்துவக் குழு வரும் வரை அவர்களை அமைதியாகவும் கதகதப்பாகவும் வைத்திருக்கவும்.',
    ],
  },
  hi: {
    title: 'प्राथमिक सहायता मार्गदर्शिका',
    etaLabel: 'एम्बुलेंस पहुंचने का समय',
    stepsTitle: 'एम्बुलेंस आने तक क्या करें',
    steps: [
      'सुनिश्चित करें कि घटनास्थल सुरक्षित है। वाहनों की हैज़र्ड लाइट चालू करें।',
      'जब तक आग या ट्रैफिक का तत्काल खतरा न हो, घायल व्यक्ति को न हिलाएं।',
      'यदि घायल बेहोश है लेकिन सांस ले रहा है, तो गर्दन मोड़े बिना सांस की नली खुली रखें।',
      'तेज़ रक्तस्राव होने पर साफ कपड़े से हल्का और स्थिर दबाव डालें।',
      'पैरामेडिक्स के आने तक घायल को शांत और गर्म रखें।',
    ],
  },
};

export function BystanderPage() {
  const { id } = useParams<{ id: string }>();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [lang, setLang] = useState<Lang>('en');

  useEffect(() => {
    if (!id) return;
    api.getIncident(id).then(setIncident).catch(() => setIncident(null));
  }, [id]);

  const t = COPY[lang];

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E2DA] pb-4">
          <h1 className="font-display text-xl font-bold text-[#2B3340]">
            {t.title}
          </h1>
          <div className="flex items-center gap-1 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] p-1 text-xs">
            <Languages className="mx-1.5 h-3.5 w-3.5 text-[#5B6575]" />
            {(['en', 'ta', 'hi'] as Lang[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`rounded-md px-2.5 py-1 font-medium uppercase ${
                  lang === code
                    ? 'bg-[#3E7C78] text-white'
                    : 'text-[#5B6575] hover:text-[#2B3340]'
                }`}
              >
                {code === 'en' ? 'EN' : code === 'ta' ? 'தமிழ்' : 'हिन्दी'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#5B6575]">
              <MapPin className="h-3.5 w-3.5 text-[#3E7C78]" />
              Location
            </div>
            <p className="mt-1 text-sm font-semibold text-[#2B3340]">
              {incident ? `${incident.location_name} (${incident.highway_km})` : 'NH-48 Tamil Nadu'}
            </p>
          </div>
          <div className="rounded-xl border border-[#C6DEC9] bg-[#DCEBE0] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[#244E3D]">
              <Ambulance className="h-3.5 w-3.5" />
              {t.etaLabel}
            </div>
            <p className="mt-1 text-sm font-bold text-[#2B3340]">
              {incident?.eta_minutes ? `${incident.eta_minutes} minutes` : 'En route'}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#2B3340]">
            <ShieldCheck className="h-4 w-4 text-[#3E7C78]" />
            {t.stepsTitle}
          </h2>
          <ol className="mt-3 space-y-2.5">
            {t.steps.map((step, i) => (
              <li
                key={i}
                className="flex gap-3 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-sm text-[#2B3340]"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#DCEBE0] text-xs font-bold text-[#244E3D]">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
