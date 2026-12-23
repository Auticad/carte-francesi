"""Schermate dei giochi su PC e telefono. Uso: python3 e2e/schermate.py <cartella> [id ...] (con «npm run preview» attivo)."""
import sys
from playwright.sync_api import sync_playwright
URL = 'http://localhost:4177'
IDS = ['scala40', 'burraco', 'machiavelli', 'pinnacolo', 'gin', 'dubito', 'presidente', 'otto', 'asso', 'poker', 'blackjack', 'bridge', 'cuori', 'klondike', 'spider', 'freecell', 'piramide']
out, ids = sys.argv[1], sys.argv[2:] or IDS
with sync_playwright() as p:
    b = p.chromium.launch()
    for tag, vp in [('pc', (1280, 800)), ('tel', (390, 844))]:
        pg = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, device_scale_factor=1).new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(URL); pg.wait_for_timeout(300); pg.screenshot(path=f'{out}/{tag}-home.png', full_page=True)
        for i in ids:
            name = {'scala40': 'Scala 40', 'burraco': 'Burraco', 'machiavelli': 'Machiavelli', 'pinnacolo': 'Pinnacolo', 'gin': 'Gin Rummy', 'dubito': 'Dubito', 'presidente': 'Presidente', 'otto': '8 Americano', 'asso': 'Asso che fugge', 'poker': 'Texas Hold’em', 'blackjack': 'Blackjack', 'bridge': 'Bridge', 'cuori': 'Cuori', 'klondike': 'Klondike', 'spider': 'Spider', 'freecell': 'FreeCell', 'piramide': 'Piramide'}[i]
            pg.locator('.gname', has_text=name).first.click(); pg.wait_for_timeout(100)
            if i == ids[0]: pg.screenshot(path=f'{out}/{tag}-scelta.png')
            pg.get_by_role('button', name='Nuova partita').click(); pg.wait_for_timeout(400)
            # alcune mosse con il consiglio, per arrivare a un tavolo gia' avviato
            for _ in range(9 if i in ('klondike', 'spider', 'freecell', 'piramide') else 7):
                if pg.locator('.result').count(): break
                pg.get_by_role('button', name='Consiglio').click(); pg.wait_for_timeout(120)
                g = pg.get_by_role('button', name='Gioca così')
                if g.count(): g.first.click()
                pg.wait_for_timeout(450)
            pg.wait_for_timeout(500); pg.screenshot(path=f'{out}/{tag}-{i}.png')
            over = pg.evaluate('document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight + 1')
            if over: print(tag, i, 'pagina fuori misura')
            pg.get_by_role('button', name='Tutti i giochi').click()
        print(tag, 'errori:', errs)
    b.close()
