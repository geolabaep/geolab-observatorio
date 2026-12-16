#!/usr/bin/env python3
"""Read the published weekly table; fail closed on ambiguity. Never alter DMH observations."""
import datetime as dt, json, math, pathlib, re, sys
import pronosticos as source

ROOT=pathlib.Path(__file__).resolve().parents[1]
TARGET=ROOT/'data/geolab-pronosticos-dmh.json'
NAMES={'bahia negra':'bahia_negra','concepcion':'concepcion','asuncion':'asuncion','alberdi':'alberdi','pilar':'pilar'}

def parse_weekly(text,issued,url):
    lines=source.norm(text).splitlines(); candidates=[]
    for i,line in enumerate(lines):
        if not re.match(r'^\s*estacion\s*/\s*fecha\b',line): continue
        dates=re.findall(r'\b(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\b',line)
        if len(dates)<2:continue
        try:
            days=[dt.date(issued.year+(source.MONTHS[m]<issued.month and issued.month-source.MONTHS[m]>6),source.MONTHS[m],int(d)) for d,m in dates]
        except ValueError:continue
        if days[0]!=issued or days!=sorted(set(days)) or any((d-issued).days not in (7,14,21,28) for d in days[1:]):continue
        values={}; observed={}; bad=False
        for row in lines[i+1:i+16]:
            if re.match(r'^\s*estacion\s*/\s*fecha\b',row):break
            for name,id in NAMES.items():
                if not re.match(r'^\s*'+re.escape(name)+r'\s+[-+]?\d+[,.]\d+',row):continue
                nums=re.findall(r'[-+]?\d+[,.]\d+',row)
                if id in values or len(nums)!=len(days):bad=True;continue
                levels=[float(n.replace(',','.')) for n in nums]
                if not all(math.isfinite(v) and -3<=v<=15 for v in levels):bad=True;continue
                observed[id]=levels[0];values[id]=levels[1:]
        if bad or set(values)!=set(NAMES.values()):continue
        candidates.append((days,observed,values))
    if len(candidates)!=1:raise ValueError('Tabla semanal no identificada de forma inequívoca para las cinco estaciones')
    days,observed,values=candidates[0]
    margins=set(float(m.replace(',','.'))/100 for m in re.findall(r'(?:incertidumbre|margen|error)[^.\n]{0,100}?(?:±|\+/-|mas/menos)\s*(\d+(?:[.,]\d+)?)\s*cm',' '.join(lines)))
    uncertainty=next(iter(margins)) if len(margins)==1 else None
    return {'issued':str(issued),'nextIssue':str(issued+dt.timedelta(days=7)),'source':url,'dates':[str(d) for d in days[1:]],'stations':values,'uncertainty':uncertainty,'retrievedAt':source.NOW,'baseline':observed,'points':values}

def run():
    # Reuse the existing trusted official bulletin discovery and PDF conflict check,
    # but keep its Asuncion/Cateura output completely separate.
    source.parse_bulletin=parse_weekly
    issue=source.dmh()
    issue.pop('points');issue.pop('baseline')
    if TARGET.exists():
        previous=json.loads(TARGET.read_text())
        if previous.get('schema')!=1 or not isinstance(previous.get('issues'),list):raise ValueError('Archivo previo inválido; no se sobrescribe')
    else:previous={'schema':1,'issues':[]}
    for old in previous['issues']:
        if old['issued']==issue['issued']:
            if any(old[k]!=issue[k] for k in ('stations','dates','uncertainty')):raise ValueError('Emisión ya archivada con valores distintos; requiere revisión humana')
            print('Emisión ya archivada; no se cambia el registro');return
    previous['issues'].append(issue)
    tmp=TARGET.with_suffix('.tmp');tmp.write_text(json.dumps(previous,ensure_ascii=False,indent=2)+'\n');tmp.replace(TARGET)
    print('Nueva emisión oficial archivada:',issue['issued'])

if __name__=='__main__':run()
