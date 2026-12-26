from update import *
import base64,io
from images import urls,local
root=D.parent
def source(name):return (root/'src'/name).read_text()
data=json.dumps(generate(),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
core='const DATA='+data+';\n'+source('domain.js')+source('gifted.js')+source('producers.js')+source('beam.js')+source('solver.js')+source('balloons.js')
if '--test' in sys.argv:print(core+source('io.js'));sys.exit()
font=base64.b64encode((D/'dmsans.woff2').read_bytes()).decode()
css=source('style.css').replace('__FONT__',font)
artwork = {}
for table,k,url in urls(read(D/'snapshot.json')['globals']):
    if not local(url).exists():sys.exit('Run python3 tools/images.py to fetch the missing '+k+' image.')
    artwork.setdefault(table,{})[k]=dict(url=url, png='data:image/png;base64,'+base64.b64encode(local(url).read_bytes()).decode())
assets='const artwork='+json.dumps(artwork,separators=(',',':')).replace('<',r'\u003c')+';\n'
rows=reviewed(D/'Hive_Overall.csv',parse(read(D/'snapshot.json')))
out=io.StringIO()
writer=csv.DictWriter(out,fieldnames=rows[0].keys())
writer.writeheader()
writer.writerows(rows)
assets+='const reviewedCSV='+json.dumps(out.getvalue()).replace('<',r'\u003c')+';\n'
assets+='const rawCSV='+json.dumps((D/'Hive_Overall.csv').read_bytes().decode('utf-8')).replace('<',r'\u003c')+';\n'
js=core+'\n// PORTABLE\n'+assets+''.join(source(n+'.js') for n in ['io','icons','art','callouts','ui','panels','workbench','gifted-ui','abilities-ui','equipment-ui','guided','balloon-ui','actions'])
html=source('shell.html').replace('__STYLE__',css).replace('__CODE__',js).replace('__LICENSE__',(D/'DM-Sans-LICENSE.txt').read_text()+(D/'Lucide-LICENSE.txt').read_text())
(root/'dist').mkdir(exist_ok=True)
for dest in [root/'index.html',root/'dist/index.html']:dest.write_text(html)
print('Standalone planner:',len(html),'characters')
