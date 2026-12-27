import io,json,tempfile,unittest,urllib.error
from pathlib import Path
from unittest import mock
if __package__:from . import clips,tour
else:import clips,tour
X=dict(contentid='7',contenttypeid='39',title=' 가게  하나 ',mapx='127.0374',mapy='37.5444',cpyrhtDivCd='Type3',firstimage='http://tong.visitkorea.or.kr/cms/a.jpg',cat3='A05020100')
class Tour(unittest.TestCase):
    def test_row(self):
        self.assertEqual(tour.row(X),[7,'가게 하나',37.5444,127.0374,'food',3,'https://tong.visitkorea.or.kr/cms/a.jpg'])
        self.assertEqual(tour.row(dict(X,cat3='A05020900'))[4],'cafe')
        self.assertEqual(tour.row(dict(X,contenttypeid='12'))[4],'date')
    def test_no_right_or_photo_is_dropped(self):
        for bad in (dict(cpyrhtDivCd=''),dict(cpyrhtDivCd='Type4'),dict(firstimage=''),dict(firstimage='https://evil.test/a.jpg'),dict(firstimage='https://a.visitkorea.or.kr/"x.jpg'),dict(mapx='0'),dict(contenttypeid='32')):self.assertIsNone(tour.row(dict(X,**bad)),bad)
    def test_pages_and_break(self):
        two=lambda key,kind,page:(2,[dict(X,contentid=kind+str(page),contenttypeid=kind)])
        rows,seen=tour.collect('k',two);self.assertEqual((len(rows),seen),(6,6))
        with self.assertRaises(RuntimeError):tour.collect('k',lambda *a:(2,[]))
    def test_retry_but_not_when_refused(self):
        good=io.BytesIO(json.dumps({'response':{'header':{'resultCode':'0000'},'body':{'totalCount':0,'items':''}}}).encode())
        with mock.patch.object(tour.time,'sleep'),mock.patch.object(tour.urllib.request,'urlopen',side_effect=[urllib.error.URLError('x'),good]):self.assertEqual(tour.ask('k','39',1),(0,[]))
        with mock.patch.object(tour.urllib.request,'urlopen',side_effect=[urllib.error.HTTPError('u',403,'',{},None)]) as m:
            with self.assertRaises(PermissionError):tour.ask('k','39',1)
            self.assertEqual(m.call_count,1)
    def test_unreachable_waits_for_next_turn(self):
        with mock.patch.object(tour.time,'sleep'),mock.patch.object(tour.urllib.request,'urlopen',side_effect=urllib.error.URLError(TimeoutError())):
            with self.assertRaises(ConnectionError):tour.ask('k','39',1)
    def test_save_keeps_last_good(self):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'tour';rows={i:[i,'가',37.54,127.03,'food',1,'https://a.visitkorea.or.kr/a.jpg'] for i in range(10)}
            tour.save(rows,out,'2026-12-27');self.assertEqual(len(json.loads((out/'375_1270.json').read_text())),10)
            self.assertEqual(json.loads((out/'first.json').read_text())['서울숲'],[])
            with self.assertRaises(RuntimeError):tour.save({1:rows[1]},out)
            self.assertEqual(json.loads((out/'index.json').read_text())['total'],10)
class Clips(unittest.TestCase):
    ALL=[(str(i),'곳'+str(i)) for i in range(200)]
    def test_first(self):
        rows=[[1,'먼 숲',37.56,127.0374,'date',1,'u'],[2,'가까운 숲',37.545,127.0374,'date',1,'u'],[3,'자르면 안 됨',37.545,127.0374,'date',3,'u'],[4,'밥집',37.545,127.0374,'food',1,'u'],[5,'부산',35.1,129.1,'date',1,'u']]
        self.assertEqual([r[0] for r in tour.first(rows)['서울숲']],[2,1])
    def test_towns(self):
        self.assertEqual(tour.towns([[128611,'서울숲',37.5,127,'date',1,'u']]),{'서울숲':['서울숲',1,'u']})
    def test_daily_limit_and_order(self):
        now=10**9;out,done,_=clips.update({},self.ALL,'k',now,lambda k,n:[['a'*11,n,'']]);self.assertEqual((done,len(out)),(90,90))
        out,done,_=clips.update(out,self.ALL,'k',now+86400,lambda k,n:[]);self.assertEqual((done,len(out)),(90,180))
    def test_old_is_removed_even_without_key(self):
        now=10**9;old={'1':dict(at=now-26*86400,v=[]),'2':dict(at=now-86400,v=[])};self.assertEqual(list(clips.update(old,self.ALL,'',now)[0]),['2'])
    def test_error_stops(self):
        def bad(k,n):raise RuntimeError('유튜브 403')
        self.assertEqual(clips.update({},self.ALL,'k',10**9,bad),({},0,'유튜브 403'))
    def test_read_keeps_order(self):
        doc={'items':[{'id':{'videoId':'b'*11},'snippet':{'title':'A &amp; B','channelTitle':'c'}},{'id':{'videoId':'x'},'snippet':{'title':'t'}},{'id':{'videoId':'a'*11},'snippet':{'title':'t'}}]}
        self.assertEqual([x[:2] for x in clips.read(doc)],[['b'*11,'A & B'],['a'*11,'t']])
    def test_places_are_real(self):
        P=clips.places(json.loads(Path('app/nat/index.json').read_text()));self.assertEqual(len(P),len({p[0] for p in P}));self.assertGreater(len(P),500);seen=[];clips.update({},[P[0],P[-1]],'k',10**9,lambda k,n:seen.append(n) or []);self.assertTrue(seen[0].endswith(' 데이트 코스') and seen[1].endswith(' 맛집'))
        self.assertLess(len(P),clips.LIMIT*clips.AGAIN/86400)
if __name__=='__main__':unittest.main()
