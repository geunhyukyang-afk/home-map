이 폴더의 자료가 어디서 왔고 어떤 허락으로 쓰는지 적는다.

- walk.json, school/ : 역과 학교까지 걷는 시간. OpenStreetMap 길 자료(Geofabrik)로 셈했다.
  © OpenStreetMap contributors. 이 두 자료는 Open Database License(ODbL) 1.0으로 내놓는다.
  https://www.openstreetmap.org/copyright , https://opendatacommons.org/licenses/odbl/1-0/
- tour/, shop/, course.json : 한국관광공사 TourAPI. 사진은 주소만 두고, 화면에 "사진 한국관광공사"라고 적는다.
- date-towns.json : 데이트하기 좋은 동네 420곳(이름, 시군구 번호, 자리, 우리가 정한 점수, 둘레의 밥집과 카페 수, 볼 곳 수, 여행 코스에 나온 수). 위의 tour/와 course.json으로만 만든다. 만드는 법: python3 auto/media/date_towns.py
  공공누리 3유형 사진은 자르거나 고치지 않는다.
- 나머지는 공공데이터포털과 각 기관의 자료다. 자료마다의 출처와 기준일은 index.json과 files.json, 화면의 "자료 출처와 기준일"에 있다.

카카오에서 받은 값(장소, 좌표, 검색 결과와 그것으로 만든 점수)은 이 저장소에 새로 넣지 않는다. 카카오가 저장을 허락하지 않는다(2026-12-29 확인).
