"""일시 실패 몇 곳 때문에 전국 게시가 멈추지 않는지, 오래되거나 빠진 자료로는 게시하지 않는지 확인한다."""
import os,sys,tempfile,time,unittest
from datetime import datetime,timedelta
from pathlib import Path
from unittest import mock
sys.path.insert(0,str(Path(__file__).resolve().parent))
import fetch
XML='<response><header><resultCode>000</resultCode></header><body><items/><numOfRows>1000</numOfRows><pageNo>1</pageNo><totalCount>0</totalCount></body></response>'

class Ready(unittest.TestCase):
    def setUp(self):
        self.home=os.getcwd();self.dir=tempfile.TemporaryDirectory();os.chdir(self.dir.name)
        self.now=datetime.now(fetch.KST);self.codes={'11110':1,'11140':1}
        mock.patch.object(fetch.time,'sleep').start()
        self.assertTrue(self.run_with(lambda p,page:XML))
    def tearDown(self):
        mock.patch.stopall();os.chdir(self.home);self.dir.cleanup()
    def run_with(self,request):return fetch.run(self.now,self.codes,request)
    def age(self,hours):
        for p in fetch.expected(self.now,self.codes):
            t=time.time()-hours*3600;os.utime(p,(t,t))
    @staticmethod
    def broken(p,page):
        if p.stem.startswith('11140'):raise ConnectionError
        return XML
    def test_recent_copy_is_enough(self):
        self.age(2);self.assertTrue(self.run_with(self.broken))
        self.assertIn('11140',Path('auto/x/pending.json').read_text())
        self.assertTrue(Path('auto/window.json').exists())
    def test_old_copy_waits(self):
        self.age(30);self.assertFalse(self.run_with(self.broken));self.assertFalse(Path('auto/window.json').exists())
    def test_missing_file_waits(self):
        for p in fetch.expected(self.now,self.codes):
            if p.stem.startswith('11140'):p.unlink()
        self.assertFalse(self.run_with(self.broken))

if __name__=='__main__':unittest.main()
