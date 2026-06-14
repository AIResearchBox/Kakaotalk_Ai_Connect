const scriptName = "clyb";





/* ════════════════════════════════════════════

   1. 유틸리티 함수

════════════════════════════════════════════ */





// 숫자 천단위 콤마

function numFmt(n) {

  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

}





// 등락률 포맷 (+/-%)

function rateFmt(r) {

  return (r >= 0 ? "+" : "") + Number(r).toFixed(2) + "%";

}





// 업비트 소수점 처리: 정수 3자리 초과 시 소수 버림, 이하면 4자리까지(끝 00 제거)

function decFmt(ori) {

  var s = String(ori).trim();

  if (s.indexOf(".") === -1) return numFmt(s);

  var ip = s.split(".")[0];

  var dp = s.split(".")[1].slice(0, 4);

  if (dp === "0000" || ip.length > 2) return numFmt(ip);

  if (dp.slice(-2) === "00") dp = dp.slice(0, -2);

  return numFmt(ip) + "." + dp;

}





// 한국어 단위 변환

function numberToKorean(n) {

  var units = ["", "만", "억", "조", "경"], r = "";

  for (var i = 0; i < units.length; i++) {

    var p = Math.floor((n % Math.pow(10000, i + 1)) / Math.pow(10000, i));

    if (p > 0) r = numFmt(p) + units[i] + r;

  }

  return r;

}





// Yahoo Finance 공통 파서

function fetchYahoo(sym) {

  var raw  = Utils.getWebText("https://query2.finance.yahoo.com/v8/finance/chart/" + sym + "?region=US&lang=en-US");

  var cur  = parseFloat(raw.split("regularMarketPrice")[1].split(",")[0].split('"')[1].split(":")[1]);

  var prev = parseFloat(raw.split("previousClose")[1].split(",")[0].split('"')[1].split(":")[1]);

  return { cur: cur, rate: (cur - prev) / prev * 100 };

}





// 네이버 USD/KRW 환율 숫자 반환 (내부 공용)

function getUsdKrw() {

  try {

    var d = Utils.getWebText("https://m.search.naver.com/p/csearch/content/qapirender.nhn?key=calculator&pkid=141&q=%ED%99%98%EC%9C%A8&where=m&u1=keb&u6=standardUnit&u7=0&u3=USD&u4=KRW&u8=down&u2=1");

    var rate = parseFloat(d.split("},")[1].split("subValue")[1].split("currencyUnit")[0].split(":")[1].split("원")[0].replace(/,/g, ""));

    if (!isNaN(rate) && rate > 0) return rate;

  } catch (e) {}

  var d2 = Utils.getWebText("https://open.er-api.com/v6/latest/USD");

  return parseFloat(d2.split('"KRW":')[1].split(",")[0].split("}")[0]);

}





// 업비트 응답 세그먼트 → 등락률 문자열 (내부 헬퍼)

function _pRate(seg) {

  var sr = parseFloat(seg.split("signed_change_rate")[1].split(":")[1].split(",")[0]);

  var cr = parseFloat(seg.split("change_rate")[1].split(":")[1].split(",")[0]);

  return (sr >= 0 ? "+" : "-") + (cr * 100).toFixed(2) + "%";

}





// 업비트 응답 세그먼트 → 현재가 문자열 (내부 헬퍼)

function _pPrice(seg) {

  return decFmt(seg.split("trade_price")[1].split(":")[1].split(",")[0]);

}





/* ════════════════════════════════════════════

   2. 데이터 배열

════════════════════════════════════════════ */





const rollet = [

  "기회는 준비된 자에게 옵니다.",

  "기대하지 않은 순간에 행운이 찾아옵니다.",

  "웃음이 복을 부릅니다.",

  "오늘의 선택이 미래를 만듭니다.",

  "지금이 바로 그 순간입니다.",

  "행동이 말보다 큰 힘을 가집니다.",

  "좋은 인연이 생길 것입니다.",

  "작은 성취가 큰 성공으로 이어집니다.",

  "당신은 모든 것을 이룰 수 있습니다.",

  "행운이 곧 찾아옵니다.",

  "새로운 기회가 다가옵니다.",

  "좋은 소식이 곧 들릴 것입니다.",

  "모든 일이 잘 풀릴 것입니다.",

  "뜻밖의 선물이 기다리고 있습니다.",

  "당신의 노력이 빛을 발할 것입니다.",

  "사랑이 곧 찾아옵니다.",

  "긍정적인 변화가 있을 것입니다.",

  "꿈이 이루어질 것입니다.",

  "작은 변화가 큰 기적을 만듭니다.",

  "즐거운 일이 생길 것입니다.",

  "행복한 하루가 될 것입니다.",

  "당신은 특별한 사람입니다.",

  "오늘은 당신의 날입니다.",

  "노력은 결코 배신하지 않습니다.",

  "긍정적인 마음이 당신을 이끌 것입니다.",

  "지금 시작해도 늦지 않았습니다.",

  "새로운 도전이 성공을 가져올 것입니다.",

  "행복은 당신 곁에 있습니다.",

  "한 걸음씩 나아가면 목표에 도달합니다.",

  "믿음이 당신을 성장시킵니다.",

  "마음속 평화를 찾을 수 있습니다.",

  "오늘의 작은 결정이 큰 변화를 만듭니다.",

  "지혜는 경험에서 나옵니다.",

  "당신의 가능성은 무한합니다.",

  "멋진 일이 곧 펼쳐집니다.",

  "극락", "떡상",

  "오늘은 롱", "오늘은 숏", "용의 기운", "자중하라", "뭐든 잘된다.",

  "오늘은 한방", "서쪽의 귀인이", "동쪽의 귀인이",

  "새로운 인연이 당신을 기다립니다.",

  "기쁨이 당신의 하루를 가득 채울 것입니다.",

  "작은 친절이 큰 기쁨을 가져옵니다.",

  "오늘의 기회는 내일의 성공을 만듭니다.",

  "당신의 긍정적인 에너지가 모두를 밝힙니다.",

  "성공은 멀리 있지 않습니다.",

  "끈기가 당신을 승리로 이끌 것입니다.",

  "용기가 큰 변화를 가져옵니다.",

  "당신은 강한 사람입니다.",

  "웃음이 가득한 하루가 될 것입니다.",

  "사랑과 행복이 곧 당신을 찾을 것입니다.",

  "새로운 시작이 다가오고 있습니다.",

  "작은 도전이 큰 성장을 가져올 것입니다.",

  "당신의 꿈이 곧 현실이 될 것입니다.",

  "순간을 소중히 하세요, 그 순간이 모든 것을 바꿀 수 있습니다.",

  "당신의 열정이 사람들에게 영감을 줍니다.",

  "고요한 마음이 답을 찾습니다.",

  "모든 일이 자연스럽게 풀릴 것입니다.",

  "당신의 결단력이 성공을 가져옵니다.",

  "당신은 더 큰 일을 해낼 것입니다.",

  "시간이 당신 편입니다.",

  "오늘의 선택이 내일을 만듭니다.",

  "변화를 두려워하지 마세요.",

  "새로운 모험이 기다리고 있습니다.",

  "지금 시작하면 반드시 성공할 것입니다.",

  "작은 예방이 큰 문제를 막습니다.",

  "미리 준비하는 자가 더 큰 안전을 누립니다.",

  "위험은 예방으로 사라집니다.",

  "미리 하는 관심이 당신을 보호합니다.",

  "예방은 최고의 치료입니다.",

  "작은 주의가 큰 불행을 막습니다.",

  "오늘의 예방이 내일의 안전을 보장합니다.",

  "안전은 습관에서 시작됩니다.",

  "미리 대비하면 걱정할 일이 없습니다.",

  "건강을 지키는 첫 걸음은 예방입니다.",

  "사소한 주의가 큰 재앙을 막습니다.",

  "예방은 후회보다 빠릅니다.",

  "작은 준비가 큰 위험을 피하게 합니다.",

  "예방은 미래를 위한 선물입니다.",

  "안전을 지키는 가장 좋은 방법은 예방입니다.",

  "조금 더 신경 쓰는 것이 큰 차이를 만듭니다.",

  "정기적인 점검이 당신을 보호합니다.",

  "항상 미리 준비하는 것이 더 현명합니다.",

  "지혜로운 새는 먹이를 신중히 고르듯, 신중한 투자는 손실을 막아줄 거예요.",

  "고요한 물결 아래 큰 물고기가 숨어있듯, 숨겨진 투자 기회를 발견할 수 있어요.",

  "여러 개의 화살이 한 개의 화살보다 강하듯, 분산 투자는 위험을 줄여줄 거예요.",

  "천 리 길도 한 걸음부터 시작되듯, 작은 투자 습관이 큰 자산을 만들 거예요.",

  "때로는 멈춤이 다음 도약을 위한 준비가 되듯, 관망하는 것도 투자 전략이에요.",

  "오래된 항아리 속 보물처럼, 장기 투자는 시간을 담아 가치를 더할 거예요.",

  "밝은 달이 길을 비추듯, 긍정적인 마음은 투자 성공의 길을 열어줄 거예요.",

  "신중한 저울처럼, 위험과 수익의 균형을 맞추는 것이 중요해요.",

  "숲 속의 길처럼, 투자는 예측 불가능하지만, 꾸준함이 답을 찾아줄 거예요.",

  "흐르는 강물처럼, 변화에 유연하게 대처하는 투자자가 성공할 거예요.",

  "굳건한 바위처럼, 흔들리지 않는 믿음이 투자 결실을 맺게 할 거예요.",

  "잘 벼려진 칼날처럼, 날카로운 분석력이 현명한 투자를 이끌 거예요.",

  "밤하늘의 별처럼, 무수히 많은 투자 기회 속에서 당신의 별을 찾으세요.",

  "정성껏 가꾼 밭처럼, 노력하는 만큼 투자는 풍성한 수확을 안겨줄 거예요.",

  "나침반처럼, 투자 목표를 명확히 설정하면 길을 잃지 않을 거예요.",

  "조용한 바람이 풍선을 움직이듯, 작은 정보가 큰 변화를 가져올 수 있어요.",

  "함께 걷는 길은 멀리 갈 수 있듯, 투자 동료와의 정보 교환은 도움이 될 거예요.",

  "황금빛 햇살처럼, 투자의 긍정적인 에너지가 당신에게 행운을 가져다줄 거예요.",

  "서두르지 않는 발걸음이 결국 목적지에 도착하듯, 인내심 있는 투자가 성공할 거예요.",

  "튼튼한 다리처럼, 안정적인 투자는 미래를 든든하게 지탱해 줄 거예요.",

  "아름다운 꽃밭처럼, 다양한 투자 포트폴리오는 아름다운 결실을 맺을 거예요.",

  "깊은 샘물처럼, 꾸준한 학습은 투자 지혜를 샘솟게 할 거예요.",

  "현명한 농부처럼, 때를 알고 투자하는 것이 중요해요.",

  "조각칼로 다듬듯, 투자를 꾸준히 관리하면 가치가 빛날 거예요.",

  "등대처럼, 정확한 정보는 투자 방향을 제시해 줄 거예요.",

  "그물처럼, 넓게 펼친 투자는 위험을 분산시켜 줄 거예요.",

  "맛있는 열매처럼, 투자의 달콤한 결실을 맛보게 될 거예요.",

  "든든한 울타리처럼, 투자 원칙을 지키는 것이 중요해요.",

  "지혜로운 스승처럼, 전문가의 조언을 참고하는 것이 도움이 될 거예요.",

  "탐험가의 지도처럼, 투자 분석 도구는 길을 안내해 줄 거예요.",

  "솟아나는 샘물처럼, 새로운 아이디어가 투자 기회를 만들어낼 수 있어요.",

  "맑은 거울처럼, 자신의 투자 성향을 정확히 파악해야 해요.",

  "튼튼한 기둥처럼, 장기적인 관점이 안정적인 투자를 가능하게 해요.",

  "조용한 숲 속처럼, 복잡한 시장 상황 속에서도 평정심을 유지하세요.",

  "숙련된 장인처럼, 능숙한 투자 기술은 성공을 가져다줄 거예요.",

  "따뜻한 햇볕처럼, 긍정적인 전망이 투자 성과를 높여줄 거예요.",

  "흐르는 시냇물처럼, 작은 이익도 꾸준히 모으면 큰 자산이 될 거예요.",

  "굳건한 성처럼, 위기에 흔들리지 않는 투자 전략이 필요해요.",

  "현명한 여행자처럼, 투자 전에 충분한 정보를 수집하세요.",

  "잘 짜인 그물처럼, 체계적인 투자 계획이 중요해요.",

  "값진 보석처럼, 숨겨진 가치에 투자하는 안목을 키우세요.",

  "믿음직한 동반자처럼, 장기 투자는 든든한 자산이 되어줄 거예요.",

  "푸른 초원처럼, 넓은 시야로 투자 기회를 바라보세요.",

  "힘찬 날갯짓처럼, 과감한 투자가 큰 성장을 가져올 수 있어요.",

  "조용한 밤하늘의 별처럼, 빛나는 아이디어가 투자를 성공으로 이끌 거예요.",

  "풍요로운 가을 들판처럼, 투자의 결실을 풍성하게 맺을 거예요.",

  "굽이치는 강물처럼, 시장의 변화에 유연하게 대응하세요.",

  "굳건한 나무처럼, 시간이 지날수록 가치가 더해지는 투자를 하세요.",

  "분산 투자, 리스크 관리의 첫 걸음입니다.",

  "코인은 마라톤, 단거리 경주가 아닙니다.",

  "욕심은 손해를 부르는 법입니다.",

  "시장은 항상 변동성이 있습니다, 준비가 필요합니다.",

  "오래된 격언, '매수는 천천히, 매도는 신중하게.'",

  "시장을 예측하는 것보다 대응하는 것이 중요합니다.",

  "떨어질 때 사서, 오를 때 파는 것이 핵심입니다.",

  "한 번의 실패가 당신을 좌절하게 두지 마세요.",

  "감정이 아닌 분석으로 투자하세요.",

  "장기적인 관점이 성공을 만듭니다.",

  "차트를 믿지 말고, 기업의 가치를 보세요.",

  "소문에 사서, 뉴스에 파는 건 위험합니다.",

  "미래를 준비하는 자가 투자에서 승리합니다.",

  "무리한 투자는 실패를 부릅니다.",

  "확신이 없다면, 관망이 때로는 현명합니다.",

  "시장은 당신의 인내심을 시험할 것입니다.",

  "투자는 냉정해야지, 흥분해서는 안 됩니다.",

  "기회는 준비된 사람에게만 옵니다.",

  "패닉에 팔지 말고, 기회로 삼으세요.",

  "잃지 않는 것이 이기는 첫걸음입니다.",

  "코인 시장은 변동성이 큽니다, 신중하게 접근하세요.",

  "투자는 분석, 도박은 감정입니다.",

  "단기 변동에 휘둘리지 말고 장기적 관점을 가지세요.",

  "모든 것을 걸지 말고, 항상 분산 투자하세요.",

  "FOMO(기회를 놓칠까 두려워하는 마음)는 위험합니다.",

  "항상 '잃을 수 있는 만큼'만 투자하세요.",

  "한 순간의 상승이 영원하지 않음을 기억하세요.",

  "코인은 잠재력도 크지만, 리스크도 큽니다.",

  "시장이 좋을 때도 나쁠 때도 침착함을 유지하세요.",

  "언제나 철저한 리서치 후에 투자하세요.",

  "지나친 탐욕이 손실을 부를 수 있습니다.",

  "항상 손절선을 정해두세요.",

  "가격이 오를 때는 계획을, 내릴 때는 인내를.",

  "항상 디지털 자산의 보안을 신경 쓰세요.",

  "단기 수익에 집착하지 말고, 긴 호흡을 가지세요.",

  "시장 변동은 피할 수 없으니, 대응할 준비를 하세요.",

  "한 번의 실수로 모든 것을 잃을 수 있습니다.",

  "무작정 쫓아가기보다, 타이밍을 기다리세요.",

  "코인 투자, 배움이 없으면 도박에 가깝습니다.",

  "지금장이 기회일 수 있지만, 무리한 베팅은 피하세요.",

  "감정은 버리고, 냉철하게 판단하세요.",

  "시장에 휘둘리지 말고, 자신의 계획을 지키세요.",

  "하루에도 수십 번 변동, 인내가 필요합니다.",

  "빠른 결정은 좋지만, 서두르지 마세요.",

  "손절매는 두려워하지 말고, 계획대로 진행하세요.",

  "작은 이익도 모이면 큰 수익이 됩니다.",

  "너무 많은 트레이딩은 오히려 손실을 부를 수 있습니다.",

  "단타의 성공은 꾸준한 분석에서 시작됩니다.",

  "작은 신호도 놓치지 마세요.",

  "수익은 쌓이지만, 리스크도 쌓입니다.",

  "때로는 기다림이 최고의 전략입니다.",

  "계획 없이 뛰어들면 패배합니다.",

  "트렌드를 따라가되, 남들보다 한 발 앞서야 합니다.",

  "항상 목표를 세우고 그 목표에 집중하세요.",

  "시장은 언제나 당신을 시험할 것입니다.",

  "탐욕을 억제하고, 냉정하게 대응하세요.",

  "단기 성공에 취하지 마세요, 실패는 순식간입니다.",

  "시장은 기회지만, 함정도 가득합니다.",

  "성공의 비결은 꾸준한 학습과 차분한 대응입니다.",

  "언제나 퇴장할 준비가 되어 있어야 합니다.",

  "오늘의 작은 노력이 내일의 큰 성과로 이어진다.",

  "당신의 마음속에 숨겨진 힘이 곧 세상을 변화시킬 것이다.",

  "가까운 미래에 뜻밖의 기회가 찾아올 것이다.",

  "지금은 침묵이 필요하지만 곧 당신의 목소리가 울려 퍼질 것이다.",

  "어려운 길이지만 그 끝엔 특별한 보상이 기다리고 있다.",

  "오늘의 선택이 내일의 행복을 결정한다.",

  "어려운 상황에서 당신의 용기가 빛을 발할 것이다.",

  "사랑은 가장 간단한 것에서 시작된다.",

  "잠시 멈추어도 괜찮다. 중요한 것은 다시 일어나는 것이다.",

  "당신의 열정이 세상에 큰 영향을 미칠 것이다.",

  "마음을 열면 새로운 기회가 보일 것이다.",

  "작은 성취도 큰 의미를 갖는다.",

  "주변 사람들과의 조화가 당신의 미래를 밝게 만든다.",

  "내일은 오늘보다 더 좋은 날이 될 것이다.",

  "지나친 걱정은 오늘의 행복을 빼앗을 뿐이다.",

  "이 순간의 고통은 곧 멋진 성장을 위한 밑거름이 된다.",

  "자신감을 가지면, 세상은 당신의 손안에 있다.",

  "중요한 변화는 언제나 갑작스럽게 찾아온다.",

  "지금의 인내가 당신을 더 강하게 만들 것이다.",

  "길을 잃어도, 결국 자신만의 길을 찾게 될 것이다.",

  "새로운 사람들과의 만남이 큰 전환점을 이룰 것이다.",

  "가까운 이들에게 따뜻한 마음을 전하는 것이 중요하다.",

  "지혜는 경험에서 비롯된다.",

  "운명은 준비된 사람에게 미소를 지을 것이다.",

  "사랑은 언제나 자신을 돌아보게 만든다.",

  "당신의 친절은 곧 돌아와 당신을 행복하게 할 것이다.",

  "무엇보다 중요한 것은 당신의 마음의 평화이다.",

  "어려운 결정을 내릴 때, 마음의 소리를 듣는 것이 중요하다.",

  "이번 주는 예상치 못한 기회가 다가올 것이다.",

  "당신의 미래는 이미 준비되어 있다. 다가올 기회를 놓치지 마라.",

  "당신의 인내가 큰 성공으로 이어질 것이다.",

  "과거의 실수는 미래의 지혜로 변할 것이다.",

  "행복은 자신을 이해하고 받아들이는 것에서 시작된다.",

  "어디에서든 당신은 그 자리에 있어야 할 이유가 있다.",

  "가장 어두운 시간에 당신의 진정한 힘이 나타난다.",

  "당신의 긍정적인 에너지가 주변 사람들에게 영향을 미친다.",

  "사소한 것들이 결국 큰 변화를 일으킨다.",

  "내일의 자신에게 믿음을 가지면 오늘을 더 잘 살 수 있다.",

  "결정적인 순간에 당신은 늘 정확한 선택을 할 것이다.",

  "끊임없는 도전이 결국 큰 기회로 다가온다.",

  "우리가 찾고 있는 답은 이미 내 안에 있다.",

  "새로운 시작은 항상 두려움과 함께 온다, 그러나 그것이 성장이다.",

  "자신을 믿으면 세상도 당신을 믿게 될 것이다.",

  "작은 변화가 큰 결과를 만든다.",

  "어려운 결정을 내린 후, 그 선택이 당신을 성장시킨다.",

  "다른 사람들의 기대보다는 자신의 마음을 따르라.",

  "결과보다는 과정을 즐기는 것이 진정한 행복이다.",

  "불안감은 당신이 성장하고 있다는 신호이다.",

  "당신의 길은 당신이 만든다. 두려워하지 말라.",

  "모든 일은 때가 되면 해결된다.",

  "자신이 가진 것을 소중히 여기면, 더 많은 기회가 찾아온다.",

  "세상의 모든 것이 연결되어 있다는 사실을 기억하라.",

  "당신의 성실함은 결국 큰 결실을 맺을 것이다.",

  "자신의 진심을 전하면, 그 사람도 당신의 진심을 느낄 것이다.",

  "당신의 꿈은 당신이 믿을 때 현실이 된다.",

  "삶은 선택의 연속이다. 그리고 그 선택들이 당신을 만들 것이다.",

  "모든 일은 그 자체로 의미가 있다. 그 의미를 찾아보라.",

  "진정한 용기는 고난 속에서도 희망을 놓지 않는 것이다.",

  "하루하루의 작은 발걸음이 큰 변화로 이어진다.",

  "당신의 열정이 당신을 더 강하게 만든다.",

  "내일의 당신은 오늘의 결정을 기억할 것이다."

];





