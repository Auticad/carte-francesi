"""Prove nel browser: trascinamento, mosse a mano, ripresa della partita, uso offline, partite intere guidate dal consiglio.
Uso: npm run build && npm run preview, poi python3 e2e/prove.py"""
import json, re
from playwright.sync_api import sync_playwright
URL = 'http://localhost:4177'
KEY = 'carte-francesi-v1'
def store(pg): return json.loads(pg.evaluate(f"localStorage.getItem('{KEY}')"))
def put(pg, f):
    """modifica la partita salvata e la riapre"""
    pg.wait_for_timeout(400); v = store(pg); f(v); pg.evaluate("location.hash='x'"); pg.goto('about:blank'); pg.context.add_init_script(f"if(!sessionStorage.getItem('k')){{sessionStorage.setItem('k','1');localStorage.setItem('{KEY}',{json.dumps(json.dumps(v))})}}")
def new(pg, name):
    pg.locator('.gname', has_text=name).first.click(); pg.get_by_role('button', name='Nuova partita').click(); pg.wait_for_timeout(250)
def ok(c, m): print(('ok   ' if c else 'NO   ') + m); assert c, m
with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def page(vp=(1280, 800), **k):
        c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, **k); g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.goto(URL); g.wait_for_timeout(300); return g
    # solitario: tocco, trascinamento, annulla
    pg = page(); new(pg, 'Klondike'); n0 = len(store(pg)['slots']) if pg.wait_for_timeout(400) is None else 0
    pg.locator('.slot.abs[aria-label="carta coperta"][tabindex="0"]').click(); pg.wait_for_timeout(400); ok(store(pg)['slots']['klondike']['sol']['moves'] == 1, 'Klondike: il mazzo gira')
    pg.get_by_role('button', name='Annulla mossa').click(); pg.wait_for_timeout(400); ok(len(store(pg)['slots']['klondike']['sol']['piles'][1]['c']) == 0, 'Klondike: annulla')
    pg = page(); new(pg, 'FreeCell'); pg.wait_for_timeout(400); s = store(pg)['slots']['freecell']['sol']; col = s['piles'][8]['c'][-1]
    lab = pg.locator('.slot.abs'); order = sorted(c for q in s['piles'] for c in q['c']); card = lab.nth(order.index(col)); a = card.bounding_box(); cell = pg.locator('.place.cella').nth(2).bounding_box()
    pg.mouse.move(a['x'] + 30, a['y'] + 30); pg.mouse.down(); pg.mouse.move(cell['x'] + 40, cell['y'] + 50, steps=8); pg.mouse.up(); pg.wait_for_timeout(450); ok(store(pg)['slots']['freecell']['sol']['piles'][2]['c'] == [col], 'FreeCell: carta trascinata nella cella')
    # ripresa dopo ricarica
    pg.reload(); pg.wait_for_timeout(300); ok(pg.locator('.gcard b', has_text='in corso').count() == 1, 'partita segnata in corso'); pg.locator('.gname', has_text='FreeCell').click(); pg.get_by_role('button', name='Riprendi').click(); pg.wait_for_timeout(300); ok(pg.locator('.board').count() == 1, 'partita ripresa')
    # trascinamento con il dito
    pg = page((390, 844), has_touch=True, is_mobile=True); new(pg, 'FreeCell'); pg.wait_for_timeout(400); s = store(pg)['slots']['freecell']['sol']; order = sorted(c for q in s['piles'] for c in q['c']); col = s['piles'][9]['c'][-1]; a = pg.locator('.slot.abs').nth(order.index(col)).bounding_box(); cell = pg.locator('.place.cella').nth(0).bounding_box(); cd = pg.context.new_cdp_session(pg)
    pt = lambda x, y: [{'x': x, 'y': y}]
    cd.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pt(a['x'] + 15, a['y'] + 20)})
    for k in range(1, 9): cd.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pt(a['x'] + 15 + (cell['x'] + 20 - a['x'] - 15) * k / 8, a['y'] + 20 + (cell['y'] + 25 - a['y'] - 20) * k / 8)})
    cd.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(450); ok(store(pg)['slots']['freecell']['sol']['piles'][0]['c'] == [col], 'telefono: trascinamento con il dito')
    # Machiavelli: scomporre un gruppo del tavolo a mano. 4-5-6-7 di cuori sul tavolo, 7 di picche e di quadri in mano
    pg = page(); new(pg, 'Machiavelli')
    def setm(v):
        t = v['slots']['machiavelli']['table']; g = [16, 17, 18, 19]; h = [6, 32, 40]; t['table'] = [g]; t['hands'][0] = h; t['from'] = {'table': [g], 'hand': h}; t['at'] = 0
    put(pg, setm); pg.goto(URL); pg.wait_for_timeout(300); pg.locator('.gname', has_text='Machiavelli').click(); pg.get_by_role('button', name='Riprendi').click(); pg.wait_for_timeout(300)
    for n in ['sette di picche', 'sette di quadri', 'sette di cuori']: pg.get_by_role('button', name=n, exact=True).click()
    pg.screenshot(path='/tmp/s/mach.png'); pg.get_by_role('button', name='Nuovo gruppo').click(); pg.wait_for_timeout(300); ok(pg.locator('.group').count() == 2, 'Machiavelli: gruppo scomposto'); pg.get_by_role('button', name='Conferma').click(); pg.wait_for_timeout(400); ok(len(store(pg)['slots']['machiavelli']['table']['hands'][0]) == 1, 'Machiavelli: mossa confermata')
    # mossa non valida spiegata
    pg = page(); new(pg, 'Scala 40'); pg.wait_for_timeout(300)
    if pg.locator('button.zone').count(): pg.locator('button.zone').nth(1).click(); pg.wait_for_timeout(200); ok('aperto' in pg.locator('.prompt').inner_text(), 'Scala 40: spiegazione della mossa non valida')
    # partite intere con il consiglio, avversari veloci
    pg = page(); pg.get_by_role('button', name='Opzioni').click(); pg.get_by_role('button', name='veloce').click(); pg.get_by_role('button', name='Chiudi').click()
    for name, k in [('8 Americano', 1), ('Asso che fugge', 2), ('Cuori', 1), ('Bridge', 1), ('Burraco', 1), ('Texas Hold’em', 3), ('Blackjack', 3), ('Presidente', 1), ('Dubito', 1)]:
        new(pg, name); hands = 0
        for _ in range(900):
            r = pg.locator('.result')
            if r.count():
                hands += 1
                if hands >= k or pg.locator('.final').count(): break
                r.get_by_role('button').click(); pg.wait_for_timeout(60); continue
            if pg.locator('.prompt.mine').count():
                pg.get_by_role('button', name='Consiglio').click(); pg.wait_for_timeout(40); g = pg.get_by_role('button', name='Gioca così')
                if g.count(): g.click()
            pg.wait_for_timeout(60)
        ok(hands >= 1, f'{name}: {hands} mani giocate fino in fondo; {pg.locator(".result h2").inner_text()}'); pg.get_by_role('button', name='Tutti i giochi').click()
    # offline
    pg = page(); pg.evaluate('navigator.serviceWorker.ready.then(()=>1)'); pg.wait_for_timeout(1500); pg.context.set_offline(True); pg.reload(); pg.wait_for_timeout(500); ok(pg.locator('.gcard').count() == 17, 'si apre senza rete'); new(pg, 'Spider'); ok(pg.locator('.board').count() == 1, 'si gioca senza rete')
    print('errori nella pagina:', errs); assert not errs; b.close()
