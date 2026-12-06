import { TECHNIQUE_ENCYCLOPEDIA } from "@/lib/encyclopedia";

export interface TechniqueGuide {
  whatIsIt: string;
  principle: string;
  howToRead: string;
  beginnerTip: string;
}

export interface MetricMeta {
  label: string;
  hint: string;
  unit?: "krw" | "pct" | "x" | "num" | "bool";
}

export interface GlossaryItem {
  term: string;
  aka?: string;
  category: "기초" | "추세" | "모멘텀" | "거래량·변동성";
  shortDesc: string;
  example: string;
}

export const TECHNIQUE_GUIDES: Record<string, TechniqueGuide> = Object.fromEntries(
  TECHNIQUE_ENCYCLOPEDIA.map((entry) => [
    entry.id,
    {
      whatIsIt: entry.whatIsIt,
      principle: entry.principle,
      howToRead: entry.howToRead,
      beginnerTip: entry.beginnerTip,
    },
  ])
);

export const METRIC_META: Record<string, MetricMeta> = {
  sma5: { label: "5봉 평균가(단기)", hint: "최근 5개 봉 평균 가격", unit: "krw" },
  sma20: { label: "20봉 평균가(한달)", hint: "단기 추세 기준선", unit: "krw" },
  sma60: { label: "60봉 평균가(분기)", hint: "중기 수급 기준선", unit: "krw" },
  sma120: { label: "120봉 평균가(반기)", hint: "장기 추세 기준선", unit: "krw" },
  disp20_pct: {
    label: "20봉선 거리(이격도)",
    hint: "0% 근처면 평균가 수준, +15% 이상이면 단기 과열 구간",
    unit: "pct",
  },
  alignment: { label: "이평선 배열", hint: "정배열일수록 상방 기술적 강도가 높음" },
  recent_golden_cross: {
    label: "최근 골든크로스",
    hint: "단기선이 중기선을 최근 5봉 내 상향 교차했는지 여부",
    unit: "bool",
  },
  recent_dead_cross: {
    label: "최근 데드크로스",
    hint: "단기선이 중기선을 최근 5봉 내 하향 교차했는지 여부",
    unit: "bool",
  },
  macd: { label: "MACD 값", hint: "0보다 크고 시그널선 위면 상방 강도 우위", unit: "num" },
  signal: { label: "시그널선", hint: "MACD의 이동평균 기준선", unit: "num" },
  histogram: { label: "MACD 막대", hint: "0 위에서 커질수록 추세 가속", unit: "num" },
  tenkan: { label: "전환선(9봉)", hint: "단기 균형 가격", unit: "krw" },
  kijun: { label: "기준선(26봉)", hint: "중기 균형 가격(전환선>기준선이면 호전)", unit: "krw" },
  cloud_top: { label: "구름대 상단", hint: "상단 통과 시 저항 부담 완화", unit: "krw" },
  cloud_bottom: { label: "구름대 하단", hint: "하단 이탈 시 약세 전환 구간", unit: "krw" },
  cloud_position: { label: "구름대 위치", hint: "구름대 위가 기술적으로 가장 안정적" },
  adx: { label: "추세 강도(ADX)", hint: "25 이상이면 강한 추세장, 20 미만은 횡보장", unit: "num" },
  plus_di: { label: "상승 힘(+DI)", hint: "-DI보다 크면 상방 방향 우위", unit: "num" },
  minus_di: { label: "하락 힘(-DI)", hint: "+DI보다 크면 하방 방향 우위", unit: "num" },
  sar_price: { label: "SAR 반전 기준가", hint: "이 가격을 교차하면 추세 방향 전환", unit: "krw" },
  uptrend: { label: "상방 추세 여부", hint: "현재 지표 기준 상방 편인지 여부", unit: "bool" },
  supertrend_line: { label: "수퍼트렌드 선", hint: "선 위면 지지 구간, 아래면 저항 구간", unit: "krw" },
  aroon_up: { label: "상승 신선도(Up)", hint: "100에 가까울수록 최근 고점 갱신", unit: "num" },
  aroon_down: { label: "하락 신선도(Down)", hint: "100에 가까울수록 최근 저점 갱신", unit: "num" },
  oscillator: { label: "아룬 차이", hint: "+면 상방 추세 우위, -면 하방 우위", unit: "num" },
  rsi14: { label: "RSI(14)", hint: "30↓ 과매도 · 50↑ 상방우위 · 70↑ 과매수", unit: "num" },
  zone: { label: "현재 구간", hint: "RSI 온도 상태" },
  k: { label: "%K선(빠른선)", hint: "%D선 위에서 오르면 단기 상방 모멘텀", unit: "num" },
  d: { label: "%D선(기준선)", hint: "%K선의 평균 기준선", unit: "num" },
  cci20: { label: "CCI(20)", hint: "+100↑ 강세 추세 · -100↓ 약세 구간", unit: "num" },
  williams_r: { label: "윌리엄스 %R", hint: "-20↑ 과매수권 · -80↓ 과매도권", unit: "num" },
  roc12_pct: { label: "12봉 변화율(ROC)", hint: "12봉 전 대비 가격 변화 속도", unit: "pct" },
  divergence_type: { label: "다이버전스", hint: "bullish=상방 괴리, bearish=하방 괴리" },
  upper: { label: "밴드 상단", hint: "상단 변동성 경계선", unit: "krw" },
  middle: { label: "밴드 중심(20봉선)", hint: "추세의 허리 기준선", unit: "krw" },
  lower: { label: "밴드 하단", hint: "하단 변동성 경계선", unit: "krw" },
  percent_b: { label: "밴드 내 위치(%B)", hint: "0=하단, 0.5=중심, 1.0=상단", unit: "num" },
  bandwidth_pct_rank: { label: "밴드 폭 순위(%)", hint: "25 이하면 변동성 수축(스퀴즈) 상태", unit: "num" },
  atr14: { label: "평균 변동폭(원)", hint: "봉 1개당 평균 위아래 진폭", unit: "krw" },
  atr_pct: { label: "변동성 비율", hint: "1~3% 안정적, 6% 이상이면 고변동 구간", unit: "pct" },
  atr_ratio_vs_20: { label: "평소 대비 변동성", hint: "1.0배가 평소, 1.5배 이상이면 변동 확대", unit: "x" },
  kc_upper: { label: "켈트너 상단", hint: "돌파 시 상방 변동성 확장", unit: "krw" },
  kc_mid: { label: "켈트너 중심", hint: "중심 추세선", unit: "krw" },
  kc_lower: { label: "켈트너 하단", hint: "이탈 시 하방 변동성 확장", unit: "krw" },
  ttm_squeeze: { label: "TTM 스퀴즈", hint: "예=변동성 압축 상태", unit: "bool" },
  obv_above_ma20: { label: "OBV 평균선 위", hint: "예=거래량 누적 흐름이 평균 이상", unit: "bool" },
  vol_ratio: { label: "평소 대비 거래량", hint: "1.0배가 20봉 평균, 1.5배↑ 거래 집중", unit: "x" },
  vwap20: { label: "평균 체결단가(VWAP)", hint: "최근 20봉 거래량 가중 평균가", unit: "krw" },
  diff_pct: { label: "평균단가 대비 위치", hint: "+면 평균 체결단가 상회 상태", unit: "pct" },
  mfi14: { label: "자금흐름(MFI)", hint: "50↑ 유입 우위 · 80↑ 과열 · 20↓ 침체", unit: "num" },
  market_20_pct: { label: "시장 지수 20봉 변동률", hint: "코스피/코스닥 전체의 최근 흐름", unit: "pct" },
  relative_strength_pct: { label: "시장 대비 상대강도", hint: "+면 시장 지수 대비 강세", unit: "pct" },
  mcclellan_osc: { label: "맥클렐런 지수", hint: "0 이상이면 시장 전반 상승 종목 우위", unit: "num" },
  adl_uptrend: { label: "등락주선 상승", hint: "예=시장 전체 등락주선 우상향", unit: "bool" },
  dow_structure: { label: "다우 파동 구조", hint: "고점·저점 계단 방향" },
  last_swing_high: { label: "직전 주요 고점", hint: "상방 돌파 기준 고점", unit: "krw" },
  last_swing_low: { label: "직전 주요 저점", hint: "하방 이탈 기준 저점", unit: "krw" },
  wave_estimate: { label: "파동 추정 상태", hint: "ZigZag 기반 규칙 추정치(참고용)" },
  pivot_count: { label: "탐지된 변곡점 수", hint: "구조 분석에 쓰인 주요 고·저점 개수", unit: "num" },
  wyckoff_phase: { label: "와이코프 국면", hint: "축적 → 상승 → 분산 → 하락" },
  box_high: { label: "박스권 상단", hint: "상방 돌파 기준선", unit: "krw" },
  box_low: { label: "박스권 하단", hint: "하방 이탈 기준선", unit: "krw" },
  fib_high: { label: "피보나치 기준 고점", hint: "최근 구간 최고가", unit: "krw" },
  fib_low: { label: "피보나치 기준 저점", hint: "최근 구간 최저가", unit: "krw" },
  fib_382: { label: "38.2% 되돌림선", hint: "강세장 1차 조정 지지 기준", unit: "krw" },
  fib_500: { label: "50.0% 되돌림선", hint: "고점~저점의 절반 가격", unit: "krw" },
  fib_618: { label: "61.8% 황금 지지선", hint: "주요 되돌림 지지 기준선", unit: "krw" },
  retracement_pct: { label: "고점 대비 되돌림률", hint: "38~50% 이내면 얕은 조정 구간", unit: "pct" },
  gann_1x1_ref: { label: "갠 1x1 균형선", hint: "시간 대비 균형 참고선", unit: "krw" },
  bars_from_low: { label: "저점 이후 경과 봉수", hint: "최근 저점으로부터 지난 기간", unit: "num" },
  time_cycle_window: { label: "시간 전환 주기 근접", hint: "변곡 주기와 근접 여부", unit: "bool" },
  nearest_support: { label: "가까운 지지선", hint: "과거 하방 지지가 확인된 가격대", unit: "krw" },
  nearest_resistance: { label: "가까운 저항선", hint: "과거 상방 저항이 형성된 가격대", unit: "krw" },
  trendline_slope_pct: { label: "추세선 기울기(봉당)", hint: "+면 우상향, -면 우하향", unit: "pct" },
  poc_price: { label: "최대 매물대(POC)", hint: "가장 거래량이 많이 몰린 핵심 가격대", unit: "krw" },
  value_area_high: { label: "매물대 상단(VAH)", hint: "거래량 70% 집중 구간의 상단 경계", unit: "krw" },
  value_area_low: { label: "매물대 하단(VAL)", hint: "거래량 70% 집중 구간의 하단 경계", unit: "krw" },
  detected: { label: "패턴 감지 여부", hint: "최근 봉에서 실제 출현했는지 여부", unit: "bool" },
  pattern: { label: "감지된 패턴명", hint: "포착된 패턴 유형" },
  date: { label: "패턴 출현일", hint: "해당 패턴이 완성된 봉 날짜" },
  neckline: { label: "목선(Neckline)", hint: "돌파·이탈 기준이 되는 핵심 경계선", unit: "krw" },
  head: { label: "머리(최고점)", hint: "헤드앤숄더 가운데 봉우리 가격", unit: "krw" },
  head_low: { label: "머리(최저점)", hint: "역헤드앤숄더 가장 깊은 바닥 가격", unit: "krw" },
  peak1: { label: "첫 번째 고점", hint: "쌍봉 1차 저항 가격", unit: "krw" },
  peak2: { label: "두 번째 고점", hint: "쌍봉 2차 저항 가격", unit: "krw" },
  bottom1: { label: "첫 번째 바닥", hint: "쌍바닥 1차 지지 가격", unit: "krw" },
  bottom2: { label: "두 번째 바닥", hint: "쌍바닥 2차 지지 가격", unit: "krw" },
  support_zone: { label: "3중 바닥 가격대", hint: "세 번 지지가 확인된 바닥선", unit: "krw" },
  resistance_zone: { label: "3중 천장 가격대", hint: "세 번 저항이 확인된 천장선", unit: "krw" },
  r_squared: { label: "U자 곡선 적합도", hint: "1.0에 가까울수록 완만한 U자 형태", unit: "num" },
  left_rim: { label: "컵 왼쪽 고점", hint: "원형 바닥 패턴 돌파 기준가", unit: "krw" },
  pattern_type: { label: "세부 패턴 유형", hint: "상방/하방 세부 구분" },
  drop_pct: { label: "단기 급락폭", hint: "V자 반전 직전 하락률", unit: "pct" },
  rebound_pct: { label: "반등 회복률", hint: "바닥 대비 회복 폭", unit: "pct" },
  surge_pct: { label: "단기 급등폭", hint: "역V자 직전 상승률", unit: "pct" },
  gap_support: { label: "상승 갭 지지선", hint: "섬꼴 반전 갭 하단선", unit: "krw" },
  gap_resistance: { label: "하락 갭 저항선", hint: "하락 갭 상단 경계선", unit: "krw" },
  upper_line: { label: "상단 추세선", hint: "상방 경계 추세선 가격", unit: "krw" },
  lower_line: { label: "하단 추세선", hint: "하방 경계 추세선 가격", unit: "krw" },
  flat_resistance: { label: "수평 저항선", hint: "상승 삼각형 수평 상단선", unit: "krw" },
  rising_support: { label: "상승 지지선", hint: "저점이 올라오는 추세선", unit: "krw" },
  falling_resistance: { label: "하락 저항선", hint: "고점이 내려오는 추세선", unit: "krw" },
  flat_support: { label: "수평 지지선", hint: "하락 삼각형 수평 하단선", unit: "krw" },
  pole_return_pct: { label: "깃대 변동률", hint: "깃발형·페넌트형 직전 급변폭", unit: "pct" },
  flag_high: { label: "깃발 상단", hint: "깃발형 상방 경계 가격", unit: "krw" },
  cup_depth_pct: { label: "컵 깊이", hint: "고점 대비 12~40% 조정이 일반적", unit: "pct" },
  pivot_buy: { label: "돌파 기준가(피봇)", hint: "컵앤핸들 상방 경계 가격", unit: "krw" },
  handle_low: { label: "손잡이 하단", hint: "손잡이 구간 저점 기준선", unit: "krw" },
  state: { label: "진행 상태", hint: "형성 중인지 경계 돌파인지 구분" },
};

