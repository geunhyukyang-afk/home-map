// 가게 이름으로 다음 블로그 글과 동영상을 찾아 주는 중계 (구글 앱스 스크립트, 무료).
// worker/photos와 같은 일을 한다. 새 가입 없이 이미 있는 구글 계정으로 쓴다.
// 카카오 키는 여기 적지 않고 프로젝트 설정의 "스크립트 속성"에 KAKAO_REST_KEY로 넣는다.
// 물은 말도 답도 저장하거나 기록하지 않는다. 하루 20,000번까지이고 넘으면 답이 오지 않는다.
var WAY = { blog: 'blog?size=15&query=', video: 'vclip?size=15&query=' };

function doGet(e) {
  var p = (e && e.parameter) || {};
  return ContentService.createTextOutput(JSON.stringify(answer(String(p.way || ''), String(p.q || '').trim()))).setMimeType(ContentService.MimeType.JSON);
}

function answer(way, q) {
  if (way !== 'blog' && way !== 'video') return { error: 404 };
  if (q.length < 2 || q.length > 80 || !/[가-힣A-Za-z0-9]/.test(q) || /[\u0000-\u001f<>]|https?:/i.test(q)) return { error: 400 };
  try {
    var key = PropertiesService.getScriptProperties().getProperty('KAKAO_REST_KEY');
    if (!key) return { error: 503 };
    var r = UrlFetchApp.fetch('https://dapi.kakao.com/v2/search/' + WAY[way] + encodeURIComponent(q), { headers: { Authorization: 'KakaoAK ' + key.trim() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return { error: r.getResponseCode() === 429 ? 429 : 502 };
    return (JSON.parse(r.getContentText()).documents || []).map(function (x) {
      return way === 'blog' ? { title: x.title, text: x.contents, url: x.url, by: x.blogname, img: x.thumbnail } : { title: x.title, url: x.url, by: x.author };
    });
  } catch (err) {
    return { error: 502 };
  }
}

// 처음 한 번 편집기에서 실행해 권한을 허용하고 열쇠가 맞는지 본다. 글 내용과 열쇠는 적지 않는다.
function check() {
  ['blog', 'video'].forEach(function (way) {
    var a = answer(way, '성수 맛집');
    console.log(way + ' ' + (a.error ? '실패 ' + a.error : a.length + '건'));
  });
}
