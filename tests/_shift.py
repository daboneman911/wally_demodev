"""A live shift on a fixed clock (Wed 2026-11-25, 20:00 start) for the log tests."""
import datetime, os

PORT = os.environ.get('WALLY_TEST_PORT', '8899')


class Shift:
    def __init__(self, p):
        self.b = p.chromium.launch()
        self.pg = pg = self.b.new_page(viewport={"width": 375, "height": 812})
        self.errs, self.ok = [], True
        pg.on("pageerror", lambda e: self.errs.append(str(e)))
        pg.route("https://script.google.com/**", lambda r: r.abort())
        pg.clock.install(time=datetime.datetime(2026, 11, 25, 19, 50))
        pg.goto(f"http://localhost:{PORT}/index.html")
        pg.wait_for_selector("text=Home", timeout=10000)
        pg.evaluate("()=>{window.obsValidateAgainstDOP=()=>false;window.confirm=()=>true;window.alerts=[];window.alert=m=>alerts.push(m)}")
        self.at(20, 0)
        pg.evaluate("()=>confirmStartShift(false)")

    def at(self, h, m, s=0):
        self.pg.clock.set_system_time(datetime.datetime(2026, 11, 25 if h >= 12 else 26, h, m, s))

    def onboard(self, door, wid, unl='', stage=False):
        self.pg.evaluate("""([door,wid,unl,stage])=>{openArrivalModal(door);setType('Wally');byId('input-wally-id').value=wid;
            byId('select-unloader').value=unl;byId('input-onboard-time').value='';confirmArrival(stage)}""", [door, wid, unl, stage])

    def assign(self, door, unl):
        self.pg.evaluate("([door,unl])=>{openEditActiveModal(door);byId('edit-active-unloader').value=unl;saveActiveEdit()}", [door, unl])

    def finish(self, door):
        self.pg.evaluate("d=>finalizeCompletion(d,Date.now(),0)", door)

    def check(self, name, got, want):
        good = got == want
        self.ok &= good
        print(f"{'ok  ' if good else 'BAD '} {name}: {got}" + ('' if good else f'  (want {want})'))

    def done(self):
        print('\nALL PASS' if self.ok and not self.errs else '\nFAILURES')
        print('errors:', self.errs if self.errs else 'none')
        self.b.close()
