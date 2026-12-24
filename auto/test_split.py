import json,os,tempfile,unittest
import split

class Split(unittest.TestCase):
    def test_rows_keep_their_shape_and_order_in_their_district(self):
        a=[{'id':'n1','sg':'41135','n':'가'},{'id':'n2','sg':'41131','n':'나'},{'id':'n3','sg':'41135','n':'다'}]
        v=[{'id':'v1','sg':'41135','n':'라'}]
        with tempfile.TemporaryDirectory() as d:
            made=split.write(d,a,v)
            self.assertEqual(sorted(made),['41131.json','41135.json','v41135.json'])
            self.assertEqual(json.load(open(f'{d}/41135.json')),[a[0],a[2]])
            self.assertEqual(json.load(open(f'{d}/v41135.json')),v)
            self.assertFalse(os.path.exists(f'{d}/v41131.json'))
    def test_every_row_lands_in_exactly_one_file(self):
        a=[{'id':f'n{i}','sg':f'11{i%7:03d}'} for i in range(50)]
        with tempfile.TemporaryDirectory() as d:
            got=[e for n in split.write(d,a,[]) for e in json.load(open(f'{d}/{n}'))]
            self.assertEqual(sorted(e['id'] for e in got),sorted(e['id'] for e in a))
    def test_a_strange_district_code_is_refused(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertRaises(ValueError,split.write,d,[{'id':'n1','sg':'../x'}],[])
    def test_old_files_are_cleared(self):
        with tempfile.TemporaryDirectory() as d:
            split.write(d,[{'id':'n1','sg':'11110'}],[]);split.clear(d)
            self.assertEqual(os.listdir(d),[])

if __name__=='__main__':unittest.main()