const mupho = [

  "오늘은 롱",

  "오늘은 숏",

  "오늘은 오름 숏",

  "오늘은 약보합 하락장세",

  "오늘은 약보합 상승장세",

  "오늘은 떡락장",

  "오늘은 내림 롱",

  "오늘은 횡보"

];





const mukmenu = [

  "비빔밥", "김치찌개", "된장찌개", "불고기", "갈비찜", "제육볶음", "닭갈비", "오징어볶음",

  "해물파전", "떡볶이", "잡채", "우동", "스파게티", "카레라이스", "샌드위치", "퀘사디아",

  "토스트", "파스타", "볶음밥", "유부초밥", "초밥", "생선구이", "치킨너겟", "핫윙", "버거",

  "핫도그", "피자", "리조또", "나초", "떡국", "칼국수", "짬뽕", "볶음면", "쌀국수",

  "바지락칼국수", "수제비", "계란찜", "오므라이스", "순두부찌개", "고등어조림", "동태찌개",

  "소불고기", "매운탕", "회덮밥", "생선회", "튀김", "감자탕", "뼈해장국", "김밥", "닭개장",

  "연어구이", "소세지구이", "미트볼", "파전", "차돌박이", "사시미", "그라탕", "치킨 샐러드",

  "훈제 연어", "그릴드 치킨", "코울슬로", "렌틸콩 샐러드", "오이소박이", "채소 스프",

  "바나나 스무디", "과일 샐러드", "감자 샐러드", "카프레제 샐러드", "브로콜리 샐러드",

  "퀴노아 샐러드", "크림파스타", "리얼 멕시칸 타코", "커리 우동", "짜장면", "짬뽕밥",

  "갈비탕", "차돌박이 찌개", "자장면", "동치미 국수", "아귀찜", "양념치킨", "쌈밥",

  "카레 우동", "고추장 찌개", "샤브샤브", "회국수", "쇠고기 미역국", "버섯 리조또",

  "훈제 닭고기 샐러드", "바베큐 립", "스시 롤", "전복죽", "해장국", "영양밥", "찹쌀탕수육",

  "멕시칸 볶음밥", "순대국", "깻잎전", "쌀국수 샐러드", "해물볶음밥", "육회비빔밥",

  "돈까스", "만두국", "오징어덮밥", "연어 덮밥", "치킨 카레", "베이컨 에그", "아메리칸 브렉퍼스트",

  "스테이크", "채소볶음", "두부조림", "카레 빵", "고기국수", "소고기 볶음", "새우튀김",

  "잡곡밥", "해물탕", "곱창전골", "순대볶음", "김치 볶음밥", "아보카도 토스트", "코코넛 카레",

  "피쉬앤칩스", "시금치 리조또", "두부 샐러드", "고추장 불고기", "템푸라", "브리또",

  "제철 해산물 스튜", "크로크무슈", "스시 샐러드", "토마토 파스타", "바질 페스토 파스타",

  "양배추 샐러드", "고추 잡채", "버섯 탕수육", "마파두부", "크리미치킨파스타", "한방 삼계탕",

  "멕시칸 부리또", "배추전", "연두부", "시래기국", "바나나 팬케이크", "쭈꾸미 볶음",

  "볶음우동", "파프리카 스튜", "낙지볶음", "마늘 볶음밥", "강된장찌개", "소고기 무국",

  "미트 파이", "소시지 파스타", "해물 샤브샤브", "연어 스테이크", "가지 볶음", "고소한 고구마 스프",

  "포케", "스팸 김밥", "제주 흑돼지 구이", "차돌된장찌개", "멕시칸 타코", "오렌지 치킨",

  "피망 볶음", "콩나물국", "해물 누룽지탕", "고추전", "버터 치킨", "키쉬", "검은콩밥",

  "배추김치전", "고등어 무조림", "양송이 크림스프", "모둠회", "찜닭", "애호박전", "청경채 볶음",

  "훈제 삼겹살", "미역줄기 볶음", "세비체", "피자 토스트", "방울토마토 샐러드", "연근 조림",

  "갈릭 새우", "모듬 샐러드", "아스파라거스 볶음", "간장계란밥", "쌀국수 볶음",

  "리코타 치즈 샐러드", "파히타", "새우 크림 파스타", "된장 비빔국수", "미소 된장국",

  "샤브샤브 샐러드", "칠리 새우", "햄버거 스테이크", "토마토 치킨 파스타", "버섯 크림 스프",

  "가츠동", "삼겹살 구이", "이탈리안 샌드위치", "매운 갈비찜", "치킨 샐러드 랩",

  "시금치 치즈 오믈렛", "부리또 볼", "도시락", "햄 스크램블 에그", "홍합 스튜", "오리불고기",

  "야채튀김", "차돌박이 구이", "단호박 스프", "순두부 비빔밥", "스파이시 피쉬 타코",

  "과일 스무디", "해물 미역국", "칼국수 스프", "굴전", "가지 마리네이드", "고구마 맛탕",

  "연어 훈제 샐러드", "새우 페스토 파스타", "닭가슴살 샐러드", "훈제 오리", "떡볶이 스프",

  "떡갈비", "고구마 스프", "전주 비빔밥", "민트 요구르트", "콩국수", "쇠고기 불고기",

  "연어 타르타르", "자장면 볶음", "비프 웰링턴", "해물 볶음 국수", "오징어 무침", "야채 스프",

  "식빵 피자", "버터 리조또", "파스타 샐러드", "고추 잡채 볶음", "치킨 패터",

  "아보카도 연어 샐러드", "낙지 비빔밥", "양상추 샐러드", "다시마국", "시금치 된장국",

  "무생채", "닭고기와 퀴노아 샐러드", "김치전", "감자와 소시지 볶음", "타코 샐러드",

  "고구마 마요네즈 샐러드", "다진 소고기 볶음", "레몬 치킨", "모둠 전", "두부 스테이크",

  "찜닭 카레", "크림치즈 브리또", "해물 전", "굴비", "전복 샤브샤브", "양념 소세지",

  "라따뚜이", "파르메산 치킨", "콩나물 볶음", "바나나 크레페", "두부와 야채 볶음",

  "훈제 생선 샐러드", "비빔 냉면", "크림소스 리조또", "팟타이", "치킨 타코", "김치 볶음 우동",

  "홍합국", "메밀국수", "버터넛 스쿼시 스프", "코코넛 새우", "브로콜리 스프", "매운 소고기 스튜",

  "고기 카레", "파인애플 볶음밥", "해물 크림 파스타", "치킨 수프", "매운 소고기 볶음",

  "탕수육", "참치 샐러드", "검은콩 스프", "안동찜닭", "고추장 돼지고기", "시금치 오믈렛", "냉면"

];





const koreanNames = [

  "비트코인", "이더리움", "네오", "메탈", "리플", "이더리움클래식", "스테이터스네트워크토큰",

  "웨이브", "넴", "퀀텀", "리스크", "스팀", "스텔라루멘", "아더", "아크", "스토리지",

  "그로스톨코인", "에이다", "스팀달러", "파워렛저", "비트코인골드", "아이콘", "이오스",

  "트론", "시아코인", "온톨로지", "질리카", "폴리매쉬", "제로엑스", "룸네트워크",

  "비트코인캐시", "베이직어텐션토큰", "아이오에스티", "시빅", "아이큐", "아이오타",

  "하이파이", "온톨로지가스", "가스", "체인바운티", "엘프", "카이버네트워크", "비트코인에스브이",

  "쎄타토큰", "쿼크체인", "비트토렌트", "모스코인", "쎄타퓨엘", "디센트럴랜드", "앵커",

  "아르고", "코스모스", "썬더코어", "게임빌드", "무비블록", "왁스", "헤데라", "메디블록",

  "밀크", "에스티피", "오브스", "비체인", "칠리즈", "스톰엑스", "디카르고", "하이브",

  "카바", "아하토큰", "체인링크", "테조스", "보라", "저스트", "크로노스", "토카막네트워크",

  "솔라", "헌트", "폴카닷", "엠블", "스트라티스", "알파쿼크", "골렘", "메타디움",

  "피르마체인", "코박토큰", "샌드박스", "히포크랏", "도지코인", "스트라이크", "펀디엑스",

  "플로우", "엑시인피니티", "스택스", "이캐시", "솔라나", "폴리곤에코시스템토큰", "에이브",

  "1인치네트워크", "알고랜드", "니어프로토콜", "아발란체", "쓰레스홀드", "셀로", "스테픈",

  "앱토스", "시바이누", "마스크네트워크", "아비트럼", "멀티버스엑스", "수이", "더그래프",

  "블러", "이뮤터블엑스", "세이", "미나", "크레딧코인", "아스타", "스페이스아이디",

  "피스네트워크", "맨틀", "아카시네트워크", "제타체인", "바운스토큰", "스타게이트파이낸스",

  "빔", "타이코", "테더", "온도파이낸스", "레이어제로", "블라스트", "주피터",

  "이더리움네임서비스", "그래비티", "펜들", "에이셔", "유에스디코인", "유엑스링크",

  "빅타임", "너보스", "웜홀", "카브", "인젝티브", "캣인어독스월드", "유니스왑", "세이프",

  "드리프트", "어드벤처골드", "페페", "봉크", "렌더토큰", "무브먼트", "매직에덴",

  "모카버스", "바나", "소닉SVM"

];





