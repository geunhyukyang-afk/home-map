/* 이집볼까 법령 기준표. 대출, 세금, 비용 계산에 쓰는 숫자를 한 곳에 모은다.
   loan.js, tax.js, buy-fee.js와 화면의 물음표가 이 표를 읽는다. 숫자를 고칠 때는 이 파일만 고치고 from(시행일), law(근거), src(출처), seen(원문을 확인한 날)을 함께 고친다.
   state: ok 원문 확인, wait 확인 전(예정이거나 아직 고시되지 않음. 계산에는 지금 값을 쓴다)
   날마다 모으는 금리(app/facts/rates.json)는 apply()로 금리 항목만 덮어쓴다. 모양이 틀리거나 비면 이 표의 값을 그대로 쓴다. 돈은 만원, 금리는 연 %. */
(function(root){
'use strict';
const T={
 room:{name:'방 공제(소액임차인이 먼저 받는 돈)',v:{seoul:5500,crowd:4800,metro:2800,rest:2500},say:'서울 5,500만, 수도권 과밀억제권역과 세종·용인·화성·김포 4,800만, 광역시와 안산·광주·파주·이천·평택 2,800만, 그 밖 2,500만',
  from:'2023-02-21',law:'주택임대차보호법 시행령 제10조',src:'https://law.go.kr/lsLinkCommonInfo.do?lspttninfSeq=130113',seen:'2026-12-25',state:'ok'},
 stress:{name:'은행 심사 때 더하는 금리',v:{cap:3,local:.75,localAfter:1.5,localUntil:'2027-06-30'},say:'수도권과 규제지역 3.0%포인트, 지방 0.75%포인트(2027.6.30까지)',
  from:'2025-10-16',law:'금융위원회 2025-10-15 대책, 2026-12-10 가계부채 점검회의',src:'https://www.fsc.go.kr/no010101',seen:'2026-12-25',state:'ok',
  wait:'2027년 상반기에 쓸 기준 금리는 은행연합회가 12월 말에 고시해요. 고시 전이라 지금 값으로 계산해요.'},
 bankCap:{name:'은행 주택담보대출 최대 금액(수도권과 규제지역)',v:[[150000,60000],[250000,40000],[Infinity,20000]],say:'집값 15억 이하 6억, 25억 이하 4억, 넘으면 2억',
  from:'2025-10-16',law:'금융위원회 2025-10-15 주택시장 안정화 대책',src:'https://fsc.go.kr/no040101?cnId=2914',seen:'2026-12-23',state:'ok'},
 bankLtv:{name:'은행이 집값에서 빌려주는 비율',v:{reg:.4,regNeed:.6,needInc:9000,needPrice:90000,open:.7,first:.7,firstLocal:.8,firstTop:60000,dsr:40},say:'규제지역 40%(서민·실수요자 60%), 그 밖 70%, 생애최초 70%(지방 80%, 6억까지), 갚는 돈은 연소득의 40%까지',
  from:'2025-10-16',law:'은행업감독규정 별표 6, 금융위원회 2025-10-15 대책',src:'https://fsc.go.kr/no040101?cnId=2914',seen:'2026-12-27',state:'ok'},
 didim:{name:'디딤돌 금리',v:[[2000,'2천만 이하',[2.85,2.95,3.05,3.10]],[4000,'2천만~4천만',[3.20,3.30,3.40,3.45]],[7000,'4천만~7천만',[3.55,3.65,3.75,3.80]],[8500,'7천만~8천5백만',[3.90,4.00,4.10,4.15]]],say:'연소득과 갚는 기간에 따라 연 2.85%~4.15%',
  from:'2026-12',law:'주택도시기금 운용계획',src:'https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030101.jsp',seen:'2026-12-23',state:'ok',daily:1},
 didimTerm:{name:'디딤돌 조건',v:{inc:6000,incFirst:7000,incWed:8500,wedOne:6000,price:50000,priceBig:60000,area:85,lim:20000,limFirst:24000,limBig:32000,soloAge:30,soloPrice:30000,soloArea:60,soloLim:15000,soloLimFirst:20000,ltv:.7,ltvFirstLocal:.8,dti:.6,localOff:.2,spareInc:4000,sparePrice:30000,babyPrice:90000,babyLim:40000},say:'부부 합산 연소득 6,000만(생애최초·2자녀 7,000만, 신혼 8,500만) 이하, 순자산 5.11억 이하, 집값 5억(신혼·2자녀 6억) 이하, 최대 2억(생애최초 2.4억, 신혼·2자녀 3.2억). 혼자 명의는 3억·60㎡ 이하 집에 1.5억(생애최초 2억)',
  from:'2026-01-01',law:'주택도시기금 대출 안내',src:'https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030101.jsp',seen:'2026-12-24',state:'ok'},
 baby:{name:'신생아 특례 디딤돌 금리',v:[[2000,[1.8,1.9,2.0,2.05],[1.3,1.4,1.5,1.6]],[4000,[2.15,2.25,2.35,2.4],[1.6,1.7,1.8,1.9]],[6000,[2.4,2.5,2.6,2.65],[1.9,2.0,2.1,2.2]],[7500,[2.65,2.75,2.85,2.9],[2.2,2.3,2.4,2.5]],[8500,[2.65,2.75,2.85,2.9],[2.55,2.65,2.75,2.85]],[10000,[2.9,3.0,3.1,3.2],[2.55,2.65,2.75,2.85]],[13000,[3.2,3.3,3.4,3.5],[2.9,3.0,3.1,3.2]],[15000,[3.5,3.6,3.7,3.8],[3.25,3.35,3.45,3.55]],[17000,[3.85,3.95,4.05,4.15],[3.6,3.7,3.8,3.9]],[20000,[4.2,4.3,4.4,4.5],[4.0,4.1,4.2,4.3]]],say:'2년 안에 아이가 태어난 집. 소득과 기간에 따라 특례금리 5년',
  from:'2026-12',law:'주택도시기금 운용계획',src:'https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030801.jsp',seen:'2026-12-24',state:'ok',daily:1},
 asset:{name:'기금 대출 순자산 기준',v:{buy:51100,rent:34500},say:'집을 살 때 5억 1,100만, 전세 3억 4,500만 이하(2026년도)',
  from:'2026-01-01',law:'주택도시기금 대출 안내(해마다 바뀜)',src:'https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030101.jsp',seen:'2026-12-24',state:'ok',
  wait:'2027년도 기준은 아직 나오지 않았어요.'},
 bogeum:{name:'보금자리론 금리(아낌e)',v:[[10,5.00],[15,5.10],[20,5.15],[30,5.20],[40,5.25],[50,5.30]],say:'갚는 기간에 따라 연 5.00%~5.30%',
  from:'2026-12',law:'한국주택금융공사 상품 안내',src:'https://www.hf.go.kr/ko/interest-rate-guidance.do',seen:'2026-12-23',state:'ok',daily:1},
 creditMin:{name:'보금자리론 신용점수 조건',v:{nice:271,lessTo:614,less:.1},say:'나이스 점수 271점부터 받을 수 있어요. 271~614점이면 집값에서 빌려주는 비율이 10%포인트 낮아져요. 연체 같은 신용정보가 남아 있으면 받을 수 없어요.',
  from:'2026-12-25',law:'한국주택금융공사 보금자리론 상품 안내(신용평가, 대출 한도)',src:'https://bank.hf.go.kr',seen:'2026-12-25',state:'ok',daily:1},
 // 계산에는 쓰지 않는다. 신용점수를 넣은 사람에게 참고 범위로만 보인다. 공시 달에서 여섯 달이 지나면 화면에서 숨긴다.
 creditRate:{name:'신용점수 구간별 은행 주택담보대출 금리(참고)',v:{pub:'2026-11',of:'2026-10',cut:[951,901,851,801,751,701,651,601,0],banks:[['NH농협은행','KCB',[5.16,5.20,5.25,5.28,5.32,5.35,5.36,5.14,5.20]],['신한은행','KCB',[5.12,5.15,5.19,5.28,5.28,5.37,5.73,5.64,5.43]],['우리은행','KCB',[4.84,4.88,4.89,5.09,4.93,4.97,4.91,5.09,5.11]],['SC제일은행','KCB',[5.13,5.18,5.16,5.24,5.20,5.22,5.20,5.25,5.23]],['하나은행','KCB',[5.42,5.45,5.43,5.53,5.54,5.57,5.60,5.71,5.30]],['IBK기업은행','NICE',[4.83,4.90,4.93,5.09,5.18,4.94,5.66,null,null]],['KB국민은행','KCB',[4.94,4.96,4.96,4.95,5.00,5.10,5.13,5.13,null]],['Sh수협은행','KCB',[4.72,5.28,5.68,5.62,4.79,null,5.69,null,null]],['iM뱅크','KCB',[4.77,4.80,4.83,4.78,4.66,4.80,4.64,6.01,4.41]],['BNK부산은행','KCB',[4.90,4.95,5.03,5.10,5.07,5.02,4.93,null,9.85]],['광주은행','KCB',[5.41,5.32,5.42,5.49,null,null,5.15,5.74,6.62]],['제주은행','NICE',[5.28,5.68,5.59,5.80,null,null,null,null,5.57]],['전북은행','KCB',[5.47,4.11,null,null,null,null,null,null,null]],['BNK경남은행','KCB',[4.94,4.98,4.97,5.03,4.98,4.95,5.51,null,null]],['케이뱅크','KCB',[5.00,5.00,5.20,5.33,5.43,5.25,5.42,5.33,5.55]],['카카오뱅크','KCB',[4.99,4.99,5.04,5.07,4.99,4.86,5.54,5.20,null]],['토스뱅크','KCB',[4.73,4.49,null,null,null,null,null,null,null]]]},say:'은행마다 신용점수 구간별로 실제 나간 대출의 금리예요. 2026년 11월 공시(10월에 새로 나간 나눠 갚는 주택담보대출). 계산에는 쓰지 않고 참고로만 보여요.',
  from:'2026-11',law:'은행연합회 소비자포털 가계대출금리 비교공시(분할상환방식 주택담보대출, 신규취급액 기준)',src:'https://portal.kfb.or.kr/compare/loan_household_new.php',seen:'2026-12-25',state:'ok',daily:1},
 bogeumTerm:{name:'보금자리론 조건',v:{inc:7000,incWed:8500,incKid:9000,incTwo:10000,price:60000,lim:36000,limFirst:42000,limTwo:40000,ltv:.7,ltvVilla:.65,ltvFirstLocal:.8,regLess:.1,dti:.6,regAdd:.2,wedOff:.3,babyOff:.2,twoOff:.5,threeOff:.7},say:'부부 합산 연소득 7,000만(신혼 8,500만, 1자녀 9,000만, 2자녀부터 1억) 이하, 집값 6억 이하, 최대 3.6억(생애최초 4.2억, 2자녀부터 4억), 집값의 70%(아파트가 아니면 65%)',
  from:'2026-10-19',law:'한국주택금융공사 보금자리론 업무처리기준',src:'https://bank.hf.go.kr/IBMN01M002',seen:'2026-12-24',state:'ok'},
 loanAvg:{name:'갚고 있는 대출의 이자를 어림할 때 쓰는 금리',v:5.02,say:'한국은행 가계대출 평균 금리 5.02%(2026년 10월분)에 1%포인트를 더해요',
  from:'2026-11-25',law:'한국은행 금융기관 가중평균금리',src:'https://www.bok.or.kr',seen:'2026-12-23',state:'ok',daily:1},
 firstCut:{name:'생애최초 취득세 감면',v:{cap:200,wide:300,price:120000},say:'집값 12억 이하, 최대 200만. 인구감소지역이거나 전용 60㎡ 이하 빌라가 6억(수도권 밖 3억) 이하면 최대 300만. 2028.12.31까지',
  from:'2026-01-01',law:'지방세특례제한법 제36조의3',src:'https://www.law.go.kr/법령/지방세특례제한법',seen:'2026-12-27',state:'ok',
  wait:'40세 미만 300만, 오피스텔 포함 개편안은 2026-12-21 국회 행정안전위원회를 통과했고 본회의가 남아 넣지 않았어요.'},
 acquire:{name:'취득세(집 한 채)',v:{low:60000,high:90000,rateLow:.01,rateHigh:.03,edu:.1,farm:.002,farmArea:85},say:'6억 이하 1%, 6억~9억 1~3%, 9억 넘으면 3%. 지방교육세는 취득세의 10%, 전용 85㎡ 넘으면 농어촌특별세 0.2%',
  from:'2020-01-01',law:'지방세법 제11조, 제13조의2, 제151조, 농어촌특별세법 제5조',src:'https://www.law.go.kr/법령/지방세법',seen:'2026-12-22',state:'ok'},
 acquireMany:{name:'집을 더 살 때의 취득세',v:{mid:.08,top:.12,edu:.004,farmMid:.006,farmTop:.01},say:'두 채째(조정대상지역)나 세 채째 8%, 그 위 12%. 지방교육세 0.4%',
  from:'2020-08-12',law:'지방세법 제13조의2, 제151조',src:'https://www.law.go.kr/법령/지방세법',seen:'2026-12-22',state:'ok'},
 property:{name:'재산세(집)',v:{fair:[[3e8,.43],[6e8,.44],[Infinity,.45]],oneTop:9e8,one:[[0,0,.0005],[6e7,30000,.001],[1.5e8,120000,.002],[3e8,420000,.0035]],std:[[0,0,.001],[6e7,60000,.0015],[1.5e8,195000,.0025],[3e8,570000,.004]],city:.0014,edu:.2},
  say:'공시가격의 43~45%에 0.05%~0.35%(한 채, 공시가격 9억 이하)나 0.1%~0.4%. 도시지역분 0.14%, 지방교육세는 재산세의 20%',
  from:'2026-06-01',law:'지방세법 제111조, 제111조의2, 제112조, 시행령 제109조',src:'https://www.law.go.kr/법령/지방세법',seen:'2026-12-22',state:'ok',wait:'2027년 부과 기준은 아직 나오지 않았어요.'},
 jong:{name:'종합부동산세(집 한 채)',v:{freeOne:12e8,free:9e8,fair:.6,table:[[0,0,.005],[3e8,1500000,.007],[6e8,3600000,.01],[12e8,9600000,.013],[25e8,26500000,.015],[50e8,64000000,.02],[94e8,152000000,.027]],old:[[70,.4],[65,.3],[60,.2]],kept:[[15,.5],[10,.4],[5,.2]],cutMax:.8,farm:.2},
  say:'한 사람 이름이면 공시가격 12억, 부부 반반이면 한 사람에 9억을 빼고 60%에 0.5%~2.7%. 나이와 가진 햇수에 따라 최대 80% 줄여요',
  from:'2026-06-01',law:'종합부동산세법 제8조, 제9조',src:'https://www.law.go.kr/법령/종합부동산세법',seen:'2026-12-22',state:'ok',wait:'2027년 부과 기준은 아직 나오지 않았어요.'},
 gain:{name:'양도소득세(집 한 채)',v:{onePrice:12e8,basic:2500000,basicLong:25000000,under1:.7,under2:.6,local:.1,table:[[0,0,.06],[14e6,840000,.15],[5e7,6240000,.24],[88e6,15360000,.35],[1.5e8,37060000,.38],[3e8,94060000,.4],[5e8,174060000,.42],[1e9,384060000,.45]]},
  say:'2년 넘게 가진 한 채는 12억까지 세금 없음. 넘는 몫에 6%~45%, 1년 안에 팔면 70%, 2년 안이면 60%. 지방소득세는 그 10%',
  from:'2026-12-22',law:'소득세법 제89조, 제95조, 제103조, 제104조',src:'https://www.law.go.kr/법령/소득세법',seen:'2026-12-22',state:'ok',wait:'2027년과 2028년에 파는 집의 규정은 홈택스 모의계산과 아직 견주지 못했어요.'},
 gift:{name:'증여세',v:{table:[[0,0,.1],[1e8,10000000,.2],[5e8,90000000,.3],[10e8,240000000,.4],[30e8,1040000000,.5]],free:{spouse:6e8,parent:5e7,grand:5e7,child:5e7,kin:1e7,none:0},minor:2e7,extra:1e8,skip:.3,skipBig:.4,skipBigOver:20e8,report:.03},
  say:'배우자 6억, 부모·조부모·자녀 5,000만(미성년 2,000만), 친척 1,000만을 빼고 10%~50%. 혼인·출산 때 1억 더 빼고, 기한 안에 신고하면 3% 줄어요',
  from:'2024-01-01',law:'상속세 및 증여세법 제26조, 제53조, 제53조의2, 제57조, 제69조',src:'https://www.law.go.kr/법령/상속세및증여세법',seen:'2026-12-22',state:'ok'},
 inherit:{name:'상속세',v:{basic:2e8,kid:5e7,lump:5e8,mateMin:5e8,mateMax:30e8,finMin:2e7,finMax:2e8,finRate:.2,funeral:5e6},
  say:'기본 2억과 자녀 한 사람에 5,000만(합쳐 5억보다 적으면 5억), 배우자 5억~30억, 금융재산 20%(최대 2억), 장례비 500만을 빼고 10%~50%',
  from:'2024-01-01',law:'상속세 및 증여세법 제18조~제26조, 시행령 제9조',src:'https://www.law.go.kr/법령/상속세및증여세법',seen:'2026-12-22',state:'ok'},
 broker:{name:'복비 상한',v:{home:[[5000,.006,25],[20000,.005,80],[90000,.004],[120000,.005],[150000,.006],[Infinity,.007]],offi:.005,offiBig:.009,offiArea:85,vat:.1},say:'5천만 미만 0.6%(최대 25만), 2억 미만 0.5%(최대 80만), 9억 미만 0.4%, 12억 미만 0.5%, 15억 미만 0.6%, 그 위 0.7%. 오피스텔은 전용 부엌, 화장실, 욕실이 있는 85㎡까지 0.5%, 그 밖은 0.9%. 부가세 10%를 더해 계산하고, 오피스텔 85㎡까지는 0.5%로 봄',
  from:'2021-10-19',law:'공인중개사법 시행규칙 별표 1, 제20조',src:'https://www.law.go.kr/법령/공인중개사법시행규칙',seen:'2026-12-24',state:'ok'},
 regFee:{name:'등기에 드는 돈',v:{law:[[0,21,0],[5000,21,10],[10000,26,9],[30000,44,8],[50000,60,7],[100000,95,5],[200000,145,4],[2000000,865,1]],lawAdd:9,lawVat:.1,stamp:[[100000,35],[10000,15],[5000,7],[3000,4],[1000,2]],file:1.8},
  say:'법무사 기본보수는 집값에 따라 21만부터, 취득세 신고와 채권 대행 9만, 부가세 10%. 인지세는 1억 넘으면 15만, 10억 넘으면 35만. 등기신청수수료 18,000원',
  from:'2026-08-20',law:'법무사보수기준, 인지세법 제3조, 등기사항증명서 등 수수료규칙',src:'https://www.easylaw.go.kr/CSA/template/hwp/csm/666/2-2-3-15/parsed/content.view.html',seen:'2026-12-24',state:'ok'},
 bondBuy:{name:'국민주택채권을 사야 하는 비율',v:{home:[[60000,31,26],[26000,26,21],[16000,23,18],[10000,21,16],[5000,19,14],[2000,13,13]],offi:[[25000,20,18],[13000,16,14],[1000,10,8]]},
  say:'집은 공시가격 2천만부터 1.3%~3.1%(특별시와 광역시가 아니면 1.3%~2.6%), 오피스텔은 1천만부터 0.8%~2.0%',
  from:'2026-01-01',law:'주택도시기금법 시행령 별표',src:'https://www.law.go.kr/법령/주택도시기금법시행령',seen:'2026-12-24',state:'ok'},
 rentRate:{name:'버팀목 전세대출 금리',v:[[2000,[1.9,2.0,2.1,2.2],2.2,[2.5,2.6,2.7]],[4000,[2.2,2.3,2.4,2.5],2.5,[2.7,2.8,2.9]],[6000,[2.6,2.7,2.8,2.9],2.9,[3.0,3.1,3.2]],[7500,[3.0,3.1,3.2,3.3],3.3,[3.3,3.4,3.5]]],say:'연소득과 보증금에 따라 연 1.9%~3.5%',
  from:'2026-12',law:'주택도시기금 운용계획',src:'https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020101.jsp',seen:'2026-12-23',state:'ok',daily:1},
 rentTerm:{name:'전세대출 조건',v:{inc:5000,incTwo:6000,incWed:7500,wedOneAdd:.3,area:85,aloneAge:25,localOff:.2,depSteps:[5000,10000,15000],ratio:.7,ratioBig:.8,lim:[12000,8000],top:[30000,20000],wedLim:[25000,16000],wedTop:[40000,30000],youngLim:15000,youngLimAlone:12000,youngTop:30000,babyLim:24000,babyTop:[50000,40000],
   bank:{easeWed:6000,easeYoung:5000,ratio:.8,ratioEase:.9,lim:[40000,32000],limEase:[45000,36000],limOwn:20000,top:[70000,50000],dsr:.4}},
  say:'버팀목은 연소득 5,000만(2자녀 6,000만, 신혼 7,500만) 이하, 순자산 3.45억 이하. 수도권 보증금 3억까지 최대 1.2억, 신혼 4억까지 최대 2.5억, 청년 1.5억, 신생아 특례 2.4억. 은행은 보증금의 80%(신혼·청년 90%)',
  from:'2026-01-01',law:'주택도시기금 대출 안내, 주택도시보증공사 전세안심보증',src:'https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020101.jsp',seen:'2026-12-23',state:'ok'},
 bond:{name:'국민주택채권을 바로 팔 때의 할인율',v:{rate:13.10519,on:'2026-12-24'},say:'13.10519%(2026-12-24, 날마다 바뀜)',
  from:'2026-12-24',law:'주택도시기금법 시행령 별표',src:'https://svc.wooribank.com/svc/Dream?withyou=HBNHB0036&cc=c004893%3Ac004893',seen:'2026-12-24',state:'ok',daily:1}
};
const LIVE={};  // 날마다 모은 값의 기준 시각과 출처
const num=x=>typeof x==='number'&&Number.isFinite(x)&&x>0&&x<30;
// rates.json의 items를 읽어 금리 항목만 바꾼다. 모양이 맞는 항목만 받고, 받은 것의 이름을 돌려준다.
function apply(j){const I=j&&j.items,done=[];if(!I||typeof I!=='object')return done;
 const take=(k,ok,set)=>{const x=I[k];try{if(x&&ok(x)){set(x);LIVE[k]={asof:String(x.asof||''),ok:String(x.ok||j.upd||''),src:String(x.src||''),url:String(x.url||'')};done.push(k)}}catch(e){}};
 // 받은 기간과 소득 구간이 이 표에 있는 것일 때만, 그 줄만 바꾼다(수집 자료에는 40년과 50년이 없다).
 take('bogeum',x=>Array.isArray(x.rows)&&x.rows.length>0&&x.rows.every(r=>Array.isArray(r)&&T.bogeum.v.some(o=>o[0]===r[0])&&num(r[1])),x=>{T.bogeum.v=T.bogeum.v.map(o=>{const r=x.rows.find(r=>r[0]===o[0]);return r?[o[0],r[1]]:o})});
 take('didim',x=>Array.isArray(x.rows)&&x.rows.length>0&&x.rows.every(r=>Array.isArray(r)&&T.didim.v.some(o=>o[0]===r[0])&&Array.isArray(r[1])&&r[1].length===4&&r[1].every(num)),x=>{T.didim.v=T.didim.v.map(o=>{const r=x.rows.find(r=>r[0]===o[0]);return r?[o[0],o[1],r[1].slice()]:o})});
 take('loanAvg',x=>num(x.v),x=>{T.loanAvg.v=x.v});
 take('bond',x=>num(x.v)&&/^\d{4}-\d\d-\d\d$/.test(x.asof||''),x=>{Object.assign(T.bond.v,{rate:x.v,on:x.asof})});
 for(const k of ['base','cofix','banks'])if(I[k]&&typeof I[k]==='object')LIVE[k]={...I[k]};
 return done}
const day=d=>String(d||'').replace(/-/g,'.');
// 물음표 안에 넣는 한 줄: 기준일 · 근거
function line(k){const r=T[k];if(!r)return '';const l=LIVE[k];return (l&&l.asof?day(l.asof)+' 기준':day(r.from)+(r.daily?' 기준':' 시행'))+' · '+r.law+(r.state==='wait'?' · 확인 전':'')}
const api={T,LIVE,apply,line,v:k=>T[k]&&T[k].v,list:()=>[...Object.keys(T).map(k=>({k,...T[k],live:LIVE[k]||null})),
  // 계산에는 쓰지 않고 참고로만 보이는 값
  ...(LIVE.base&&num(LIVE.base.v)?[{k:'base',name:'한국은행 기준금리',say:'연 '+LIVE.base.v+'%'+(num(LIVE.base.prev)?' (바로 앞 '+LIVE.base.prev+'%)':''),from:String(LIVE.base.asof||''),law:'한국은행 금융통화위원회 결정',src:/^https:/.test(LIVE.base.url||'')?LIVE.base.url:'https://www.bok.or.kr',seen:String(LIVE.base.ok||'').slice(0,10),state:'ok',daily:1,live:LIVE.base}]:[])]};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMRules=api;
})(typeof window==='object'?window:globalThis);
