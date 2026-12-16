import importlib.util,datetime as dt,unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('weekly',Path(__file__).with_name('geolab-dmh-weekly.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
SAMPLE='''Pronóstico semanal de alturas hidrométricas del río Paraguay
Estación / Fecha     14 dic     21 dic    28 dic
Bahía Negra    4,11 +04     4,19    4,31
Concepción     7,69 +12     8,07    8,17
Asunción       6,82 +20     7,17    7,72
Alberdi        7,26 +17     7,78    7,93
Pilar          7,03 +09     7,57    7,87
Rango de incertidumbre: +/-20cm'''
class TestWeekly(unittest.TestCase):
 def parse(self,s=SAMPLE,d=dt.date(2026,12,14)):return m.parse_weekly(s,d,'https://www.meteorologia.gov.py/test.pdf')
 def test_table(self):
  r=self.parse();self.assertEqual(r['stations']['asuncion'],[7.17,7.72]);self.assertEqual(r['stations']['concepcion'],[8.07,8.17]);self.assertEqual(r['uncertainty'],.2);self.assertEqual(len(r['stations']),5)
 def test_missing(self):
  with self.assertRaises(ValueError):self.parse(SAMPLE.replace('Pilar','Otra'))
 def test_ambiguous(self):
  with self.assertRaises(ValueError):self.parse(SAMPLE+'\n'+SAMPLE)
 def test_year(self):
  r=self.parse(SAMPLE.replace('14 dic     21 dic    28 dic','28 dic     04 ene    11 ene'),dt.date(2026,12,28));self.assertEqual(r['dates'],['2027-01-04','2027-01-11'])
 def test_no_margin(self):self.assertIsNone(self.parse(SAMPLE.split('Rango')[0])['uncertainty'])
 def test_wrong_date(self):
  with self.assertRaises(ValueError):self.parse(SAMPLE,dt.date(2026,12,15))
if __name__=='__main__':unittest.main()