const accessories = [

  "목걸이", "반지", "귀걸이", "팔찌", "시계", "헤어핀", "헤어밴드", "벨트", "선글라스",

  "모자", "스카프", "장갑", "타이", "넥타이", "핀", "포켓스퀘어", "애장품", "브로치",

  "귀찌", "손목시계", "핀턱", "이어링", "목도리", "슬리브", "목걸이 체인", "가방",

  "핸드백", "숄더백", "클러치백", "백팩", "파우치", "지갑", "카드지갑", "키링", "스톨",

  "장식핀", "반다나", "도시락백", "팔찌 세트", "피어싱", "고리 귀걸이", "체인 팔찌",

  "벨트백", "수건", "머리띠", "모자 핀", "캡", "버킷햇", "야구모자", "스카프링",

  "아이웨어", "베레모", "기관단총", "저격총", "싸울아비장검", "황금방패", "절대반지"

];





const shoes = [

  "스니커즈", "로퍼", "구두", "부츠", "샌들", "슬리퍼", "힐", "플랫 슈즈", "밴딩 슈즈",

  "슬링백", "컨버스", "레인부츠", "운동화", "웨지힐", "드라이빙 슈즈", "앵클 부츠",

  "슬립온", "하이힐", "로우힐", "메리제인", "펌프스", "더비 슈즈", "옥스포드", "첼시 부츠",

  "크록스", "하프 부츠", "슬라이드 샌들", "스포티 샌들", "밴드 샌들", "스니커즈 부츠",

  "트레킹 슈즈", "레더 부츠", "워커 부츠", "에스파드리유", "플립플랍", "기타 샌들",

  "키높이 운동화", "피지컬 슈즈", "웨더 부츠", "소프트 슈즈", "골프화", "축구화",

  "야구화", "배구화", "슬링백 힐", "웨딩 슈즈", "애슬레틱 슈즈", "러닝화", "스카이힐",

  "비치 슈즈", "맨발의 청춘", "짚신", "헤르메스 날개 신발", "뽁뽁이 신발(뽁뽁소리나야됨)",

  "삼선 슬리퍼", "쪼리리"

];





const bottoms = [

  "청바지", "슬랙스", "면바지", "트레이닝 팬츠", "레깅스", "조거 팬츠", "카고 팬츠",

  "쇼츠", "스커트", "미니 스커트", "롱 스커트", "펜슬 스커트", "플리츠 스커트",

  "A라인 스커트", "진", "스키니진", "와이드 팬츠", "부츠컷 팬츠", "하이웨이스트 팬츠",

  "미디 스커트", "배기 바지", "벨벳 팬츠", "레더 팬츠", "플레어 팬츠", "슬림핏 바지",

  "니트 팬츠", "리넨 팬츠", "조리", "슬릿 스커트", "세미 부츠컷", "컬러 바지",

  "인조 가죽 바지", "하이넥 팬츠", "체크 팬츠", "스트라이프 팬츠", "벨트 팬츠",

  "단추 팬츠", "포켓 팬츠", "오버사이즈 바지", "카프리 팬츠", "스판 바지",

  "와이드 레그 팬츠", "밴딩 팬츠", "플로랄 팬츠", "테이퍼드 팬츠", "애슬레저 팬츠",

  "스웨이드 팬츠", "청반바지", "트임 스커트", "온니팬츠", "누드", "비닐바지"

];





const tops = [

  "티셔츠", "셔츠", "블라우스", "후디", "스웨트셔츠", "맨투맨", "폴로 셔츠", "타이셔츠",

  "니트", "크롭탑", "롱슬리브", "반팔티", "긴팔티", "저지 티셔츠", "탑", "캐미솔",

  "브라탑", "디자이너 티셔츠", "슬리브리스", "셔츠드레스", "보디수트", "스카프 탑",

  "오프숄더 탑", "리브 니트", "버튼다운 셔츠", "리넨 셔츠", "트위드 탑", "플라워 탑",

  "스트라이프 셔츠", "하이넥 티셔츠", "로우넥 탑", "조끼", "기모 맨투맨", "기본 티셔츠",

  "롱탑", "허리끈 탑", "컬러블록 탑", "체크 셔츠", "데님 셔츠", "퍼프 소매 탑",

  "카디건", "트렌치 탑", "케이블 니트", "자수 티셔츠", "니트 탑", "슬림핏 셔츠",

  "오버사이즈 티셔츠", "레터링 티셔츠", "레이스 탑", "폴라 니트",

  "누드", "시스루", "언더브라", "언더붑", "한복", "갑옷", "방탄복"

];





const outerTypes = [

  "피코크", "다운", "후디", "코트", "자켓", "패딩", "트렌치코트", "바람막이", "블레이저",

  "맨투맨", "기모", "테디코트", "블루종", "롱코트", "숏코트", "레인코트", "사파리 자켓",

  "바이커 자켓", "체스터필드 코트", "퍼 자켓", "캐시미어 코트", "트위드 자켓", "플리스 자켓",

  "일자코트", "피크드 라펠 자켓", "그레이코트", "모직 자켓", "캔버스 자켓", "파카",

  "마운틴 자켓", "스포츠 자켓", "레더 자켓", "코듀로이 자켓", "체크 자켓", "헐리우드 코트",

  "시몬스 자켓", "비즈니스 자켓", "테크 자켓", "롱 후디", "캠프 자켓", "벤틀리 코트",

  "캐주얼 자켓", "프리미엄 자켓", "경량 패딩", "여름 자켓", "겨울 파카", "정장 자켓",

  "허리 길이 자켓", "플라워 자켓", "카고 자켓", "힙합 자켓", "없음",

  "곤룡포", "투명 망토", "천사의 날개"

];





const cname = [

  "BTC","ETH","ETC","XRP","BCH","QTUM","BTG","EOS","ICX","TRX","ELF","KNC",

  "GLM","ZIL","WAXP","POWR","LRC","STEEM","STRAX","ZRX","REP","SNT","ADA","CTXC",

  "BAT","THETA","LOOM","WAVES","LINK","ENJ","VET","MTL","IOST","QKC","ATOLO","AMO","BSV",

  "ORBS","TFUEL","VALOR","CON","ANKR","MIX","CRO","FX","CHR","MBL","MXC","FCT2","TRV",

  "WOM","BOA","MEV","SXP","COS","EL","HIVE","XPR","VRA","FIT","EGG","BORA","ARPA","CTC",

  "APM","CKB","AERGO","CENNZ","EVZ","QTCON","UNI","YFI","UMA","AAVE","COMP","REN","BAL",

  "RSR","NMR","RLC","UOS","SAND","STPT","GOM2","BEL","OBSR","ORC","POLA","ADP","DVI",

  "GHX","MVC","BLY","WOZX","ANV","GRT","BIOT","SNX","SOFI","GRACY","OXT","LINA","MAP",

  "AQT","PLA","WIKEN","CTSI","MANA","LPT","MKR","SUSHI","ASM","PUNDIX","CELR","ARW",

  "FRONT","RLY","OCEAN","BFC","ALICE","OGN","COTI","CAKE","BNT","XVS","SWAP","CHZ",

  "AXS","DAO","SIX","DAI","SHIB","MATIC","WOO","ACH","VELO","XLM","WICC","ONT","META",

  "KLAY","ONG","ALGO","JST","XTZ","MLK","DOT","ATOM","SSX","TEMCO","DOGE","KSM","CTK",

  "XYM","BNB","NFT","SUN","XEC","SOL","LN","EGLD","GO","DFA","C98","MED","BOBA","DYDX",

  "FLOW","GALA","BTT","EFI","JASMY","TITAN","REQ","CSPR","AVAX","TDROP","FANC","NPT",

  "REI","T","MBX","GMT","TAVA","DAR","ALT","XCN","GXA","AZIT","FLR","SFP","FITFI",

  "STAT","CRTS","VIX","LBL","FLZ","LM","APT","BLUR","OAS","HOOK","ONIT","OP","GMX",

  "XPLA","ARB","INJ","RPL","CFX","LDO","SUI"

];





/* ════════════════════════════════════════════

   3. 업비트

════════════════════════════════════════════ */





function upbit_all_rate() {

  try {

    var data = Utils.getWebText("https://api.upbit.com/v1/ticker/all?quote_currencies=KRW");

    var coins = [

      ["KRW-BTC","비트코인"], ["KRW-ETH","이더리움"], ["KRW-XRP","리플"],

      ["KRW-ATOM","코스모스"], ["KRW-ADA","에이다"], ["KRW-SOL","솔라나"],

      ["KRW-DOGE","도지코인"], ["KRW-SUI","수이"], ["KRW-AVAX","아발란체"],

      ["KRW-ONDO","온도파이낸스"]

    ];

    var lines = [];

    for (var i = 0; i < coins.length; i++) {

      lines.push(_pRate(data.split(coins[i][0])[1]) + " | " + coins[i][1]);

    }

    return lines.join("\n");

  } catch (e) {

    return "업비트 등락 정보를 가져올 수 없습니다.";

  }

}





function upbit_all_price() {

  try {

    var data = Utils.getWebText("https://api.upbit.com/v1/ticker/all?quote_currencies=KRW");

    var coins = [

      ["KRW-BTC","비트코인"], ["KRW-ETH","이더리움"], ["KRW-XRP","리플"],

      ["KRW-ATOM","코스모스"], ["KRW-ADA","에이다"], ["KRW-SOL","솔라나"],

      ["KRW-DOGE","도지코인"], ["KRW-SUI","수이"], ["KRW-AVAX","아발란체"],

      ["KRW-LINK","체인링크"]

    ];

    var lines = [];

    for (var i = 0; i < coins.length; i++) {

      var seg = data.split(coins[i][0])[1];

      lines.push(_pRate(seg) + " | ￦" + _pPrice(seg) + "원 : " + coins[i][1]);

    }

    return lines.join("\n");

  } catch (e) {

    return "업비트 가격 정보를 가져올 수 없습니다.";

  }

}





