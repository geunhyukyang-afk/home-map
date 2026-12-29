이 폴더의 자료가 어디서 왔고 어떤 허락으로 쓰는지 적는다.

- walk.json, school/ : 역과 학교까지 걷는 시간. OpenStreetMap 길 자료(Geofabrik)로 셈했다.
  © OpenStreetMap contributors. 이 두 자료는 Open Database License(ODbL) 1.0으로 내놓는다.
  https://www.openstreetmap.org/copyright , https://opendatacommons.org/licenses/odbl/1-0/
- climb/ : 역(없으면 정류장)에서 집까지 걷는 길의 오르내림. 길은 위와 같은 OpenStreetMap, 땅 높이는 유럽연합 Copernicus DEM GLO-30(2011~2015년 관측)에서
  좁게 솟은 건물을 깎아 낸 어림값이다(auto/facts/ground.py). 이 자료도 ODbL 1.0으로 내놓는다.
  Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
  The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.
- face/ : 아파트 단지의 동마다 어느 쪽을 보는지. [동 수, 남향 동, 남동향 동, 남서향 동, 동향이나 서향 동]. OpenStreetMap의 건물 모양으로 어림했고 ODbL 1.0으로 내놓는다. 길쭉한 동만 적고 나머지는 모름이다(auto/facts/face.py).
- noise/ : 집에서 자동차 전용 도로, 네 차로 넘는 큰길(과 차로 수), 땅 위 철길까지의 거리(m)와 활주로 방향(km). OpenStreetMap으로 셈했고 ODbL 1.0으로 내놓는다. 소리를 잰 값이 아니다(auto/facts/noise.py).
- life/ : 집 둘레의 밥집, 카페, 유흥주점과 노래방, 다른 술집의 수와 마트, 의원, 약국, 공원, 큰 매장까지의 거리(50m 눈금). 소상공인시장진흥공단 상가(상권)정보와 near/의 자료로 셈했다(auto/facts/life.py).
- tour/, shop/, course.json : 한국관광공사 TourAPI. 사진은 주소만 두고, 화면에 "사진 한국관광공사"라고 적는다.
- juso.json : 다른 공공 자료로 자리를 못 찾은 단지의 자리. 행정안전부 실시간 주소정보(15057017)와 주소별 좌표정보 조회(15056663), 이용허락범위 제한 없음. 열쇠 두 개(JUSO_KEY 주소 찾기, JUSO_XY_KEY 좌표)가 저장소에 있을 때만 만든다. 만드는 법: auto/facts/juso.py
- eat/ : 바탕에 까는 식당과 카페의 이름, 업종, 자리, 주소. 행정안전부 지방행정 인허가 자료의 일반음식점(15045016)과 휴게음식점(15006730), 이용허락범위 제한 없음.
  허가가 살아 있는 곳만 있고, 지금 문을 여는지는 알 수 없다. 전화번호 등 다른 칸은 옮기지 않는다. 0.02도 칸마다 파일 하나: {시군구: {길: [[이름, 북, 동, 갈래, 번호]]}}. 만드는 법: auto/media/eat.py, 읽는 법: app/shop-base.js
- date-towns.json : 데이트하기 좋은 동네 420곳(이름, 시군구 번호, 자리, 우리가 정한 점수, 둘레의 밥집과 카페 수, 볼 곳 수, 여행 코스에 나온 수). 위의 tour/와 course.json으로만 만든다. 만드는 법: python3 auto/media/date_towns.py
  공공누리 3유형 사진은 자르거나 고치지 않는다.
- 나머지는 공공데이터포털과 각 기관의 자료다. 자료마다의 출처와 기준일은 index.json과 files.json, 화면의 "자료 출처와 기준일"에 있다.

카카오에서 받은 값(장소, 좌표, 검색 결과와 그것으로 만든 점수)은 이 저장소에 새로 넣지 않는다. 카카오가 저장을 허락하지 않는다(2026-12-29 확인).
