"""CSV and PDF exports carry the Logs tab's numbers (v7.38). jsPDF is stubbed, so no CDN."""
import csv, io
from _shift import Shift
from playwright.sync_api import sync_playwright

STUB = """()=>{window.pdf={text:[],tables:{},file:''};let title='';
  window.jspdf={jsPDF:function(){return{setFontSize(){},addPage(){},lastAutoTable:{finalY:50},text(t){title=t;pdf.text.push(t)},
    autoTable(o){pdf.tables[title]=o.body.map(r=>r.map(String))},save(f){pdf.file=f}}}}}"""

with sync_playwright() as p:
    s = Shift(p); pg = s.pg
    ann, bob = pg.evaluate("()=>teamNamesSorted.slice(0,2)")
    s.at(20, 10); s.onboard(9, '101', stage=True)
    s.at(20, 20); s.assign(9, ann)
    s.at(20, 50); s.finish(9)
    s.at(21, 5); s.onboard(9, '102', bob)
    s.at(21, 31); s.finish(9)
    s.at(21, 40); s.onboard(11, '103', bob)
    s.at(22, 0); pg.evaluate("()=>confirmEndShift(false)")       # 103 closes incomplete
    pg.evaluate("""()=>{historyLog.push({...historyLog[2],id:'OLD',shiftKey:'2026-11-24',logId:'old',account:'A "B", C'});saveHistory()}""")

    rows = list(csv.DictReader(io.StringIO(pg.evaluate("()=>buildLogsCSV()"))))
    s.check('every row has exactly the header columns', all(None not in r and None not in r.values() for r in rows), True)
    r = {x['ID']: x for x in rows}
    pick = lambda i: [r[i][k] for k in ('Unload(mins)', 'Dwell(mins)', 'IdleBefore(mins)', 'Status', 'ShiftDate')]
    s.check('101', pick('101'), ['30', '10', '', 'completed', '2026-11-25'])
    s.check('102', pick('102'), ['26', '0', '15', 'completed', '2026-11-25'])
    s.check('103', pick('103'), ['', '0', '', 'incomplete', '2026-11-25'])
    s.check('dates and quotes survive', ['8:10' in r['101']['StartTime'], '8:20' in r['101']['LaborStart'], r['OLD']['Account']], [True, True, 'A "B", C'])

    pg.evaluate(STUB); pg.evaluate("()=>exportLogsPDF()")
    pdf = pg.evaluate("()=>pdf"); t = pdf['tables']
    s.check('summary', 'Unloaded: 2   Avg unload: 28m   Avg idle: 15m   Avg dwell: 10m' in pdf['text'], True)
    s.check('unloaders', sorted(t['Unloaders']), sorted([[ann, '1', '0', '1', '', '30m'], [bob, '1', '0', '1', '', '26m']]))
    s.check('hourly', t['Hourly Breakdown'], [['1st hour', '1', '0', '1', '30m'], ['2nd hour', '1', '0', '1', '26m']])
    s.check('idle', t['Idle Time'], [['Door 9', '1', '15m', '15m', '15m']])
    s.check('dwell', t['Dwell Time'], [['Door 9', '1 of 2', '10m', '10m', '10m']])
    s.check('trailers: tonight only', [x[4] for x in t['Trailers']], ['103', '102', '101'])
    s.check('no characters the PDF font lacks', all(ord(c) < 256 and c != '\u00a0' for v in t.values() for row in v for x in row for c in x), True)
    s.check('file named for the shift', pdf['file'], 'wally-report-2026-11-25.pdf')

    # the next afternoon, before tonight's shift, it still reports the last one
    pg.clock.set_system_time(__import__('datetime').datetime(2026, 11, 26, 15, 0))
    pg.evaluate("()=>exportLogsPDF()")
    s.check('last shift the next day', [pg.evaluate("()=>pdf.file"), pg.evaluate("()=>pdf.tables['Unloaders'].length")], ['wally-report-2026-11-25.pdf', 2])
    s.done()