function upbit_price(symbol) {

  try {

    var data   = Utils.getWebText("https://api.upbit.com/v1/ticker?markets=" + symbol);

    var openP  = data.split("opening_price")[1].split(":")[1].split(",")[0];

    var highP  = data.split("high_price")[1].split(":")[1].split(",")[0];

    var lowP   = data.split("low_price")[1].split(":")[1].split(",")[0];

    var changeP = data.split("change_price")[1].split(":")[1].split(",")[0];

    var sr     = parseFloat(data.split("signed_change_rate")[1].split(":")[1].split(",")[0]);

    var cr     = parseFloat(data.split("change_rate")[1].split(":")[1].split(",")[0]);

    var hi52P  = data.split("highest_52_week_price")[1].split(":")[1].split(",")[0];

    var hi52D  = data.split("highest_52_week_date")[1].split(":")[1].split(",")[0].replace(/"/g, "").trim();

    var lo52P  = data.split("lowest_52_week_price")[1].split(":")[1].split(",")[0];

    var lo52D  = data.split("lowest_52_week_date")[1].split(":")[1].split(",")[0].replace(/"/g, "").trim();

    var tradeP = data.split("trade_price")[1].split(":")[1].split(",")[0];





    var sign = sr >= 0 ? "+" : "-";

    var SEP  = "\u200b".repeat(800) + "\n__________________________\n\n\n\n";





    return symbol.split("KRW-")[1] + " : " + decFmt(tradeP) + "원\n"

      + "변동률 : " + sign + (cr * 100).toFixed(2) + "%\n"

      + "변동가 : " + sign + decFmt(changeP) + "원\n"

      + "52주 최고가 : " + decFmt(hi52P) + "원\n"

      + "52주 최저가 : " + decFmt(lo52P) + "원\n"

      + SEP

      + "시작가 : " + decFmt(openP) + "원\n"

      + "오늘 최고가 : " + decFmt(highP) + "원\n"

      + "오늘 최저가 : " + decFmt(lowP) + "원\n"

      + "52주 최고가 날짜 : " + hi52D + "\n"

      + "52주 최저가 날짜 : " + lo52D;

  } catch (e) {

    return symbol + " : 업비트 시세 정보를 가져올 수 없습니다.";

  }

}





function upbit_top(type) {

  try {

    var data  = Utils.getWebText("https://api.upbit.com/v1/ticker/all?quote_currencies=KRW");

    var parts = data.split('"market":"KRW-');

    var list  = [];

    for (var i = 1; i < parts.length; i++) {

      var sym  = parts[i].split('"')[0];

      var rStr = parts[i].split('"signed_change_rate":')[1];

      if (!rStr) continue;

      var rate = parseFloat(rStr.split(",")[0]);

      if (!isNaN(rate)) list.push({ symbol: sym, rate: rate });

    }

    list.sort(function(a, b) { return type === "gain" ? b.rate - a.rate : a.rate - b.rate; });

    var label  = type === "gain" ? "상승" : "하락";

    var result = "[ 업비트 " + label + "률 TOP 5 ]\n\n";

    for (var j = 0; j < 5 && j < list.length; j++) {

      result += (j + 1) + ". " + list[j].symbol + " : " + rateFmt(list[j].rate * 100) + "\n";

    }

    return result.trim();

  } catch (e) {

    return "업비트 " + (type === "gain" ? "상승" : "하락") + "률 정보를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   4. 빗썸

════════════════════════════════════════════ */





function rate_c(symbol) {

  try {

    var data   = Utils.getWebText("https://api.bithumb.com/public/ticker/" + symbol);

    var openp  = data.split("prev_closing_price")[1].split(":")[1].split(",")[0].replace(/"/g, "");

    var closep = data.split("closing_price")[1].split(":")[1].split(",")[0].replace(/"/g, "");

    var rate   = (closep - openp) / openp * 100;

    return symbol.toUpperCase() + " -\n시작가 : " + numFmt(openp) + "원\n"

      + "현재가 : " + numFmt(closep) + "원\n"

      + "등락률 : " + (Math.round(rate * 100) / 100) + "%";

  } catch (e) {

    return symbol.toUpperCase() + " : 빗썸 시세를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   5. 바이낸스 / 롱숏 / 펀딩비

════════════════════════════════════════════ */





function binance_full() {

  try {

    var data  = Utils.getWebText("https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT");

    var price = data.split("price")[1].split('"')[2].split(".")[0];

    return "BTC : $" + numFmt(price) + " 달러\n" + (price / 1000).toFixed(2) + "K";

  } catch (e) {

    return "BTC : 바이낸스 시세를 가져올 수 없습니다.";

  }

}





function binance() {

  try {

    var data  = Utils.getWebText("https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT");

    var price = data.split("price")[1].split('"')[2].split(".")[0];

    return (price / 1000).toFixed(2) + "K";

  } catch (e) {

    return "BTC : 바이낸스 시세를 가져올 수 없습니다.";

  }

}





function binance_e() {

  try {

    var data  = Utils.getWebText("https://api.binance.com/api/v3/ticker/price?symbol=ETHUSDT");

    var price = data.split("price")[1].split('"')[2].split(".")[0];

    return (price / 1000).toFixed(2) + "K";

  } catch (e) {

    return "ETH : 바이낸스 시세를 가져올 수 없습니다.";

  }

}





function sun_rait() {

  try {

    var data   = Utils.getWebText("https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=BTCUSDT&period=1h&limit=1");

    var longr  = parseFloat(data.split('"longAccount":"')[1].split('"')[0]).toFixed(4);

    var shortr = parseFloat(data.split('"shortAccount":"')[1].split('"')[0]).toFixed(4);

    var minus  = parseFloat(data.split('"longShortRatio":"')[1].split('"')[0]).toFixed(4);

    return "롱 비율 : " + longr + "\n숏 비율 : " + shortr + "\n차이 : " + minus + "\n바이낸스 1시간 롱숏 비율 기준";

  } catch (e) {

    return "롱숏 비율을 가져올 수 없습니다.";

  }

}





function funding_rate() {

  try {

    var btc     = Utils.getWebText("https://fapi.binance.com/fapi/v1/premiumIndex?symbol=BTCUSDT");

    var eth     = Utils.getWebText("https://fapi.binance.com/fapi/v1/premiumIndex?symbol=ETHUSDT");

    var sol     = Utils.getWebText("https://fapi.binance.com/fapi/v1/premiumIndex?symbol=SOLUSDT");

    var btcRate = (parseFloat(btc.split('"lastFundingRate":"')[1].split('"')[0]) * 100).toFixed(4);

    var ethRate = (parseFloat(eth.split('"lastFundingRate":"')[1].split('"')[0]) * 100).toFixed(4);

    var solRate = (parseFloat(sol.split('"lastFundingRate":"')[1].split('"')[0]) * 100).toFixed(4);

    var next    = parseInt(btc.split('"nextFundingTime":')[1].split('}')[0].split(",")[0]);

    var mins    = Math.floor((next - Date.now()) / 60000);

    function fmtF(r) { return (parseFloat(r) >= 0 ? "+" : "") + r + "%"; }

    return "[ 바이낸스 선물 펀딩비 ]\nBTC : " + fmtF(btcRate) + "\nETH : " + fmtF(ethRate)

      + "\nSOL : " + fmtF(solRate) + "\n다음 정산까지 : " + mins + "분\n(양수=롱 비용, 음수=숏 비용)";

  } catch (e) {

    return "펀딩비를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   6. 김치프리미엄 / Gate.io

════════════════════════════════════════════ */





function kimp() {

  try {

    // 업비트 원화 현재가

    var upbitData = Utils.getWebText("https://api.upbit.com/v1/ticker?markets=KRW-BTC");

    var krwPrice  = parseFloat(upbitData.split('"trade_price":')[1].split(",")[0]);

    // 바이낸스 달러 현재가 ('"price":"숫자"' 구조 — 파싱 안정적)

    var binData   = Utils.getWebText("https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT");

    var usdPrice  = parseFloat(binData.split('"price":"')[1].split('"')[0]);

    // 네이버 달러/원 환율

    var usdkrw    = getUsdKrw();

    var realKrw   = usdPrice * usdkrw;

    var kimpRate  = (krwPrice - realKrw) / realKrw * 100;

    return "김프 : " + kimpRate.toFixed(3) + "%\n"

      + "원화가 : " + numFmt(Math.round(krwPrice)) + "원\n"

      + "해외가 : " + numFmt(Math.round(realKrw)) + "원";

  } catch (e) {

    return "김프 정보를 가져올 수 없습니다.";

  }

}





function gate_io_price(symbol) {

  try {

    var data  = Utils.getWebText("https://api.gateio.ws/api/v4/spot/tickers?currency_pair=" + symbol);

    var price = data.split("last")[1].split(",")[0].split('"')[2].split('"')[0];

    var krw   = (parseFloat(price) * getUsdKrw()).toFixed(3);

    return symbol + " :\n$" + price + "\n원화 : " + krw + "원";

  } catch (e) {

    return symbol + " : Gate.io 시세를 가져올 수 없습니다.";

  }

}





/* ── 종합 코인 현황 대시보드 ─────────────────── */

function coin_summary() {

  try {

    // ① 업비트 전체 KRW 시세 (BTC/ETH/SOL/XRP/DOGE)

    var upData = Utils.getWebText("https://api.upbit.com/v1/ticker/all?quote_currencies=KRW");

    var coins  = [

      ["KRW-BTC", "BTC "], ["KRW-ETH", "ETH "],

      ["KRW-SOL", "SOL "], ["KRW-XRP", "XRP "],

      ["KRW-DOGE","DOGE"]

    ];


    // ② 바이낸스 BTC USD 24h

    var bnData  = Utils.getWebText("https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT");

    var btcUsd  = Math.round(parseFloat(bnData.split('"lastPrice":"')[1].split('"')[0]));

    var btcChg  = parseFloat(bnData.split('"priceChangePercent":"')[1].split('"')[0]);


    // ③ 공포탐욕 지수

    var fngData = Utils.getWebText("https://api.alternative.me/fng/?limit=1");

    var fngVal  = fngData.split('"value": "')[1].split('"')[0];

    var fngCls  = fngData.split('"value_classification": "')[1].split('"')[0];


    // ④ CoinGecko 글로벌 (도미넌스 + 시총)

    var gcData  = Utils.getWebText("https://api.coingecko.com/api/v3/global");

    var btcDom  = parseFloat(gcData.split("market_cap_percentage")[1].split("btc")[1].split("eth")[0].split(":")[1]).toFixed(2);

    var mcapUsd = parseFloat(gcData.split('"total_market_cap"')[1].split('"usd":')[1].split(",")[0]);


    // BTC KRW from Upbit

    var btcSeg = upData.split("KRW-BTC")[1];

    var btcKrw = _pPrice(btcSeg);


    var result = "[ 코인 종합 현황 ]\n\n";

    result += "BTC : $" + numFmt(btcUsd) + "  (" + rateFmt(btcChg) + ")\n";

    result += "    : ₩" + btcKrw + "  (" + _pRate(btcSeg) + ")\n";


    for (var i = 1; i < coins.length; i++) {   // i=1 → BTC 제외

      var seg = upData.split(coins[i][0])[1];

      result += coins[i][1] + ": ₩" + _pPrice(seg) + "  (" + _pRate(seg) + ")\n";

    }


    result += "\n공포탐욕  : " + fngVal + "  " + fngCls + "\n";

    result += "BTC 도미  : " + btcDom + "%\n";

    result += "글로벌 시총 : $" + (mcapUsd / 1e12).toFixed(2) + "조";

    return result;

  } catch (e) {

    return "코인 종합 현황을 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   7. 뉴스 (코인니스 / CryptoCompare)

════════════════════════════════════════════ */





function silsigan() {

  try {

    var data = Utils.getWebText("https://api.coinness.com/feed/v1/breaking-news");

    var obj  = data.split("},");

    var result = "실시간 뉴스 \n\n";

    for (var i = 0; i < 8 && i < obj.length; i++) {

      var t = obj[i].split("title")[1].split(":")[1].split("content")[0].slice(0, -2).replace(/"/g, "").trim();

      if (!t) continue;

      result += (i + 1) + ". " + t + "\n";

    }

    return result.replace(/\\/g, "").trim();

  } catch (e) {

    return "실시간 뉴스를 가져올 수 없습니다.";

  }

}





function choi_sin() {

  try {

    var issue = Utils.getWebText("https://api.coinness.com/feed/v1/issue?limit=5");

    var obj   = issue.split("},");

    var news  = Utils.getWebText("https://api.coinness.com/feed/v1/breaking-news");

    var obj2  = news.split("},");

    var result = "브레이킹 뉴스 \n";

    for (var i = 0; i < 3 && i < obj2.length; i++) {

      var t = obj2[i].split("title")[1].split(":")[1].split("content")[0].slice(0, -2).replace(/"/g, "").trim();

      if (!t) continue;

      result += (i + 1) + ". " + t + "\n";

    }

    result += "\n실시간 이슈 \n";

    for (var j = 0; j < 5 && j < obj.length; j++) {

      var t2 = obj[j].split("title")[1].split(":")[1].split("url")[0].slice(0, -2).replace(/"/g, "").trim();

      if (!t2) continue;

      result += (j + 1) + ". " + t2 + "\n";

    }

    return result.replace(/\\/g, "").trim();

  } catch (e) {

    return "코인니스 뉴스를 가져올 수 없습니다.";

  }

}





function coinpan_info() {

  try {

    var issue = Utils.getWebText("https://api.coinness.com/feed/v1/issue?limit=5");

    var obj   = issue.split("},");

    var news  = Utils.getWebText("https://api.coinness.com/feed/v1/breaking-news");

    var obj2  = news.split("},");

    var result = "브레이킹 뉴스 \n\n";

    for (var i = 0; i < 8 && i < obj2.length; i++) {

      var title = obj2[i].split("title")[1].split(":")[1].split("content")[0].slice(0, -2).replace(/"/g, "").trim();

      var cont  = obj2[i].split("content")[1].split(":")[1].split("contentImage")[0].slice(0, -2).replace(/"/g, "").trim();

      if (!title) continue;

      result += (i + 1) + ". " + title + "\n" + cont + "\n\n";

    }

    result += "실시간 이슈 \n";

    for (var j = 0; j < 5 && j < obj.length; j++) {

      var t2 = obj[j].split("title")[1].split(":")[1].split("url")[0].slice(0, -2).replace(/"/g, "").trim();

      if (!t2) continue;

      result += (j + 1) + ". " + t2 + "\n";

    }

    return result.replace(/\\/g, "").trim();

  } catch (e) {

    return "상세 뉴스를 가져올 수 없습니다.";

  }

}





function coin_news() {

  try {

    var data  = Utils.getWebText("https://api.coingecko.com/api/v3/news?page=1");

    var items = data.split('"title":"');

    var result = "[ 코인 뉴스 ]\n\n";

    for (var i = 1; i <= 6 && i < items.length; i++) {

      var title  = items[i].split('"')[0];

      var source = items[i].indexOf('"news_site":"') !== -1 ? items[i].split('"news_site":"')[1].split('"')[0] : "";

      result += i + ". " + title + "\n   (" + source + ")\n\n";

    }

    return result.trim();

  } catch (e) {

    return "코인 뉴스를 가져올 수 없습니다.";

  }

}





function trending() {

  try {

    var data   = Utils.getWebText("https://trends.google.com/trending/rss?geo=KR");

    var items  = data.split("<item>");

    var result = "[ 구글 실시간 인기 검색어 ]\n\n";

    for (var i = 1; i <= 10 && i < items.length; i++) {

      var title   = items[i].split("<title>")[1].split("</title>")[0].trim();

      var traffic = items[i].indexOf("<ht:approx_traffic>") !== -1

                    ? items[i].split("<ht:approx_traffic>")[1].split("</ht:approx_traffic>")[0].trim()

                    : "";

      if (!title) continue;

      result += i + ". " + title + (traffic ? "  (" + traffic + ")" : "") + "\n";

    }

    return result.trim();

  } catch (e) {

    return "실시간 검색어를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   8. 글로벌 경제

════════════════════════════════════════════ */





function hwanyul() {

  try {

    var data = Utils.getWebText("https://m.search.naver.com/p/csearch/content/qapirender.nhn?key=calculator&pkid=141&q=%ED%99%98%EC%9C%A8&where=m&u1=keb&u6=standardUnit&u7=0&u3=USD&u4=KRW&u8=down&u2=1");

    var price = data.split("},")[1].split("subValue")[1].split("currencyUnit")[0].split(":")[1];

    price = price.replace(/"/g, "").trim();

    return "환율 : " + price.split("원")[0].trim() + "원";

  } catch (e) {

    return "환율 정보를 가져올 수 없습니다.";

  }

}





function nasdaq() {

  try {

    var d = fetchYahoo("%5EIXIC");

    return "나스닥 \n 지수 : " + numFmt(d.cur.toFixed(2)) + "\n 등락률 : " + rateFmt(d.rate);

  } catch (e) {

    return "나스닥 정보를 가져올 수 없습니다.";

  }

}





function jongmok(symbol) {

  try {

    var d = fetchYahoo(symbol);

    return symbol + "\n 현재 주가 : $" + d.cur.toFixed(2) + "\n 등락률 : " + rateFmt(d.rate);

  } catch (e) {

    return symbol + " : 주가 정보를 가져올 수 없습니다.";

  }

}





function jongmok_kr(symbol) {

  try {

    var raw  = Utils.getWebText("https://query1.finance.yahoo.com/v8/finance/chart/" + symbol + "?region=KR&lang=ko-KR");

    var cur  = parseFloat(raw.split("regularMarketPrice")[1].split(",")[0].split('"')[1].split(":")[1]);

    var prev = parseFloat(raw.split("previousClose")[1].split(",")[0].split('"')[1].split(":")[1]);

    var rate = (cur - prev) / prev * 100;

    return symbol + "\n 현재 주가 : " + numFmt(cur.toFixed(0)) + "원\n 등락률 : " + rateFmt(rate);

  } catch (e) {

    return symbol + " : 주가 정보를 가져올 수 없습니다.";

  }

}





function world_market() {

  try {

    var stocks = [

      ["%5EGSPC","S&P 500 "], ["%5EDJI","DOW     "],

      ["%5EIXIC","NASDAQ  "], ["%5EVIX","VIX     "],

      ["GC%3DF","금 (Gold)"]

    ];

    var result = "[ 세계 주요 증시 ]\n\n";

    for (var i = 0; i < stocks.length; i++) {

      var d = fetchYahoo(stocks[i][0]);

      if (stocks[i][0] === "%5EVIX") {

        result += stocks[i][1] + " : " + d.cur.toFixed(2) + " (" + rateFmt(d.rate) + ")\n";

      } else if (stocks[i][0] === "GC%3DF") {

        result += stocks[i][1] + " : $" + numFmt(d.cur.toFixed(0)) + " (" + rateFmt(d.rate) + ")";

      } else {

        result += stocks[i][1] + " : " + numFmt(d.cur.toFixed(0)) + " (" + rateFmt(d.rate) + ")\n";

      }

    }

    return result;

  } catch (e) {

    return "세계 증시 정보를 가져올 수 없습니다.";

  }

}





function major_stocks() {

  var stocks = [

    ["%5EGSPC","S&P500 "], ["NVDA","엔비디아"], ["TSLA","테슬라 "],

    ["AAPL","애플   "], ["MSFT","마소   "], ["AMZN","아마존 "],

    ["META","메타   "], ["GOOG","구글   "]

  ];

  var result = "[ 미국 주요 기술주 ]\n\n";

  for (var i = 0; i < stocks.length; i++) {

    try {

      var d = fetchYahoo(stocks[i][0]);

      result += stocks[i][1] + " : $" + numFmt(d.cur.toFixed(2)) + " (" + rateFmt(d.rate) + ")\n";

    } catch (e) {

      result += stocks[i][1] + " : 조회 실패\n";

    }

  }

  return result.trim();

}





function korean_market() {

  try {

    var kospi  = fetchYahoo("%5EKS11");

    var kosdaq = fetchYahoo("%5EKQ11");

    return "[ 한국 증시 ]\n\n"

      + "KOSPI  : " + numFmt(kospi.cur.toFixed(2)) + " (" + rateFmt(kospi.rate) + ")\n"

      + "KOSDAQ : " + numFmt(kosdaq.cur.toFixed(2)) + " (" + rateFmt(kosdaq.rate) + ")\n\n"

      + hwanyul();

  } catch (e) {

    return "한국 증시 정보를 가져올 수 없습니다.";

  }

}





function korean_stocks() {

  var stocks = [

    ["005930.KS","삼성전자  "], ["000660.KS","SK하이닉스"],

    ["373220.KS","LG에너지솔"], ["207940.KS","삼성바이오 "],

    ["005380.KS","현대차    "], ["000270.KS","기아      "],

    ["005490.KS","POSCO홀딩 "], ["035420.KS","NAVER    "],

    ["035720.KS","카카오    "], ["068270.KS","셀트리온  "]

  ];

  var result = "[ 주요 한국 주식 ]\n\n";

  for (var i = 0; i < stocks.length; i++) {

    try {

      var raw  = Utils.getWebText("https://query1.finance.yahoo.com/v8/finance/chart/" + stocks[i][0] + "?region=KR&lang=ko-KR");

      var cur  = parseFloat(raw.split("regularMarketPrice")[1].split(",")[0].split('"')[1].split(":")[1]);

      var prev = parseFloat(raw.split("previousClose")[1].split(",")[0].split('"')[1].split(":")[1]);

      var rate = (cur - prev) / prev * 100;

      result += stocks[i][1] + " : " + numFmt(cur.toFixed(0)) + "원 (" + rateFmt(rate) + ")\n";

    } catch (e) {

      result += stocks[i][1] + " : 조회 실패\n";

    }

  }

  return result.trim();

}





function kospi_top(market, type) {

  try {

    var sosok  = market === "KOSDAQ" ? 1 : 0;

    var url    = "https://m.stock.naver.com/api/json/sise/siseListJson.nhn?sosok=" + sosok + "&pageSize=100&sortType=cr&orderType=desc";

    var data   = Utils.getWebText(url);

    var mLabel = market === "KOSDAQ" ? "코스닥" : "코스피";

    var tLabel = type === "rise" ? "상승" : "하락";

    var result = "[ " + mLabel + " " + tLabel + " TOP 5 ]\n\n";

    var items  = data.split('"nm":"');

    var stocks = [];

    for (var i = 1; i < items.length; i++) {

      var nm = items[i].split('"')[0];

      var nv = items[i].indexOf('"nv":') !== -1 ? items[i].split('"nv":')[1].split(",")[0] : "0";

      var cr = items[i].indexOf('"cr":') !== -1 ? parseFloat(items[i].split('"cr":')[1].split(",")[0]) : NaN;

      if (!nm || nm.length < 1 || isNaN(cr)) continue;

      stocks.push({ nm: nm, nv: nv, cr: cr });

    }

    stocks.sort(function(a, b) { return type === "rise" ? b.cr - a.cr : a.cr - b.cr; });

    var count = 0;

    for (var j = 0; j < 5 && j < stocks.length; j++) {

      count++;

      result += count + ". " + stocks[j].nm + "\n   " + numFmt(stocks[j].nv) + "원 / " + (stocks[j].cr >= 0 ? "+" : "") + stocks[j].cr.toFixed(2) + "%\n";

    }

    if (count === 0) return mLabel + " " + tLabel + " : 데이터를 파싱할 수 없습니다.";

    return result.trim();

  } catch (e) {

    return (market === "KOSDAQ" ? "코스닥" : "코스피") + " 정보를 가져올 수 없습니다.";

  }

}





function commodities() {

  try {

    var items = [

      ["CL%3DF","WTI 원유   ", 2], ["BZ%3DF","브렌트 원유", 2],

      ["GC%3DF","금 (Gold)  ", 0], ["SI%3DF","은 (Silver)", 2],

      ["NG%3DF","천연가스   ", 3]

    ];

    var result = "[ 원자재 시세 ]\n\n";

    for (var i = 0; i < items.length; i++) {

      var d = fetchYahoo(items[i][0]);

      result += items[i][1] + " : $" + numFmt(d.cur.toFixed(items[i][2])) + " (" + rateFmt(d.rate) + ")\n";

    }

    return result.trim();

  } catch (e) {

    return "원자재 시세를 가져올 수 없습니다.";

  }

}





function bonds() {

  try {

    var items = [

      ["%5EIRX","단기(13W)"], ["%5EFVX","5년      "],

      ["%5ETNX","10년     "], ["%5ETYX","30년     "]

    ];

    var result = "[ 미국 국채 수익률 ]\n\n";

    for (var i = 0; i < items.length; i++) {

      var d = fetchYahoo(items[i][0]);

      result += items[i][1] + " : " + d.cur.toFixed(2) + "% (" + rateFmt(d.rate) + ")\n";

    }

    return result.trim() + "\n(수익률 상승 = 달러 강세 압력)";

  } catch (e) {

    return "국채 수익률을 가져올 수 없습니다.";

  }

}





function multi_exchange() {

  try {

    var data = Utils.getWebText("https://open.er-api.com/v6/latest/USD");

    var krw  = parseFloat(data.split('"KRW":')[1].split(",")[0].split("}")[0]).toFixed(0);

    var jpy  = parseFloat(data.split('"JPY":')[1].split(",")[0].split("}")[0]).toFixed(2);

    var eur  = parseFloat(data.split('"EUR":')[1].split(",")[0].split("}")[0]).toFixed(4);

    var cny  = parseFloat(data.split('"CNY":')[1].split(",")[0].split("}")[0]).toFixed(4);

    var gbp  = parseFloat(data.split('"GBP":')[1].split(",")[0].split("}")[0]).toFixed(4);

    return "[ 주요 통화 환율 (USD 기준) ]\n\n"

      + "원화  (KRW) : " + numFmt(krw) + "원\n"

      + "엔화  (JPY) : " + jpy + "¥\n"

      + "유로  (EUR) : " + eur + "€\n"

      + "위안  (CNY) : " + cny + "¥\n"

      + "파운드(GBP) : " + gbp + "£";

  } catch (e) {

    return "환율 정보를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   9. 코인 분석

════════════════════════════════════════════ */





function domi() {

  try {

    var data    = Utils.getWebText("https://api.coingecko.com/api/v3/global");

    var pct     = data.split("market_cap_percentage")[1];

    var btcD    = parseFloat(pct.split("btc")[1].split("eth")[0].split(":")[1]).toFixed(2);

    var ethD    = parseFloat(pct.split("eth")[1].split("usdt")[0].split(":")[1]).toFixed(2);

    var usdtD   = parseFloat(pct.split("usdt")[1].split("xrp")[0].split(":")[1]).toFixed(2);

    var xrpD    = parseFloat(pct.split("xrp")[1].split("bnb")[0].split(":")[1]).toFixed(2);

    var solD    = parseFloat(pct.split("sol")[1].split("usdc")[0].split(":")[1]).toFixed(2);

    return "coingeko 기준 참돔 : \n비트 도미 : " + btcD + "%\n이더 도미 : " + ethD

      + "%\n테더 도미 : " + usdtD + "%\n리플 도미 : " + xrpD + "%\n솔라나 도미 : " + solD + "%";

  } catch (e) {

    return "도미넌스 정보를 가져올 수 없습니다.";

  }

}





function fear() {

  try {

    var data  = Utils.getWebText("https://api.alternative.me/fng/?limit=1");

    var value = data.split('"value": "')[1].split('"')[0];

    var dgree = data.split('"value_classification": "')[1].split('"')[0];

    return "공포 지수 : " + value + "\n단계 : " + dgree;

  } catch (e) {

    return "공포탐욕지수를 가져올 수 없습니다.";

  }

}





function fear_trend() {

  try {

    var raw     = Utils.getWebText("https://api.alternative.me/fng/?limit=28");

    var dataStr = raw.split('"data":')[1].split(',"metadata"')[0];

    var entries = [];

    var pos     = 0;


    // 최대 28일치 파싱

    while (entries.length < 28) {

      var vi = dataStr.indexOf('"value": "', pos);

      if (vi === -1) break;

      vi += 10;

      var val = dataStr.substring(vi, dataStr.indexOf('"', vi));


      var ci = dataStr.indexOf('"value_classification": "', vi);

      if (ci === -1) break;

      ci += 25;

      var cls = dataStr.substring(ci, dataStr.indexOf('"', ci));


      var ti = dataStr.indexOf('"timestamp": "', vi);

      if (ti === -1) break;

      ti += 14;

      var ts   = parseInt(dataStr.substring(ti, dataStr.indexOf('"', ti))) * 1000;

      var d    = new Date(ts);

      var date = (d.getMonth() + 1) + "/" + d.getDate();


      entries.push({ val: parseInt(val), cls: cls, date: date });

      pos = ti;

    }


    if (entries.length === 0) return "공포탐욕 추이 데이터를 파싱할 수 없습니다.";


    // 7일 일별 추이

    var result = "[ 공포탐욕 7일 추이 ]\n\n";

    for (var i = 0; i < 7 && i < entries.length; i++) {

      var e   = entries[i];

      var bar = e.val >= 75 ? "▲▲" : e.val >= 50 ? "▲" : e.val >= 25 ? "▼" : "▼▼";

      result += e.date + " " + bar + " " + e.val + "  " + e.cls + "\n";

    }


    // 4주 주간 평균

    result += "\n[ 4주 주간 평균 ]\n";

    var weekLabels = ["이번 주", "지난 주", "2주 전 ", "3주 전 "];

    for (var w = 0; w < 4; w++) {

      var start = w * 7;

      var end   = start + 7;

      if (end > entries.length) break;

      var sum = 0;

      for (var j = start; j < end; j++) sum += entries[j].val;

      var avg    = (sum / 7).toFixed(1);

      var avgNum = parseFloat(avg);

      var avgCls = avgNum >= 75 ? "Extreme Greed" : avgNum >= 55 ? "Greed"

                 : avgNum >= 45 ? "Neutral" : avgNum >= 25 ? "Fear" : "Extreme Fear";

      result += weekLabels[w] + " : " + avg + "  " + avgCls + "\n";

    }


    return result.trim();

  } catch (e) {

    return "공포탐욕 추이를 가져올 수 없습니다.";

  }

}





function market_cap() {

  try {

    var data    = Utils.getWebText("https://api.coingecko.com/api/v3/global");

    var mcap    = parseFloat(data.split('"total_market_cap"')[1].split('"usd":')[1].split(",")[0]);

    var vol     = parseFloat(data.split('"total_volume"')[1].split('"usd":')[1].split(",")[0]);

    var chg     = parseFloat(data.split('"market_cap_change_percentage_24h_usd":')[1].split(",")[0]);

    return "[ 글로벌 코인 시장 ]\n"

      + "전체 시가총액 : $" + (mcap / 1e12).toFixed(3) + "조\n"

      + "24h 거래량   : $" + numFmt(Math.round(vol / 1e9)) + "억\n"

      + "시총 변동(24h): " + rateFmt(chg);

  } catch (e) {

    return "글로벌 시총 정보를 가져올 수 없습니다.";

  }

}





function btc_hash() {

  try {

    var hashRate   = parseFloat(Utils.getWebText("https://blockchain.info/q/hashrate"));

    var difficulty = parseFloat(Utils.getWebText("https://blockchain.info/q/getdifficulty"));

    var blockCount = parseInt(Utils.getWebText("https://blockchain.info/q/getblockcount"));

    return "[ BTC 네트워크 현황 ]\n"

      + "해시레이트 : " + (hashRate / 1e9).toFixed(2) + " EH/s\n"

      + "채굴 난이도 : " + (difficulty / 1e12).toFixed(2) + "T\n"

      + "현재 블록  : " + numFmt(blockCount);

  } catch (e) {

    return "BTC 네트워크 정보를 가져올 수 없습니다.";

  }

}





function halving() {

  try {

    var blockCount    = parseInt(Utils.getWebText("https://blockchain.info/q/getblockcount"));

    var nextHalving   = 1050000;

    var blocksLeft    = nextHalving - blockCount;

    var daysLeft      = Math.floor(blocksLeft * 10 / 1440);

    var hoursLeft     = Math.floor((blocksLeft * 10 % 1440) / 60);

    return "[ BTC 반감기 ]\n"

      + "현재 블록 : " + numFmt(blockCount) + "\n"

      + "다음 반감기 블록 : " + numFmt(nextHalving) + "\n"

      + "남은 블록 수 : " + numFmt(blocksLeft) + "\n"

      + "예상 남은 기간 : 약 " + daysLeft + "일 " + hoursLeft + "시간\n"

      + "(블록 평균 10분 기준)";

  } catch (e) {

    return "반감기 정보를 가져올 수 없습니다.";

  }

}





function eth_gas() {

  try {

    var data    = Utils.getWebText("https://api.etherscan.io/v2/api?chainid=1&module=gastracker&action=gasoracle");

    var safe    = data.split('"SafeGasPrice":"')[1].split('"')[0];

    var propose = data.split('"ProposeGasPrice":"')[1].split('"')[0];

    var fast    = data.split('"FastGasPrice":"')[1].split('"')[0];

    var base    = parseFloat(data.split('"suggestBaseFee":"')[1].split('"')[0]).toFixed(2);

    return "[ ETH 가스비 (Gwei) ]\n기본 수수료 : " + base + "\n느림  : " + safe

      + "\n보통  : " + propose + "\n빠름  : " + fast;

  } catch (e) {

    return "ETH 가스비를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   10. 날씨 / 생활

════════════════════════════════════════════ */





function weather() {

  try {

    return "서울 날씨 : " + Utils.getWebText("https://wttr.in/Seoul?format=%C+%t");

  } catch (e) {

    return "날씨 정보를 가져올 수 없습니다.";

  }

}





function weekly_weather() {

  try {

    var data      = Utils.getWebText("https://wttr.in/Seoul?format=j1&lang=ko");

    var result    = "[ 서울 3일 날씨 예보 ]\n\n";

    var dayLabels = ["오늘", "내일", "모레"];

    var wBlock    = data.split('"weather":')[1];

    var dayParts  = wBlock.split('"date":');

    for (var i = 1; i <= 3 && i < dayParts.length; i++) {

      var part = dayParts[i];

      var date = part.split('"')[1];

      var maxC = part.split('"maxtempC": "')[1].split('"')[0];

      var minC = part.split('"mintempC": "')[1].split('"')[0];

      var desc = "";

      if (part.indexOf('"lang_ko"') !== -1) {

        desc = part.split('"lang_ko"')[1].split('"value": "')[1].split('"')[0];

      } else if (part.indexOf('"weatherDesc"') !== -1) {

        desc = part.split('"weatherDesc"')[1].split('"value": "')[1].split('"')[0];

      }

      var rain = "0";

      if (part.indexOf('"precipMM": "') !== -1) {

        var hParts = part.split('"precipMM": "');

        var total  = 0;

        for (var j = 1; j < hParts.length; j++) total += parseFloat(hParts[j].split('"')[0]);

        rain = total.toFixed(1);

      }

      result += dayLabels[i - 1] + " (" + date + ")\n  날씨 : " + desc

              + "\n  최고 " + maxC + "°C / 최저 " + minC + "°C\n  강수 : " + rain + "mm\n\n";

    }

    return result.trim();

  } catch (e) {

    return "날씨 예보를 가져올 수 없습니다.";

  }

}





function air_quality() {

  try {

    var data   = Utils.getWebText("https://api.waqi.info/feed/seoul/?token=demo");

    var aqi    = data.split('"aqi":')[1].split(",")[0].replace(/[^0-9]/g, "");

    var pm25   = data.split('"pm25":{')[1].split('"v":')[1].split("}")[0].trim();

    var pm10   = data.split('"pm10":{')[1].split('"v":')[1].split("}")[0].trim();

    var o3     = data.indexOf('"o3":{') !== -1 ? data.split('"o3":{')[1].split('"v":')[1].split("}")[0].trim() : "-";

    var n      = parseInt(aqi);

    var level  = n <= 50 ? "좋음" : n <= 100 ? "보통" : n <= 150 ? "민감군 주의" : n <= 200 ? "나쁨" : n <= 300 ? "매우 나쁨" : "위험";

    return "[ 서울 대기질 (AQICN) ]\nAQI    : " + aqi + " - " + level

      + "\nPM2.5  : " + pm25 + " μg/m³\nPM10   : " + pm10 + " μg/m³\n오존   : " + o3;

  } catch (e) {

    return "대기질 정보를 가져올 수 없습니다.";

  }

}





function now_time() {

  var d    = new Date();

  var days = ["일", "월", "화", "수", "목", "금", "토"];

  var h    = d.getHours();

  var m    = d.getMinutes();

  var ampm = h < 12 ? "오전" : "오후";

  h = h % 12 || 12;

  return "[ 현재 시각 ]\n"

    + d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 "

    + "(" + days[d.getDay()] + "요일)\n"

    + ampm + " " + h + "시 " + (m < 10 ? "0" : "") + m + "분";

}





function world_time() {

  var now  = new Date();

  var utc  = now.getTime() + now.getTimezoneOffset() * 60000;

  var cities = [

    ["서울 / 도쿄",       9], ["베이징 / 싱가포르", 8],

    ["두바이",            4], ["모스크바",          3],

    ["파리 / 베를린",     2], ["런던",              1],

    ["뉴욕",             -4], ["시카고",           -5],

    ["LA / 밴쿠버",      -7]

  ];

  var result = "[ 세계 주요 도시 시간 ]\n(서머타임 미반영)\n\n";

  for (var i = 0; i < cities.length; i++) {

    var ct = new Date(utc + cities[i][1] * 3600000);

    var ch = ct.getUTCHours(), cm = ct.getUTCMinutes();

    var ap = ch < 12 ? "AM" : "PM";

    ch = ch % 12 || 12;

    result += cities[i][0] + " : " + (ch < 10 ? "0" + ch : ch) + ":" + (cm < 10 ? "0" + cm : cm) + " " + ap + "\n";

  }

  return result.trim();

}





/* ════════════════════════════════════════════

   11. 재미 함수

════════════════════════════════════════════ */





function attendance(sender) {

  return "[ " + sender + " ]님의\n운세 : " + rollet[Math.floor(Math.random() * rollet.length)];

}





function allco(sender) {

  return "[ " + sender + " ]님의\n코인 : " + koreanNames[Math.floor(Math.random() * koreanNames.length)];

}





function muk(sender) {

  return "[ " + sender + " ]님의\n음식 : " + mukmenu[Math.floor(Math.random() * mukmenu.length)];

}





function jangse(sender) {

  return "[ " + sender + " ]님의\n장세 : " + mupho[Math.floor(Math.random() * mupho.length)];

}





function codi(sender) {

  return "[ " + sender + " ]님의\n코디 :"

    + "\n아웃터 : " + outerTypes[Math.floor(Math.random() * outerTypes.length)]

    + "\n상의 : "   + tops[Math.floor(Math.random() * tops.length)]

    + "\n하의 : "   + bottoms[Math.floor(Math.random() * bottoms.length)]

    + "\n신발 : "   + shoes[Math.floor(Math.random() * shoes.length)]

    + "\n악세사리 : " + accessories[Math.floor(Math.random() * accessories.length)];

}





function lotto() {

  var nums = [];

  while (nums.length < 6) {

    var n = Math.floor(Math.random() * 45) + 1;

    if (nums.indexOf(n) === -1) nums.push(n);

  }

  nums.sort(function(a, b) { return a - b; });

  var bonus = Math.floor(Math.random() * 45) + 1;

  while (nums.indexOf(bonus) !== -1) bonus = Math.floor(Math.random() * 45) + 1;

  return "[ 로또 번호 생성 ]\n\n" + nums.join("  ") + "\n\n보너스 : " + bonus + "\n(당첨 책임 못짐)";

}





function roll_dice() {

  var r = Math.floor(Math.random() * 6) + 1;

  var f = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

  return "[ 주사위 ]\n" + f[r] + " " + r + "이(가) 나왔습니다!";

}





function coin_flip() {

  return "[ 동전 던지기 ]\n" + (Math.random() < 0.5 ? "앞면 (Heads) 🙂" : "뒷면 (Tails) 🙃");

}





function quote_of_day() {

  try {

    var data = Utils.getWebText("https://zenquotes.io/api/random");

    var q    = data.split('"q":"')[1].split('"')[0];

    var a    = data.split('"a":"')[1].split('"')[0];

    return "[ 오늘의 명언 ]\n\n\"" + q + "\"\n\n- " + a;

  } catch (e) {

    return "명언을 가져올 수 없습니다.";

  }

}





function seokwoo() {

  return "준비중..";

}





function gongpo() {

  try {

    return Utils.parse("https://coinpan.com/");

  } catch (e) {

    return "코인판 정보를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   12. 복합 종합 함수

════════════════════════════════════════════ */





function current_situation() {

  var ZWS    = "\u200b".repeat(800) + "\n";

  var result = "";





  try {

    var fngData  = Utils.getWebText("https://api.alternative.me/fng/?limit=1");

    var fngValue = parseInt(fngData.split('"value"')[1].split(",")[0].replace(/[^0-9]/g, ""));

    var btc24    = Utils.getWebText("https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT");

    var btcRate  = parseFloat(btc24.split('"priceChangePercent":"')[1].split('"')[0]);

    var lsData   = Utils.getWebText("https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=BTCUSDT&period=1h&limit=1");

    var lsRatio  = parseFloat(lsData.split('"longShortRatio":"')[1].split('"')[0]);

    var upbitBtc = parseFloat(Utils.getWebText("https://api.upbit.com/v1/ticker?markets=KRW-BTC").split('"trade_price":')[1].split(",")[0]);

    var binBtc   = parseFloat(Utils.getWebText("https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT").split('"price":"')[1].split('"')[0]);

    var usdkrw   = getUsdKrw();

    var kimpRate = (upbitBtc - binBtc * usdkrw) / (binBtc * usdkrw) * 100;





    var score = 0;

    if      (fngValue <= 20) score -= 2;

    else if (fngValue <= 40) score -= 1;

    else if (fngValue <= 60) score += 0;

    else if (fngValue <= 80) score += 1;

    else                     score += 2;





    if      (btcRate <= -5) score -= 2;

    else if (btcRate <   0) score -= 1;

    else if (btcRate <   3) score += 1;

    else                    score += 2;





    if      (lsRatio < 0.9) score -= 1;

    else if (lsRatio > 1.1) score += 1;





    if      (kimpRate < 0) score -= 1;

    else if (kimpRate > 2) score += 1;





    var grade, strategy;

    if      (score >= 4)  { grade = "강세장";    strategy = "상승 모멘텀 강함. 단기 추격 매수 가능하나\n분할 전략 권장. 고점 경계하며 익절 구간 설정."; }

    else if (score >= 2)  { grade = "약한 강세"; strategy = "매수 우위 환경이나 확신은 약함.\n분할 매수로 비중 확대 고려. 손절선 설정 필수."; }

    else if (score >= 0)  { grade = "중립 횡보"; strategy = "뚜렷한 방향성 없음. 관망 또는 소규모 포지션.\n돌파 방향 확인 후 진입 권장."; }

    else if (score >= -2) { grade = "약한 약세"; strategy = "매도 우위 환경. 신규 매수 자제.\n보유 포지션 리스크 관리. 반등 시 분할 익절."; }

    else                  { grade = "강한 하락장"; strategy = "시장 전반 위험 신호. 포지션 최소화 또는 관망.\n바닥 확인 전 매수 금지."; }





    var fngLabel = fngValue <= 20 ? "극단적공포" : fngValue <= 40 ? "공포" : fngValue <= 60 ? "중립" : fngValue <= 80 ? "탐욕" : "극단적탐욕";

    var lsLabel  = lsRatio >= 1 ? "롱우세" : "숏우세";





    result += "[ 시장 종합 평가 ]\n장세 : " + grade + "  (종합점수 " + (score >= 0 ? "+" : "") + score + ")\n\n";

    result += "▸ 공포탐욕  : " + fngValue + "  (" + fngLabel + ")\n";

    result += "▸ BTC 24h  : " + rateFmt(btcRate) + "\n";

    result += "▸ 롱숏비율 : " + lsRatio.toFixed(2) + "  (" + lsLabel + ")\n";

    result += "▸ 김치프리 : " + rateFmt(kimpRate) + "\n\n";

    result += "전략 : " + strategy;

  } catch (e) {

    result += "[ 시장 종합 평가 ]\n조회 실패";

  }





  result += "\n" + ZWS;

  result += "■ 비트코인 (해외)\n" + binance_full() + "\n";

  result += "■ " + fear() + "\n";

  result += "■ " + domi() + "\n";

  result += "■ 롱숏비율\n" + sun_rait() + "\n";

  result += "■ 김치프리미엄\n" + kimp() + "\n";

  result += "■ 주요 코인 등락\n" + upbit_all_rate();

  return result;

}





function jeongse() {

  var ZWS    = "\u200b".repeat(800) + "\n";

  var result = "";





  try {

    var usdkrw     = getUsdKrw();

    var nasdaqD    = fetchYahoo("%5EIXIC");

    var spD        = fetchYahoo("%5EGSPC");

    var goldD      = fetchYahoo("GC%3DF");





    var score = 0;

    if      (usdkrw >= 1450) score -= 2;

    else if (usdkrw >= 1400) score -= 1;

    else if (usdkrw >= 1340) score += 1;

    else                     score += 2;





    if      (nasdaqD.rate <= -2) score -= 2;

    else if (nasdaqD.rate <   0) score -= 1;

    else if (nasdaqD.rate <   2) score += 1;

    else                         score += 2;





    if      (spD.rate < -1) score -= 1;

    else if (spD.rate >=  1) score += 1;





    if      (goldD.rate >= 1)  score -= 1;

    else if (goldD.rate <= -1) score += 1;





    var riskLabel, riskDetail, strategy;

    if      (score >= 4)  { riskLabel = "강한 Risk-On (위험선호)";  riskDetail = "글로벌 투자심리 매우 강함. 주식·코인 전반 상승 우호 환경."; strategy = "위험자산 공격적 비중 확대 가능.\n단 과열 신호에 유의하며 익절 구간 사전 설정."; }

    else if (score >= 2)  { riskLabel = "Risk-On 우세";             riskDetail = "글로벌 투자심리 회복 중. 위험자산 완만한 강세."; strategy = "점진적 비중 확대 가능.\n돌발 악재에 대비한 손절선 유지 필수."; }

    else if (score >= 0)  { riskLabel = "중립 (혼조세)";            riskDetail = "뚜렷한 방향성 없이 시장 관망 국면."; strategy = "현금 비중 유지 또는 소규모 포지션.\n주요 지표 방향 확인 후 대응 권장."; }

    else if (score >= -2) { riskLabel = "Risk-Off 우세";            riskDetail = "글로벌 불확실성 증가. 위험회피 심리 확산."; strategy = "위험자산 비중 축소 권장.\n달러·금 등 안전자산 방어 비중 확대 고려."; }

    else                  { riskLabel = "강한 Risk-Off (위험회피)"; riskDetail = "글로벌 공포 심리 극단적. 자산 전반 하락 압력."; strategy = "위험자산 최소화. 현금·금 비중 최대화.\n섣부른 역매수 금지. 바닥 확인 후 대응."; }





    var dolLabel = usdkrw >= 1450 ? "강세(위험회피)" : usdkrw >= 1400 ? "다소 강세" : usdkrw >= 1340 ? "중립" : "약세(위험선호)";





    result += "[ 정세 종합 평가 ]\n" + riskLabel + "  (종합점수 " + (score >= 0 ? "+" : "") + score + ")\n";

    result += riskDetail + "\n\n";

    result += "▸ 달러/원  : " + usdkrw.toFixed(0) + "원  (" + dolLabel + ")\n";

    result += "▸ 나스닥   : " + rateFmt(nasdaqD.rate) + "\n";

    result += "▸ S&P500   : " + rateFmt(spD.rate) + "\n";

    result += "▸ 금       : " + rateFmt(goldD.rate) + "\n\n";

    result += "전략 : " + strategy;

  } catch (e) {

    result += "[ 정세 종합 평가 ]\n조회 실패";

  }





  result += "\n" + ZWS;

  result += "■ 달러 환율\n" + hwanyul() + "\n";

  result += "■ 미국 나스닥\n" + nasdaq() + "\n";

  result += "■ 엔비디아 (AI 기술주)\n" + jongmok("NVDA") + "\n";

  result += "■ 글로벌 투자심리\n" + fear() + "\n";

  result += "■ 글로벌 실시간 이슈\n" + silsigan();

  return result;

}





/* ════════════════════════════════════════════

   15. 경제일정 / 고래 / ETF / 코인알림 / 통계

════════════════════════════════════════════ */





/* ── 명령어 통계 (세션 내 메모리 유지) ─────────── */

var _cmdStats = {};

var _cmdTotal  = 0;

var _cmdStart  = new Date().getTime();


function trackCmd(cmd) {

  _cmdTotal++;

  _cmdStats[cmd] = (_cmdStats[cmd] || 0) + 1;

}


function show_stats() {

  var mins   = Math.floor((new Date().getTime() - _cmdStart) / 60000);

  var result = "[ 명령어 호출 통계 ]\n\n";

  result += "봇 가동 시간 : " + mins + "분\n";

  result += "총 호출 수   : " + _cmdTotal + "회\n\n";

  var arr = [];

  for (var k in _cmdStats) {

    if (_cmdStats.hasOwnProperty(k)) arr.push([k, _cmdStats[k]]);

  }

  arr.sort(function(a, b) { return b[1] - a[1]; });

  result += "[ TOP 10 명령어 ]\n";

  for (var i = 0; i < Math.min(10, arr.length); i++)

    result += (i + 1) + ". " + arr[i][0] + " : " + arr[i][1] + "회\n";

  return result.trim();

}





/* ── 경제 일정 (Forex Factory 주간 캘린더) ────── */

function eco_calendar() {

  try {

    var data  = Utils.getWebText("https://nfs.faireconomy.media/ff_calendar_thisweek.json");

    var items = data.split("},{");

    var result = "[ 이번 주 주요 경제 일정 ]\n\n";

    var count  = 0;

    for (var i = 0; i < items.length && count < 8; i++) {

      var item   = items[i];

      var isHigh = item.indexOf('"High"')   !== -1;

      var isMed  = item.indexOf('"Medium"') !== -1;

      if (!isHigh && !isMed) continue;

      var impact  = isHigh ? "[HIGH]" : "[MED] ";

      var title   = item.indexOf('"title":"')   !== -1 ? item.split('"title":"')[1].split('"')[0]   : "";

      var country = item.indexOf('"country":"') !== -1 ? item.split('"country":"')[1].split('"')[0] : "";

      var dateRaw = item.indexOf('"date":"')    !== -1 ? item.split('"date":"')[1].split('"')[0]    : "";

      var datePart = dateRaw.split("T")[0];

      var timePart = dateRaw.indexOf("T") !== -1

                     ? dateRaw.split("T")[1].split("+")[0].split("-")[0].slice(0, 5) : "";

      var fore    = item.indexOf('"forecast":"') !== -1 ? item.split('"forecast":"')[1].split('"')[0] : "-";

      var prev    = item.indexOf('"previous":"') !== -1 ? item.split('"previous":"')[1].split('"')[0] : "-";

      if (!title) continue;

      result += impact + " [" + country + "] " + title + "\n";

      result += "  일시 : " + datePart + (timePart ? " " + timePart + " UTC" : "") + "\n";

      result += "  예측 : " + (fore || "-") + " | 이전 : " + (prev || "-") + "\n\n";

      count++;

    }

    if (count === 0) return "이번 주 등록된 주요 경제 일정이 없습니다.";

    return result.trim();

  } catch (e) {

    return "경제 일정을 가져올 수 없습니다.";

  }

}





/* ── BTC 고래 감지 (mempool.space 미확인 거래) ── */

function whale_alert() {

  try {

    var btcUsd = parseFloat(

      Utils.getWebText("https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT")

        .split('"price":"')[1].split('"')[0]

    );

    var usdkrw = getUsdKrw();

    var data   = Utils.getWebText("https://mempool.space/api/mempool/recent");

    var parts  = data.split('"value":');

    var whales = [];

    for (var i = 1; i < parts.length; i++) {

      var sat = parseInt(parts[i].split(",")[0].split("}")[0].split("]")[0]);

      if (isNaN(sat) || sat <= 0) continue;

      var btc = sat / 100000000;

      if (btc >= 100) whales.push(btc);

    }

    whales.sort(function(a, b) { return b - a; });

    if (whales.length === 0)

      return "[ 고래 감지 ]\n현재 100 BTC 이상 미확인 거래 없음\n(mempool.space 기준)";

    var result = "[ BTC 고래 감지 ]\n(100 BTC+ 미확인 거래)\n\n";

    for (var k = 0; k < Math.min(5, whales.length); k++) {

      var usd = whales[k] * btcUsd;

      result += (k + 1) + ". " + numFmt(whales[k].toFixed(2)) + " BTC\n";

      result += "   ≈ $" + numFmt(Math.round(usd)) + "\n";

      result += "   ≈ " + numberToKorean(Math.round(usd * usdkrw)) + "원\n\n";

    }

    return result.trim();

  } catch (e) {

    return "고래 알림을 가져올 수 없습니다.";

  }

}





/* ── 코인니스 중요 속보 알림 (키워드 강조) ──────── */

function coin_alert() {

  try {

    var data     = Utils.getWebText("https://api.coinness.com/feed/v1/breaking-news");

    var items    = data.split("},");

    var keywords = ["BTC","ETH","SEC","ETF","연준","FED","금리","트럼프","비트코인",

                    "이더리움","규제","해킹","폭락","급등","전쟁","위기","반감기","긴급"];

    var result   = "[ 코인니스 속보 알림 ]\n\n";

    var count    = 0;

    for (var i = 0; i < items.length && count < 8; i++) {

      if (items[i].indexOf('"title"') === -1) continue;

      var raw   = items[i].split('"title"')[1].split(":")[1];

      var title = raw.split('"content"')[0].slice(0, -2).replace(/^"/, "").replace(/"$/, "");

      if (!title || title.length < 3) continue;

      var hot = false;

      for (var k = 0; k < keywords.length; k++) {

        if (title.indexOf(keywords[k]) !== -1) { hot = true; break; }

      }

      result += (count + 1) + ". " + (hot ? "★ " : "") + title + "\n\n";

      count++;

    }

    if (count === 0) return "[ 코인니스 속보 ]\n최신 뉴스를 불러올 수 없습니다.";

    return result.replace(/\\/g, "").trim();

  } catch (e) {

    return "코인니스 속보를 가져올 수 없습니다.";

  }

}





/* ── 비트코인 현물 ETF ───────────────────────── */

function btc_etf() {

  var etfs = [

    ["IBIT", "블랙록    "], ["FBTC", "피델리티  "],

    ["GBTC", "그레이스케"], ["ARKB", "ARK21     "],

    ["BITB", "비트와이즈"]

  ];

  var result = "[ 비트코인 현물 ETF ]\n\n";

  for (var i = 0; i < etfs.length; i++) {

    try {

      var d = fetchYahoo(etfs[i][0]);

      result += etfs[i][1] + " : $" + numFmt(d.cur.toFixed(2)) + " (" + rateFmt(d.rate) + ")\n";

    } catch (e) { result += etfs[i][1] + " : 조회 실패\n"; }

  }

  return result.trim();

}





/* ── 이더리움 현물 ETF ───────────────────────── */

function eth_etf() {

  var etfs = [

    ["ETHA", "블랙록(ETH)   "], ["FETH", "피델리티(ETH) "],

    ["CETH", "21쉐어즈(ETH) "], ["ETHV", "반에크(ETH)   "],

    ["EZET", "프랭클린(ETH) "]

  ];

  var result = "[ 이더리움 현물 ETF ]\n\n";

  for (var i = 0; i < etfs.length; i++) {

    try {

      var d = fetchYahoo(etfs[i][0]);

      result += etfs[i][1] + " : $" + numFmt(d.cur.toFixed(2)) + " (" + rateFmt(d.rate) + ")\n";

    } catch (e) { result += etfs[i][1] + " : 조회 실패\n"; }

  }

  return result.trim();

}





/* ════════════════════════════════════════════

   16. 청산맵 / RSI·MACD / 기준금리 / 페드워치 / 금리차

════════════════════════════════════════════ */





/* ── 선물 포지션 현황 (바이낸스 / allForceOrders 폐지 → OI+롱숏 대체) ── */

function liquidation_map() {

  try {

    // 현재 미결제약정

    var oiData  = Utils.getWebText("https://fapi.binance.com/fapi/v1/openInterest?symbol=BTCUSDT");

    var oiVal   = parseFloat(oiData.split('"openInterest":"')[1].split('"')[0]);


    // 1시간 전 미결제약정 (최근 2건 → 변화량 계산)

    var oiHist  = Utils.getWebText("https://fapi.binance.com/futures/data/openInterestHist?symbol=BTCUSDT&period=1h&limit=2");

    var oiPrev  = parseFloat(oiHist.split('"sumOpenInterestValue":"')[1].split('"')[0]);

    var oiCur   = parseFloat(oiHist.split('"sumOpenInterestValue":"')[2].split('"')[0]);

    var oiChg   = oiCur - oiPrev;


    // 현재 BTC 가격 (OI를 달러로 환산)

    var btcData = Utils.getWebText("https://fapi.binance.com/fapi/v1/ticker/price?symbol=BTCUSDT");

    var btcPrc  = parseFloat(btcData.split('"price":"')[1].split('"')[0]);

    var oiUsd   = oiVal * btcPrc;


    // 롱/숏 비율 (최근 1시간)

    var lsData  = Utils.getWebText("https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=BTCUSDT&period=1h&limit=1");

    var longR   = parseFloat(lsData.split('"longAccount":"')[1].split('"')[0]) * 100;

    var shortR  = parseFloat(lsData.split('"shortAccount":"')[1].split('"')[0]) * 100;

    var lsRatio = parseFloat(lsData.split('"longShortRatio":"')[1].split('"')[0]);


    var oiB   = (oiUsd / 1e9).toFixed(2);

    var chgM  = (oiChg / 1e6).toFixed(0);

    var chgSign = oiChg >= 0 ? "+" : "";


    var result = "[ BTC 선물 포지션 현황 ]\n(바이낸스 기준)\n\n";

    result += "미결제약정 : $" + oiB + "B\n";

    result += "1시간 변화 : " + chgSign + chgM + "M\n\n";

    result += "롱 비율 : " + longR.toFixed(2) + "%\n";

    result += "숏 비율 : " + shortR.toFixed(2) + "%\n";

    result += "롱/숏 비율 : " + lsRatio.toFixed(4) + "\n\n";


    if      (longR >= 60) result += "롱이 압도적으로 많습니다\n뚝배기 조심!";

    else if (longR >= 55) result += "롱 포지션 다수. 단기 조정 주의";

    else if (shortR >= 60) result += "숏이 압도적으로 많습니다\n숏스퀴즈 주의!";

    else if (shortR >= 55) result += "숏 포지션 다수. 반등 가능성";

    else                   result += "롱/숏 균형 상태";

    return result;

  } catch (e) {

    return "포지션 정보를 가져올 수 없습니다.";

  }

}





/* ── BTC RSI / MACD (일봉, 바이낸스 Kline) ──────── */

function rsi_macd() {

  try {

    var raw    = Utils.getWebText("https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1d&limit=50");

    var lines  = raw.split("],[");

    var closes = [];

    for (var i = 0; i < lines.length; i++) {

      var c = parseFloat(lines[i].split(",")[4].replace(/"/g, "")); // 종가 = index 4 (따옴표 제거)

      if (!isNaN(c)) closes.push(c);

    }

    if (closes.length < 30) return "[ 보조지표 ]\n데이터 부족";


    // ─ RSI(14) Wilder 스무딩

    var ag = 0, al = 0;

    for (var r = 1; r <= 14; r++) {

      var d = closes[r] - closes[r - 1];

      if (d > 0) ag += d; else al -= d;

    }

    ag /= 14; al /= 14;

    for (var r2 = 15; r2 < closes.length; r2++) {

      var d2 = closes[r2] - closes[r2 - 1];

      ag = (ag * 13 + (d2 > 0 ? d2 : 0)) / 14;

      al = (al * 13 + (d2 < 0 ? -d2 : 0)) / 14;

    }

    var rsi = al === 0 ? 100 : 100 - (100 / (1 + ag / al));


    // ─ MACD (12, 26, 9)

    var k12 = 2/13, k26 = 2/27, k9 = 2/10;

    var s12 = 0, s26 = 0;

    for (var p = 0; p < 26; p++) {

      if (p < 12) s12 += closes[p];

      s26 += closes[p];

    }

    var e12 = s12 / 12, e26 = s26 / 26;

    var macdArr = [];

    for (var m = 1; m < closes.length; m++) {

      e12 = closes[m] * k12 + e12 * (1 - k12);

      e26 = closes[m] * k26 + e26 * (1 - k26);

      if (m >= 25) macdArr.push(e12 - e26);

    }

    var sig = macdArr[0];

    for (var n = 1; n < macdArr.length; n++) sig = macdArr[n] * k9 + sig * (1 - k9);

    var macdVal = macdArr[macdArr.length - 1] || 0;

    var histVal = macdVal - sig;

    var rsiLabel = rsi >= 70 ? "과매수 ▲" : rsi <= 30 ? "과매도 ▼" : "중립";

    var macdDir  = histVal > 0 ? "상승 모멘텀" : "하락 모멘텀";


    return "[ BTC 보조지표 (일봉) ]\n\n"

      + "RSI(14)    : " + rsi.toFixed(1) + "  (" + rsiLabel + ")\n\n"

      + "MACD       : " + (macdVal >= 0 ? "+" : "") + macdVal.toFixed(1) + "\n"

      + "시그널(9)  : " + sig.toFixed(1) + "\n"

      + "히스토그램 : " + (histVal >= 0 ? "+" : "") + histVal.toFixed(1) + "\n"

      + "추세       : " + macdDir + "\n\n"

      + "(RSI 70+ 과매수 / RSI 30- 과매도)";

  } catch (e) {

    return "보조지표를 계산할 수 없습니다.";

  }

}





/* ── 주요국 기준금리 현황 ─────────────────────── */

// ★ FOMC·한은 결정 후 아래 _rates 값을 직접 수정하세요

var _rates = {

  fed: { rate: "4.25~4.50", mid: 4.375, upd: "2024-12" },

  bok: { rate: "2.75",      mid: 2.75,  upd: "2025-02" },

  ecb: { rate: "3.15",      mid: 3.15,  upd: "2024-12" },

  boj: { rate: "0.50",      mid: 0.50,  upd: "2025-01" },

  boe: { rate: "4.75",      mid: 4.75,  upd: "2024-11" }

};


function interest_rates() {

  var r   = _rates;

  var gap = r.fed.mid - r.bok.mid;

  var cap = gap >= 2.0 ? "강함 (자본유출 위험)" : gap >= 1.0 ? "보통" : "낮음";

  var result = "[ 주요국 기준금리 현황 ]\n\n";

  result += "미국(Fed)  : " + r.fed.rate + "%  (" + r.fed.upd + ")\n";

  result += "한국(BOK)  : " + r.bok.rate + "%  (" + r.bok.upd + ")\n";

  result += "유럽(ECB)  : " + r.ecb.rate + "%  (" + r.ecb.upd + ")\n";

  result += "일본(BOJ)  : " + r.boj.rate + "%  (" + r.boj.upd + ")\n";

  result += "영국(BOE)  : " + r.boe.rate + "%  (" + r.boe.upd + ")\n\n";

  result += "한미 금리차 : " + (gap >= 0 ? "+" : "") + gap.toFixed(2) + "%p\n";

  result += "자본유출압력: " + cap + "\n\n";

  result += "(FOMC/한은 결정 후 _rates 직접 수정)";

  return result;

}





/* ── CME 페드워치 / FOMC 예정일 ─────────────────── */

// ★ 연초에 해당 연도 FOMC 일정으로 업데이트

var _fomcDates = [

  "2026-01-28","2026-03-18","2026-04-29",

  "2026-06-17","2026-07-29","2026-09-16",

  "2026-10-28","2026-12-09"

];


function fed_watch() {

  var now      = Date.now();

  var upcoming = [];

  for (var i = 0; i < _fomcDates.length; i++) {

    if (new Date(_fomcDates[i]).getTime() > now) upcoming.push(_fomcDates[i]);

  }

  var result = "[ CME 페드워치 / FOMC 일정 ]\n\n";

  result += "현재 Fed 금리 : " + _rates.fed.rate + "%\n\n";

  result += "[ 예정 FOMC 회의 ]\n";

  for (var j = 0; j < Math.min(4, upcoming.length); j++) {

    result += (j === 0 ? "▶ " : "   ") + upcoming[j] + "\n";

  }

  if (upcoming.length === 0) result += "예정 일정 없음 (_fomcDates 업데이트 필요)\n";

  result += "\n금리 결정 확률은\ncmegroup.com/fedwatch 참고";

  return result;

}





/* ── 장단기 금리차 (경기침체 지표) ──────────────── */

function yield_spread() {

  try {

    var t10     = fetchYahoo("%5ETNX"); // 10년물

    var t3m     = fetchYahoo("%5EIRX"); // 13주(3개월)

    var sp10_3m = t10.cur - t3m.cur;

    var result  = "[ 미국 장단기 금리차 ]\n\n";

    result += "10년물 : " + t10.cur.toFixed(2) + "%\n";

    result += " 3개월 : " + t3m.cur.toFixed(2) + "%\n";

    // 2년물 추가 시도 (Yahoo ^TWO) - 값 범위 검증 포함

    try {

      var t2     = fetchYahoo("%5ETWO");

      if (t2.cur > 0 && t2.cur < 15) { // 국채 수익률 정상 범위 확인

        var sp10_2 = t10.cur - t2.cur;

        result += " 2년물 : " + t2.cur.toFixed(2) + "%\n";

        result += "\n10Y - 2Y : " + (sp10_2 >= 0 ? "+" : "") + sp10_2.toFixed(2) + "%p";

        result += "  " + (sp10_2 < 0 ? "[역전!]" : "[정상]") + "\n";

      }

    } catch (e2) {}

    result += "10Y - 3M : " + (sp10_3m >= 0 ? "+" : "") + sp10_3m.toFixed(2) + "%p";

    result += "  " + (sp10_3m < 0 ? "[역전!]" : "[정상]") + "\n\n";

    if (sp10_3m < 0)

      result += "장단기 금리 역전!\n경기침체 전조 신호\n(역전 후 평균 12-18개월 내 침체)";

    else

      result += "금리 곡선 정상 (침체 위험 낮음)";

    return result;

  } catch (e) {

    return "금리차 정보를 가져올 수 없습니다.";

  }

}





/* ════════════════════════════════════════════

   13. 한국어 코인명 매핑 (업비트 상장 기준)

════════════════════════════════════════════ */





// 한국어 코인명 → 업비트 심볼 매핑

var koreanCoinMap = {

  "비트코인": "BTC", "이더리움": "ETH", "이더리움클래식": "ETC",

  "리플": "XRP", "비트코인캐시": "BCH", "퀀텀": "QTUM",

  "비트코인골드": "BTG", "이오스": "EOS", "아이콘": "ICX",

  "트론": "TRX", "엘프": "ELF", "카이버네트워크": "KNC",

  "골렘": "GLM", "질리카": "ZIL", "왁스": "WAXP",

  "파워렛저": "POWR", "루프링": "LRC", "스팀": "STEEM",

  "스트라티스": "STRAX", "제로엑스": "ZRX", "어거": "REP",

  "스테이터스네트워크토큰": "SNT", "에이다": "ADA",

  "베이직어텐션토큰": "BAT", "쎄타토큰": "THETA",

  "웨이브": "WAVES", "체인링크": "LINK", "엔진": "ENJ",

  "비체인": "VET", "메탈": "MTL", "아이오에스티": "IOST",

  "비트코인에스브이": "BSV", "오브스": "ORBS", "쎄타퓨엘": "TFUEL",

  "앵커": "ANKR", "크로노스": "CRO", "칠리즈": "CHZ",

  "무비블록": "MBL", "코스모스": "ATOM", "헤데라": "HBAR",

  "메디블록": "MED", "밀크": "MLK", "에스티피": "STPT",

  "샌드박스": "SAND", "하이브": "HIVE", "카바": "KAVA",

  "테조스": "XTZ", "보라": "BORA",

  "저스트": "JST", "토카막네트워크": "TON", "폴카닷": "DOT",

  "알파쿼크": "AQT", "메타디움": "META", "도지코인": "DOGE",

  "히포크랏": "HUM", "스트라이크": "STRK",

  "플로우": "FLOW", "엑시인피니티": "AXS", "스택스": "STX",

  "이캐시": "XEC", "솔라나": "SOL", "에이브": "AAVE",

  "알고랜드": "ALGO", "니어프로토콜": "NEAR", "아발란체": "AVAX",

  "셀로": "CELO", "스테픈": "GMT", "앱토스": "APT",

  "시바이누": "SHIB", "마스크네트워크": "MASK", "아비트럼": "ARB",

  "수이": "SUI", "더그래프": "GRT", "블러": "BLUR",

  "이뮤터블엑스": "IMX", "세이": "SEI", "미나": "MINA",

  "크레딧코인": "CTC", "아스타": "ASTR", "스페이스아이디": "ID",

  "맨틀": "MNT", "아카시네트워크": "AKT", "제타체인": "ZETA",

  "온도파이낸스": "ONDO", "레이어제로": "ZRO", "블라스트": "BLAST",

  "주피터": "JUP", "이더리움네임서비스": "ENS", "그래비티": "G",

  "펜들": "PENDLE", "유에스디코인": "USDC", "웜홀": "W",

  "인젝티브": "INJ", "유니스왑": "UNI",

  "페페": "PEPE", "봉크": "BONK", "렌더토큰": "RENDER",

  "무브먼트": "MOVE", "바나": "BANANA", "폴리곤": "MATIC",

  "디센트럴랜드": "MANA", "메이커": "MKR", "스시스왑": "SUSHI",

  "컴파운드": "COMP", "리도다오": "LDO", "옵티미즘": "OP",

  "클레이튼": "KLAY", "스텔라루멘": "XLM",

  "온톨로지": "ONT", "네오": "NEO", "넴": "XEM",

  "다이": "DAI", "테더": "USDT", "비앤비": "BNB",

  "도트": "DOT", "링크": "LINK",

  "아톰": "ATOM", "솔": "SOL",

  "니어": "NEAR", "알고": "ALGO", "스텍스": "STX",

  "플로": "FLOW", "쉽": "SHIB", "도지": "DOGE",

  "비트": "BTC", "이더": "ETH", "비캐": "BCH",

  "이클": "ETC", "아이씨엑스": "ICX"

};





/* ════════════════════════════════════════════

   14. 메인 진입점

════════════════════════════════════════════ */





var LOCAL_AI_SERVER = "http://192.168.0.8:3000";

var LOCAL_AI_URL = LOCAL_AI_SERVER + "/ask?format=text&question=";

var LOCAL_AI_SCRIPT_VERSION = "local-only-20260614-v2";


function askLocalAi(question) {

  var url = LOCAL_AI_URL + encodeURIComponent(question);

  var answer;

  try {

    answer = String(Utils.getWebText(url));

  } catch (firstError) {

    try {

      Utils.getWebText(LOCAL_AI_SERVER + "/ping");

      throw "[" + LOCAL_AI_SCRIPT_VERSION + "] 로컬 AI 처리 시간이 길어졌습니다. 잠시 후 다시 질문해 주세요.";

    } catch (healthError) {

      if (String(healthError).indexOf("로컬 AI 처리 시간이") !== -1) {

        throw healthError;

      }

      throw "[" + LOCAL_AI_SCRIPT_VERSION + "] PC 서버에 연결할 수 없습니다. 주소: 192.168.0.8:3000";

    }

  }

  answer = answer.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "");

  answer = answer.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");

  answer = answer.replace(/<br\s*\/?>/gi, "\n");

  answer = answer.replace(/<\/p>/gi, "\n");

  answer = answer.replace(/<\/div>/gi, "\n");

  answer = answer.replace(/<[^>]*>/g, "");

  answer = answer.replace(/&nbsp;/gi, " ");

  answer = answer.replace(/&lt;/gi, "<");

  answer = answer.replace(/&gt;/gi, ">");

  answer = answer.replace(/&quot;/gi, "\"");

  answer = answer.replace(/&#39;/gi, "'");

  answer = answer.replace(/&amp;/gi, "&");

  answer = answer.replace(/^[ \t]+|[ \t]+$/gm, "");

  answer = answer.replace(/\n{3,}/g, "\n\n");

  return answer.trim();

}



function response(room, msg, sender, isGroupChat, replier, imageDB, packageName) {

  var m = msg.toLowerCase().trim();

  var mOrig = msg.trim();



  // 사용법: ai 질문내용

  if (m === "ai") {

    replier.reply("사용법: ai 질문내용\n예: ai 비트코인이 무엇인지 알려줘\n진단: ai 버전 / ai 연결확인");

    return;

  }

  if (m === "ai 버전") {

    replier.reply("태블릿 AI 스크립트: " + LOCAL_AI_SCRIPT_VERSION);

    return;

  }

  if (m === "ai 연결확인") {

    try {

      var pingResult = String(Utils.getWebText(LOCAL_AI_SERVER + "/ping")).trim();

      replier.reply("[" + LOCAL_AI_SCRIPT_VERSION + "] PC 서버 연결 성공\n" + pingResult);

    } catch (pingError) {

      replier.reply("[" + LOCAL_AI_SCRIPT_VERSION + "] PC 서버 연결 실패\n" + String(pingError));

    }

    return;

  }



  if (m.indexOf("ai ") === 0) {

    var aiQuestion = mOrig.substring(mOrig.indexOf(" ") + 1).trim();

    if (aiQuestion.length === 0) {

      replier.reply("질문 내용을 입력해 주세요.");

      return;

    }

    try {

      replier.reply(askLocalAi(aiQuestion));

    } catch (e) {

      replier.reply(String(e).replace(/^Error:\s*/, ""));

    }

    return;

  }





  // ① 한국어 코인명 → 업비트 상세 조회

  if (koreanCoinMap.hasOwnProperty(mOrig)) {

    try { trackCmd(mOrig); replier.reply(upbit_price("KRW-" + koreanCoinMap[mOrig])); }

    catch (e) { replier.reply("조회 중 오류가 발생했습니다."); }

    return;

  }





  // ② 영문 심볼 명령어 (업비트 가격 조회)

  for (var i = 0; i < cname.length; i++) {

    if (m === cname[i].toLowerCase()) {

      try { trackCmd(m); replier.reply(upbit_price("KRW-" + cname[i])); }

      catch (e) { replier.reply("조회 중 오류가 발생했습니다."); }

      return;

    }

  }





  var result;

  try {

    switch (m) {

      // ── 시세 ──────────────────────────────────

      case "시세":       result = coin_summary(); break;

      case "비트등락":   result = rate_c("btc");   break;

      case "이더등락":   result = rate_c("eth");   break;

      case "솔라나등락": result = rate_c("sol");   break;

      case "리플등락":   result = rate_c("xrp");   break;

      case "도지등락":   result = rate_c("doge");  break;

      case "트럼프":     result = rate_c("trump"); break;

      case "k": case "케이": result = binance();   break;

      case "e":          result = binance_e();     break;

      case "믿":         result = binance() + " // " + binance_e(); break;

      case "바낸":       result = binance_full();  break;

      case "김프":       result = kimp();     break;

      case "촉":         result = upbit_all_price(); break;

      case "등락":       result = upbit_all_rate();  break;

      case "통":         result = rate_c("btc") + "\n\n" + upbit_all_price(); break;

      // ── 코인 시장 분석 ─────────────────────────

      case "맫":

        replier.reply("시장 데이터 조회 중... 잠시만 기다려주세요.");

        result = current_situation(); break;

      case "선":         result = sun_rait();      break;

      case "펀딩":       result = funding_rate();  break;

      case "공포지수":   result = fear();          break;

      case "공포추이":   result = fear_trend();    break;

      case "도미":       result = domi();          break;

      case "시총":       result = market_cap();    break;

      case "반감기":     result = halving();       break;

      case "해시":       result = btc_hash();      break;

      case "상승":       result = upbit_top("gain"); break;

      case "하락":       result = upbit_top("loss"); break;

      // ── 글로벌 경제 ────────────────────────────

      case "목":

        replier.reply("세계 정세 조회 중... 잠시만 기다려주세요.");

        result = jeongse(); break;

      case "증시":

        replier.reply("세계 증시 조회 중... 잠시만 기다려주세요.");

        result = world_market(); break;

      case "기술주":

        replier.reply("기술주 조회 중... 잠시만 기다려주세요.");

        result = major_stocks(); break;

      case "원자재":

        replier.reply("원자재 시세 조회 중...");

        result = commodities(); break;

      case "국내주":

        replier.reply("국내 주요 주식 조회 중... 잠시만 기다려주세요.");

        result = korean_stocks(); break;

      case "나닥":       result = nasdaq();         break;

      case "엔비디아":   result = jongmok("NVDA");  break;

      case "애플":       result = jongmok("AAPL");  break;

      case "삼전등락":   result = jongmok_kr("005930.KS"); break;

      case "채권":       result = bonds();          break;

      case "한국증시":   result = korean_market();  break;

      case "코스피상승": result = kospi_top("KOSPI",  "rise"); break;

      case "코스피하락": result = kospi_top("KOSPI",  "fall"); break;

      case "코스닥상승": result = kospi_top("KOSDAQ", "rise"); break;

      case "코스닥하락": result = kospi_top("KOSDAQ", "fall"); break;

      case "달러":       result = hwanyul();        break;

      case "환율":       result = multi_exchange(); break;

      case "가스":       result = eth_gas();        break;

      // ── 뉴스 ──────────────────────────────────

      case "뉴스":       result = silsigan();       break;

      case "정보":       result = choi_sin();       break;

      case "상세뉴스":   result = coinpan_info();   break;

      case "코뉴":       result = coin_news();      break;

      case "검색어":     result = trending();       break;

      // ── 날씨 / 생활 ────────────────────────────

      case "날씨":       result = weather();        break;

      case "주간날씨":   result = weekly_weather(); break;

      case "미세먼지":   result = air_quality();    break;

      case "지금":       result = now_time();       break;

      case "세계시간":   result = world_time();     break;

      // ── 재미 ──────────────────────────────────

      case "장세":       result = jangse(sender);   break;

      case "출석":

      case "운세":       result = attendance(sender); break;

      case "올코":       result = allco(sender);    break;

      case "뭐먹":       result = muk(sender);      break;

      case "코디":       result = codi(sender);     break;

      case "로또":       result = lotto();          break;

      case "명언":       result = quote_of_day();   break;

      case "주사위":     result = roll_dice();      break;

      case "동전":       result = coin_flip();      break;

      case "퇴근":       result = "오늘도 수고!";  break;

      case "방제":       result = room + "," + sender; break;

      case "석우":       result = seokwoo();        break;

      case "공포":       result = gongpo();         break;

      // ── 신규 기능 ─────────────────────────────

      case "경제일정":

        replier.reply("경제 일정 조회 중... 잠시만 기다려주세요.");

        result = eco_calendar(); break;

      case "고래":

        replier.reply("고래 트랜잭션 감지 중...");

        result = whale_alert(); break;

      case "알림":        result = coin_alert();  break;

      case "비트etf":

        replier.reply("비트코인 ETF 조회 중...");

        result = btc_etf(); break;

      case "이더etf":

        replier.reply("이더리움 ETF 조회 중...");

        result = eth_etf(); break;

      case "통계":        result = show_stats();  break;

      // ── 금융 심화 ─────────────────────────────

      case "청산":

      case "뚝배기":

        replier.reply("청산 데이터 조회 중...");

        result = liquidation_map(); break;

      case "rsi":

      case "macd":

      case "보조지표":

        replier.reply("보조지표 계산 중...");

        result = rsi_macd(); break;

      case "금리":

      case "기준금리":   result = interest_rates(); break;

      case "페드워치":

      case "금리예측":   result = fed_watch(); break;

      case "금리차":

      case "침체지표":   result = yield_spread(); break;

      // ── 명령어 목록 ────────────────────────────

      case "도움":

      case "명령어":

        result = "[ 시세 관련 ]\n비트등락, 이더등락, 솔라나등락,\n리플등락, 도지등락, 등락\nK, E, 케이, 바낸, 김프\n촉, 통, 각 코인 이름\n\n"

          + "[ 코인 시장 분석 ]\n맫, 목, 상승, 하락\n선, 펀딩, 공포지수, 공포추이\n도미, 시총, 반감기, 해시\n\n"

          + "[ 한국 주식 ]\n한국증시, 국내주\n코스피상승, 코스피하락\n코스닥상승, 코스닥하락\n삼전등락\n\n"

          + "[ 글로벌 경제 ]\n증시, 기술주, 채권, 원자재\n나닥, 엔비디아, 애플\n달러, 환율\n\n"

          + "[ 뉴스 ]\n뉴스, 상세뉴스, 정보, 코뉴\n검색어\n\n"

          + "[ 날씨 / 생활 ]\n날씨, 주간날씨, 미세먼지\n지금, 세계시간, 가스\n\n"

          + "[ 재미 ]\n장세, 출석, 운세, 올코,\n뭐먹, 코디, 로또, 명언\n주사위, 동전, 퇴근\n\n"

          + "[ 신규 기능 ]\n경제일정, 고래, 알림\n비트ETF, 이더ETF, 통계\n\n"

          + "[ 금융 심화 ]\n청산, 뚝배기\nRSI, MACD, 보조지표\n금리, 기준금리\n페드워치, 금리예측\n금리차, 침체지표";

        break;

      default:

        return; // 해당 없는 메시지 무시

    }

  } catch (e) {

    replier.reply("명령어 처리 중 오류가 발생했습니다.");

    return;

  }





  if (result !== undefined) { trackCmd(m); replier.reply(result); }

}





// 액티비티 생명주기 (필수)

function onCreate(savedInstanceState, activity) {

  var tv = new android.widget.TextView(activity);

  tv.setText("Hello, World!");

  tv.setTextColor(android.graphics.Color.DKGRAY);

  activity.setContentView(tv);

}

function onStart(activity)  {}

function onResume(activity) {}

function onPause(activity)  {}

function onStop(activity)   {}
