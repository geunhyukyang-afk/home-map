import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import trend as T
def item(t,news='',at='Mon, 28 Dec 2026 07:00:00 +0900'):return f'<item><title>{t}</title><pubDate>{at}</pubDate><ht:news_item><ht:news_item_title>{news}</ht:news_item_title></ht:news_item></item>'
def rss(*L):return ('<rss xmlns:ht="https://trends.google.com/trending/rss"><channel>'+''.join(L)+'</channel></rss>').encode()
AT=1798408800
class C(unittest.TestCase):
    def test_read(self):
        L=T.read(rss(item('물향기수목원'),item('손흥민'),item('두바이 쿠키'),item('어떤 이름','누가 숨져'),item('탈세'),item('가')),{'손흥민거리'})
        self.assertEqual([x[0] for x in L],['물향기수목원','손흥민','두바이 쿠키']);self.assertEqual([x[2] for x in L],[1,0,1]);self.assertEqual(L[0][1],AT)
    def test_known(self):self.assertEqual(T.read(rss(item('철종 외가')),{'철종외가'})[0][2],1)
    def test_join(self):
        new=[['가나',AT,0]];old=[['가 나',AT-9,0],['다라',AT-100,1],['마바',AT-T.KEEP,0],['범죄',AT-5,0]]
        self.assertEqual(T.join(new,old,AT+1),[['가나',AT,0],['다라',AT-100,1]]);self.assertEqual(len(T.join([[str(i)*2,AT,0] for i in range(10,40)],[],AT)),T.TOP)
if __name__=='__main__':unittest.main()
