export interface MascotMood {
  src: string;
  alt: string;
  moodLabel: string;
  cardClass: string;
  ringClass: string;
  badgeClass: string;
}

export function getMascotForScore(score: number): MascotMood {
  if (score >= 70) {
    return {
      src: "/silvercow-bullish.jpg",
      alt: "신나고 밝은 표정의 실버카우",
      moodLabel: "맑음 · 긍정 신호 많음",
      cardClass:
        "bg-gradient-to-br from-rose-50 via-amber-50 to-orange-50 border-rose-200",
      ringClass: "ring-rose-300",
      badgeClass: "bg-rose-100 text-rose-700 border-rose-200",
    };
  }
  if (score >= 55) {
    return {
      src: "/silvercow-mascot.jpg",
      alt: "미소 짓는 실버카우",
      moodLabel: "화창 · 긍정 우세",
      cardClass:
        "bg-gradient-to-br from-amber-50 via-yellow-50/70 to-white border-amber-200",
      ringClass: "ring-amber-300",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  if (score >= 42) {
    return {
      src: "/silvercow-neutral.jpg",
      alt: "고민하며 지켜보는 실버카우",
      moodLabel: "구름 조금 · 오르내림 팽팽",
      cardClass: "bg-gradient-to-br from-slate-50 to-slate-100/80 border-slate-200",
      ringClass: "ring-slate-300",
      badgeClass: "bg-slate-200/80 text-slate-700 border-slate-300",
    };
  }
  return {
    src: "/silvercow-bearish.jpg",
    alt: "걱정스러운 표정의 실버카우",
    moodLabel: "흐림 · 주의 신호 많음",
    cardClass: "bg-gradient-to-br from-sky-50 via-slate-50 to-blue-50 border-sky-200",
    ringClass: "ring-sky-300",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
  };
}
