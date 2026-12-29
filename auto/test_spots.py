import json,os,tempfile,unittest
from pathlib import Path
import spots

class Spots(unittest.TestCase):
    def setUp(self):
        self.home=os.getcwd();self.tmp=tempfile.TemporaryDirectory();os.chdir(self.tmp.name)
        for name,data in {'homes/41590':{'4159025321':['봉담읍 와우리',[]],'4159012400':['반송동',[]]},'spots/41590':{'4159025321':{'12-3':[37.2,126.9,2]},'4159012400':{'5':[37.1,127.0,1]}}}.items():
            p=Path('app/facts')/(name+'.json');p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data))
        spots.towns.cache_clear();spots.district.cache_clear();spots.official.cache_clear()
    def tearDown(self):os.chdir(self.home);self.tmp.cleanup()
    def test_kind_is_kept_so_estimates_can_be_labelled(self):
        e=spots.settle(dict(sg='41590',jb='12-3',rg='화성 와우리',um='봉담읍 와우리'))
        self.assertEqual((e['ll'],e['spot']),([37.2,126.9],2))
    def test_older_position_gives_way_unless_far_off_and_unknown_lot_stays_unplaced(self):
        self.assertEqual(spots.settle(dict(sg='41590',jb='5',rg='화성 반송동',ll=[37.1005,127.0]))['spot'],1)
        self.assertNotIn('spot',spots.settle(dict(sg='41590',jb='5',rg='화성 반송동',ll=[37.2,127.0])))
        self.assertNotIn('ll',spots.settle(dict(sg='41590',jb='99',rg='화성 반송동')))
        self.assertNotIn('ll',spots.settle(dict(sg='11680',jb='5',rg='서울 강남구 반송동')))
    def test_a_withdrawn_position_is_dropped_but_not_when_the_district_file_is_missing(self):
        e=spots.settle(dict(sg='41590',jb='99',rg='화성 반송동',ll=[37.1,127.0],spot=1))
        self.assertNotIn('ll',e);self.assertNotIn('spot',e)
        self.assertIn('ll',spots.settle(dict(sg='11680',jb='5',rg='서울 강남구 반송동',ll=[37.5,127.0],spot=1)))
        self.assertIn('ll',spots.settle(dict(sg='41590',jb='99',rg='화성 반송동',ll=[37.1,127.0])))

    def test_a_match_a_little_far_off_and_neighbouring_lots_are_used_as_estimates(self):
        e=spots.settle(dict(sg='41590',jb='5',rg='화성 반송동',ll=[37.1036,127.0]))
        self.assertEqual((e['ll'],e['spot']),([37.1,127.0],2))
        self.assertEqual(spots.settle(dict(e))['spot'],2)
        e=spots.settle(dict(sg='41590',jb='5-7',rg='화성 반송동',ll=[37.1005,127.0]))
        self.assertEqual((e['ll'],e['spot']),([37.1,127.0],2))
        self.assertEqual(spots.settle(dict(e)),e)
        self.assertNotIn('spot',spots.settle(dict(sg='41590',jb='5-7',rg='화성 반송동',ll=[37.2,127.0])))
    def test_the_address_service_replaces_an_old_position_and_stays(self):
        Path('app/facts/juso.json').write_text(json.dumps({'41590':{'반송동':{'99':[37.3,127.1],'5':[37.3,127.1],'98':0}}}))
        e=spots.settle(dict(sg='41590',jb='99',rg='화성 반송동',ll=[37.1,127.0]))
        self.assertEqual((e['ll'],e['spot'],e['um']),([37.3,127.1],1,'반송동'));self.assertEqual(spots.settle(dict(e)),e)
        self.assertEqual(spots.settle(dict(sg='41590',jb='5',rg='화성 반송동'))['ll'],[37.1,127.0])
        self.assertNotIn('spot',spots.settle(dict(sg='41590',jb='98',rg='화성 반송동',ll=[37.1,127.0])))

if __name__=='__main__':unittest.main()
