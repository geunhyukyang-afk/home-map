# Firestore 규칙 시뮬레이션 (`app/firestore.rules`)

실제 Firebase 에뮬레이터(Firestore)에 `app/firestore.rules`를 올리고, 가짜 로그인 토큰으로
비로그인·다른 사용자·커플 구성원·운영진의 읽기/쓰기/쿼리를 그대로 평가합니다.
`node --test tests/`에는 들어가지 않습니다(에뮬레이터가 있어야 돌아감).

## 준비 (한 번)

- Java 17 이상과 Firestore 에뮬레이터 jar가 필요합니다.
  예: `curl -L -o cloud-firestore-emulator-v1.19.4.jar https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.4.jar`
- `node` 18 이상.

## 실행

```sh
# 1) 에뮬레이터를 띄운다 (규칙 파일을 그대로 읽힌다)
java -jar cloud-firestore-emulator-v1.19.4.jar --host 127.0.0.1 --port 8080 \
  --project_id geunhyuk-4271a --rules app/firestore.rules &

# 2) 확인 (전부 통과하면 exit 0)
node tools/rules-sim/run.js
```

에뮬레이터 주소가 다르면 `FS_EMU_HOST` · `FS_EMU_PORT` 환경 변수로 바꿉니다.

## 무엇을 확인하나

- 비로그인: 공지·공개 글·사진·문의 쓰기까지 모두 차단
- 다른 사용자: `private`, `users`, `stats`, 남의 커플 공간·기록·사진 차단
- 커플 구성원: 자기 기록 읽기·쓰기, 상대 기록의 동의(`ok`)만 바꾸기 허용, 상대 글 내용 변경 차단
- 공개 피드: 앱이 실제로 쓰는 쿼리(추천 `on>0`, 사람별 `uo`, 내 글 `uid`, 장소별 `pk`) 그대로 허용
- 신고(44조의2 임시조치): `k=now` 신고와 글 가림(`on=0`)이 한 묶음에서만 되고, 되돌리기·남의 글 삭제는 운영진만
- 추천 맛집(`picks`): 가게 이름·시군구·종류·한마디만, 하루 새 추천 열 곳, 집·개인 정보 신고는 바로, 광고 신고는 서로 다른 세 사람째에 가림
- 나만의 맛집(`reports`의 kind=spot, `pub/myspots`): 승인 전에는 본인과 관리자만 보고, 스스로 승인하거나 모두에게 보이는 자리에 쓰지 못함
- 문의(`reports`): 본인 계정(`uid`)·접수 상태(`st=wait`)로만 만들기 (사칭·처리된 척 차단)
- 신고(`flags`): 실제로 있는 글에만 남기기
- 초대 번호: 한 사람만 들어오고 한 번 쓴 번호는 다시 못 씀, 구성원은 스스로 나갈 수 있음
- 정지(`blocked`): 정지 권한자는 일반 회원만 멈추고, 관리자·권한 받은 운영진은 못 멈춤
