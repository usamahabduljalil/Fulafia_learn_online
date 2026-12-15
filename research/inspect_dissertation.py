"""Read-only OOXML inventory. Never edits the retained reference document."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    a.output.mkdir(parents=True,exist_ok=True)
    ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
    with ZipFile(a.source) as z:
        document=ET.fromstring(z.read('word/document.xml'))
        parts=[]
        for n in z.namelist():
            try:
                raw=z.read(n);parts.append({'part':n,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
            except Exception as error:parts.append({'part':n,'read_error':str(error)})
        paras=[]
        for i,para in enumerate(document.findall('.//w:p',ns)):
            text=''.join(t.text or '' for t in para.findall('.//w:t',ns))
            style=para.find('w:pPr/w:pStyle',ns)
            if text.strip():paras.append({'xml_index':i,'style':style.get('{'+ns['w']+'}val') if style is not None else None,'text':text})
        styles=ET.fromstring(z.read('word/styles.xml'))
        used={r['style'] for r in paras};roles=[]
        for s in styles.findall('w:style',ns):
            sid=s.get('{'+ns['w']+'}styleId')
            if sid in used:roles.append({'id':sid,'xml':ET.tostring(s,encoding='unicode')})
        sections=[ET.tostring(s,encoding='unicode') for s in document.findall('.//w:sectPr',ns)]
    inventory={'source':str(a.source.resolve()),'sha256':hashlib.sha256(a.source.read_bytes()).hexdigest(),'parts':parts,'sections':sections,'used_styles':roles,'render_status':'blocked_missing_bundled_libreoffice','page_count':None}
    (a.output/'source-inventory.json').write_text(json.dumps(inventory,indent=2),encoding='utf-8')
    (a.output/'source-text.json').write_text(json.dumps(paras,indent=2,ensure_ascii=False),encoding='utf-8')
    print(json.dumps({'paragraphs_with_text':len(paras),'sections':len(sections),'sha256':inventory['sha256']}))

if __name__=='__main__':main()