export function formatMetricValue(key: string, val: unknown): string {
  if (val === null || val === undefined) return "-";
  const meta = METRIC_META[key];
  if (meta?.unit === "bool") return val ? "예 (해당)" : "아니오";
  if (typeof val === "number") {
    if (meta?.unit === "krw") return `${Math.round(val).toLocaleString("ko-KR")}원`;
    if (meta?.unit === "pct") return `${val > 0 ? "+" : ""}${val.toFixed(2)}%`;
    if (meta?.unit === "x") return `${val.toFixed(2)}배`;
    return Number.isInteger(val) ? String(val) : val.toFixed(2);
  }
  if (key === "divergence_type") {
    const map: Record<string, string> = {
      bullish: "강세(상방 괴리)",
      bearish: "약세(하방 괴리)",
      none: "특이사항 없음",
    };
    return map[String(val)] || String(val);
  }
  return String(val);
}

export const CHART_GLOSSARY: GlossaryItem[] = [
  {
    term: "일봉 · 주봉 · 월봉",
    category: "기초",
    shortDesc: "캔들(막대) 1개가 나타내는 기간이에요.",
    example: "예) 일봉은 하루치, 주봉은 1주일치, 월봉은 한 달치 주가 움직임을 막대 1개로 보여줍니다. 처음에는 일봉과 주봉을 함께 비교해 보세요.",
  },
  {
    term: "단기 · 중기 · 장기 차트 점수",
    category: "기초",
    shortDesc: "보는 기간에 따라 50종 공식 중 비중을 다르게 두는 계산 방식이에요.",
    example: "예) 단기(며칠~2주)는 거래량·단기 온도계 비중을, 중기(2주~2달)는 패턴·추세 전환 비중을, 장기(수개월+)는 큰 평균선 비중을 높여서 계산합니다.",
  },
  {
    term: "이동평균선 (이평선)",
    aka: "SMA / EMA",
    category: "추세",
    shortDesc: "일정 기간 동안의 주가 평균을 연결한 기준선이에요.",
    example: "20일선(약 한 달 평균 가격) 위에 주가가 있으면 단기 평균 단가를 상회하는 상방 우위 구간으로 해석합니다.",
  },
  {
    term: "정배열 · 역배열",
    category: "추세",
    shortDesc: "짧은 평균선·중간 평균선·긴 평균선이 위에서부터 예쁘게 순서대로 놓인 상태예요.",
    example: "예) 5일선(55,000원) > 20일선(52,000원) > 60일선(49,000원) 순서면 '정배열(상승 흐름)'이고, 정반대면 '역배열(하락 흐름)'이라고 부릅니다.",
  },
  {
    term: "골든크로스 · 데드크로스",
    category: "추세",
    shortDesc: "짧은 평균선이 긴 평균선을 교차해 지나가는 현상이에요.",
    example: "5일선이 20일선을 위로 교차하면 골든크로스(상방 전환 신호), 아래로 교차하면 데드크로스(하방 전환 신호)입니다.",
  },
  {
    term: "지지선 · 저항선",
    category: "추세",
    shortDesc: "과거 주가가 하락을 멈추고 버틴 가격대(지지)와, 상승이 막혔던 가격대(저항)예요.",
    example: "직전 고점이나 60일선 부근은 저항선이 되기 쉽고, 이를 통과해 안착하면 지지선으로 성격이 바뀌기도 합니다.",
  },
  {
    term: "이격도",
    category: "모멘텀",
    shortDesc: "주가가 이동평균선에서 몇 %나 떨어져 있는지 보여주는 거리예요.",
    example: "평균선에서 +15~20% 이상 크게 벌어지면 단기 과열로 인해 평균선 쪽으로 되돌림이 나올 수 있는 구간으로 봅니다.",
  },
  {
    term: "과매수 · 과매도",
    category: "모멘텀",
    shortDesc: "단기간에 급등해 지표가 높은 상태(과매수) 또는 급락해 낮은 상태(과매도)예요.",
    example: "RSI 70 이상이면 과매수 구간, 30 이하면 과매도 구간으로 분류하며 지표의 극단 치우침 정도를 나타냅니다.",
  },
  {
    term: "다이버전스 (괴리)",
    category: "모멘텀",
    shortDesc: "주가 방향과 보조지표의 힘 방향이 반대로 움직이는 현상이에요.",
    example: "주가는 전저점보다 내려갔는데 RSI 저점이 높아지면 하방 압력이 약화되는 강세 다이버전스로 해석합니다.",
  },
  {
    term: "볼린저 밴드 · 스퀴즈",
    category: "거래량·변동성",
    shortDesc: "주가가 움직이는 표준편차 범위를 위아래 선으로 표시한 지표예요.",
    example: "밴드 폭이 아주 좁아지는 현상을 '스퀴즈'라 하며, 변동성이 응축된 상태임을 보여줍니다.",
  },
  {
    term: "거래량 · 매집(OBV)",
    category: "거래량·변동성",
    shortDesc: "해당 기간 주식이 몇 주 거래되었는지와 누적 거래량 흐름을 보여줘요.",
    example: "거래량 없이 움직인 것보다 평균 대비 1.5~2배 이상 거래량이 동반된 방향 전환을 기술적으로 더 중요하게 봅니다.",
  },
  {
    term: "피보나치 되돌림",
    category: "추세",
    shortDesc: "황금비율(38.2%, 50%, 61.8%)을 이용해 주가 조정 시 주요 지지·저항 기준선을 가늠해요.",
    example: "최근 상승폭의 38.2%선 이내에서만 조정을 받고 버티면 상방 강도가 유지되는 것으로 해석합니다.",
  },
  {
    term: "매물대 · POC",
    aka: "Volume Profile",
    category: "거래량·변동성",
    shortDesc: "어느 가격대에서 거래가 가장 많이 몰렸는지 보여주며, 최대 거래 가격대를 POC라고 해요.",
    example: "주가가 POC 위에 있으면 아래 매물대가 지지 기반으로, 아래에 있으면 위쪽 매물대가 저항 벽으로 작용하기 쉽습니다.",
  },
];
