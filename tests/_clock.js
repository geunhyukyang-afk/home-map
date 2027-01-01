// 날짜가 정해진 예시를 쓰는 시험은 오늘을 붙박아 둔다. 해가 바뀌면 '작년 날짜에는 연도를 적는다'는 규칙 때문에 기대한 글이 달라진다.
module.exports=iso=>{const D=Date,at=D.parse(iso);globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(at)}static now(){return at}}};
