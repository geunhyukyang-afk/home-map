/* kmap */
/* 카카오 지도 내장: 같은 주소(시범판)에서만. 그 밖에서는 기존 새 창 연결 그대로 */
(function(){
  if(!/github\.io$/.test(location.hostname))return;
  (SLOT['map-bottom']=SLOT['map-bottom']||[]).push(function(){
    return '<details class="xk-map" data-k="xk-map"><summary>카카오 지도로 크게 보기</summary><iframe src="../" title="카카오 지도" loading="lazy"></iframe></details>';
  });
})();

