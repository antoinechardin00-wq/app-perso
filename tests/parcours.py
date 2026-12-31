"""Parcours complet dans un vrai navigateur, horloge fixée. Lancer : python3 tests/parcours.py"""
import asyncio, json, subprocess, sys, time
from playwright.async_api import async_playwright

PORT = 8765
URL = f"http://127.0.0.1:{PORT}/index.html"

async def seance_a(pg, reps_max=True):
    await pg.click('[data-a="demarrer"][data-id="A"]')
    n = await pg.evaluate("document.querySelectorAll('.serie:not(.titres)').length")
    assert n == 4, n
    for ex in range(6):
        rows = await pg.locator('.serie:not(.titres)').count()
        for i in range(rows):
            if reps_max and ex == 0:
                await pg.fill(f'input[data-k="reps"][data-i="{i}"]', "10")
            await pg.click(f'[data-a="serie"][data-i="{i}"]')
        if ex < 5: await pg.click('[data-a="exo"][data-d="1"]')
    await pg.click('[data-a="terminer"]')

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=".", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--proxy-bypass-list=127.0.0.1;localhost", "--no-proxy-server"])
            ctx = await b.new_context(viewport={"width": 390, "height": 844})
            await ctx.grant_permissions(["clipboard-read", "clipboard-write"])
            pg = await ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "fonts" not in m.text and "ERR_" not in m.text else None)
            await pg.clock.install(time="2027-01-04T18:30:00")
            await pg.goto(URL); await pg.wait_for_selector("h1")
            t = await pg.inner_text("main")
            assert "SEMAINE 1 SUR 12" in t.upper() and "Séance A" in t, t[:200]
            # 1. séance A, toutes les séries au maximum sur le rowing
            await seance_a(pg)
            assert "Séance enregistrée" in await pg.inner_text("main")
            await pg.click('nav a[data-vue="aujourdhui"]')
            assert "Séance faite" in await pg.inner_text("main")
            # 2. point du jour
            await pg.click('a[href="#point"]'); await pg.wait_for_selector('[data-a="enregistrer-point"]')
            await pg.fill('input[data-k="coucher"]', "01:00"); await pg.fill('input[data-k="lever"]', "06:30")
            assert "5,5 h" in await pg.inner_text("#v-duree")
            await pg.fill('#poids', "62.4"); await pg.click('[data-a="zone"][data-v="Genou"]')
            assert await pg.input_value('#poids') == "62.4", "le poids saisi doit survivre au choix d'une zone"
            await pg.click('[data-a="enregistrer-point"]')
            assert "FAIT" in (await pg.inner_text('a[href="#point"]')).upper()
            # 2 bis. repas, compléments, shaker, étirements du matin
            for sel in ('[data-a="repas"][data-id="petitdej"]', '[data-a="repas"][data-id="creatine"]', '[data-a="shaker"][data-v="maison"]', '[data-a="simple-fait"][data-id="matin"]'):
                await pg.click(sel)
            # 2 ter. type de jour, petit-déjeuner au choix, boissons, courses
            assert "Restaurant d'entreprise" in await pg.inner_text("main") and "Gamelle" in await pg.inner_text("main")
            await pg.click('[data-a="type-jour"][data-v="ecole"]')
            t = await pg.inner_text("main"); assert "Gamelle" in t and "Restaurant d'entreprise" not in t, t
            await pg.click('[data-a="choix-petitdej"][data-v="oeufs"]'); assert "3 œufs brouillés" in await pg.inner_text("main")
            for sel in ('[data-a="eau"][data-ml="250"]', '[data-a="eau"][data-ml="250"]', '[data-a="eau"][data-ml="500"]'):
                await pg.click(sel)
            assert "1 L sur 3 L" in await pg.inner_text("main")
            await pg.fill("#eau-libre", "330"); await pg.click('[data-a="eau-libre"]'); assert "1,33 L sur 3 L" in await pg.inner_text("main")
            await pg.click('[data-a="boisson-annuler"][data-t="eau"]'); assert "1 L sur 3 L" in await pg.inner_text("main")
            await pg.click('[data-a="cafe"][data-v="expresso"]'); await pg.click('[data-a="cafe"][data-v="grand"]'); await pg.click('[data-a="the"]')
            t = await pg.inner_text("main"); assert "1 expresso · 1 mug" in t and "1 tasse" in t, t
            await pg.click('a[href="#courses"]'); t = await pg.inner_text("main")
            assert "Œufs" in t and "25" in t and "3,2 L" not in t, t
            await pg.click('[data-a="course"][data-nom="Œufs"]'); assert await pg.locator('[data-a="course"][data-nom="Œufs"].on').count() == 1
            # stock, remplacement, goûts
            await pg.fill("#stock-nom", "Riz"); await pg.fill("#stock-q", "500"); await pg.click('[data-a="stock-ajouter"]')
            assert "Déjà couvert par ton stock : Riz." in await pg.inner_text("main")
            await pg.fill("#stock-nom", "Chocolat"); await pg.select_option("#stock-u", ""); await pg.click('[data-a="stock-ajouter"]')
            await pg.select_option('select[data-nom="Poulet"]', "Dinde")
            assert await pg.locator('[data-a="course"][data-nom="Dinde"]').count() == 1 and await pg.locator('[data-a="course"][data-nom="Poulet"]').count() == 0
            await pg.fill("#gout-aime", "Riz au curry"); await pg.click('[data-a="gout-ajouter"][data-k="aime"]')
            t = await pg.inner_text("main"); assert "Riz au curry" in t and "Saumon" in t and "Chocolat" in t, t
            await pg.screenshot(path="tests/courses.png", full_page=True)
            await pg.click('nav a[data-vue="aujourdhui"]')
            await pg.click('[data-a="ouvrir-simple"][data-id="matin"]'); assert "Chat-vache" in await pg.inner_text("main")
            await pg.click('nav a[data-vue="aujourdhui"]')
            # 3. rechargement : tout est encore là
            await pg.reload(); await pg.wait_for_selector("h1")
            t = await pg.inner_text("main"); assert "Pris · fait maison" in t and "Faits" in t and t.count("Pris") >= 2, t
            assert "Patate douce 350 g" in t and "3 idées de recettes" in t, t
            assert "1 L sur 3 L" in t and "3 œufs" in t and "Gamelle" in t, t
            ordre = [t.index(x) for x in ("Séance A", "Eau", "Petit-déjeuner", "Étirements du matin", "Repas du midi", "Shaker", "Point du jour", "Repas du soir", "Routine du soir", "TA SEMAINE", "Sauvegarde")]
            assert ordre == sorted(ordre), ordre
            await pg.screenshot(path="tests/aujourdhui.png", full_page=True)
            await pg.click('nav a[data-vue="seance"]')
            assert "séance A" in await pg.inner_text("main")
            shot1 = await pg.screenshot(path="tests/seance-liste.png", full_page=True)
            # 4. une semaine plus tard : deuxième séance au maximum → proposition de progression
            await pg.clock.set_fixed_time("2027-01-11T18:30:00")
            await pg.goto(URL + "#aujourdhui"); await pg.reload(); await pg.wait_for_selector("h1")
            await pg.click('[data-a="demarrer"][data-id="A"]')
            t = await pg.inner_text("main"); assert "Échauffement d'abord" in t and "Corde à sauter" in t
            await pg.screenshot(path="tests/saisie.png", full_page=True)
            await pg.click('[data-a="abandonner"]'); await pg.click('[data-a="abandonner"]')
            assert "abandonnée" in await pg.inner_text("main")
            await seance_a(pg)
            await pg.click('nav a[data-vue="aujourdhui"]')
            t = await pg.inner_text("main")
            assert "à 14 kg" in t and "SAUVEGARDE À FAIRE" in t.upper(), t
            await pg.click('[data-a="accepter"]')
            await pg.click('nav a[data-vue="reglages"]')
            assert await pg.input_value('input[data-f="charge"][data-k="rowing"]') == "14"
            # soins et compléments : routine, option activée, produit à racheter, retour dans les courses et la journée
            await pg.goto(URL + "#soins"); await pg.wait_for_selector("h1"); t = await pg.inner_text("main")
            assert "SOINS" in t.upper() and "Gel natif d'aloe vera" in t and "Créatine monohydrate" in t and "Crème solaire si" not in t, t[:400]
            await pg.click('[data-a="soin-fait"][data-id="matin"]')
            await pg.click('[data-a="complement-option"][data-id="magnesium"]')
            await pg.click('[data-a="soin-racheter"][data-id="aloe"]')
            assert await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            await pg.screenshot(path="tests/soins.png", full_page=True)
            await pg.reload(); await pg.wait_for_selector("h1"); t = await pg.inner_text("main")
            assert "Fait aujourd'hui" in t and "Je le prends en ce moment" in t and "Dans la liste" in t
            await pg.goto(URL + "#courses"); await pg.wait_for_selector("h1"); t = await pg.inner_text("main")
            assert "à racheter" in t.lower() and "Gel natif d'aloe vera" in t
            await pg.goto(URL + "#aujourdhui"); await pg.wait_for_selector("h1"); t = await pg.inner_text("main")
            assert "Soins du matin" in t and "Soins du soir" in t and "Magnésium" in t and "Soins et compléments" in t
            assert await pg.get_attribute('[data-a="soin-fait"][data-id="matin"]', "aria-pressed") == "true"
            await pg.click('[data-a="repas"][data-id="magnesium"]')
            # préremplissage : charge montée à 14 kg, répétitions au bas de la fourchette ; pompes reprises de la dernière fois
            await pg.click('nav a[data-vue="seance"]'); await pg.click('[data-a="demarrer"][data-id="A"]')
            assert await pg.input_value('input[data-k="kg"][data-i="0"]') == "14" and await pg.input_value('input[data-k="reps"][data-i="3"]') == "8"
            t = await pg.inner_text("main"); assert "La dernière fois" in t and "10 / 10 / 10 / 10 à 12 kg" in t and "montée à 14 kg" in t, t[:600]
            await pg.fill('input[data-k="reps"][data-i="0"]', "9"); await pg.click('[data-a="serie"][data-i="0"]')
            await pg.click('[data-a="exo"][data-d="1"]')
            t = await pg.inner_text("main"); assert "8 / 8 / 8 / 8" in t and "préremplies" in t, t[:600]
            for _ in range(4): await pg.click('[data-a="exo"][data-d="1"]')
            await pg.click('[data-a="terminer"]')
            await pg.click('a[href="#progression"]'); t = await pg.inner_text("main")
            assert "PROGRESSION" in t.upper() and "12 → 14 kg" in t and "+2 kg" in t.lower(), t[:800]
            assert await pg.locator("svg.courbe").count() >= 3
            assert await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            await pg.screenshot(path="tests/progression.png", full_page=True)
            await pg.emulate_media(color_scheme="dark"); await pg.screenshot(path="tests/progression-sombre.png", full_page=True); await pg.emulate_media(color_scheme="light")
            await pg.click('nav a[data-vue="reglages"]')
            # 5. bilan
            await pg.click('nav a[data-vue="bilan"]')
            bilan = await pg.input_value("#bilan")
            assert bilan.startswith("BILAN v1") and "semaine 2 sur 12" in bilan and "Progression" in bilan, bilan
            await pg.click('[data-a="bilan-semaine"][data-d="-1"]')
            assert "62.4 kg" in await pg.input_value("#bilan")
            assert "1 repas sur 3 · shaker fait maison · créatine oui" in await pg.input_value("#bilan")
            assert "eau 1 L · café 2 · thé 1" in await pg.input_value("#bilan")
            t = await pg.input_value("#bilan"); assert "Poulet → Dinde" in t and "aime : Riz au curry" in t and "Riz 500g" in t, t
            await pg.click('[data-a="copier"]'); await pg.wait_for_selector(".flash")
            assert (await pg.evaluate("navigator.clipboard.readText()")).startswith("BILAN v1")
            # 6. sauvegarde, effacement, restauration
            await pg.click('nav a[data-vue="reglages"]'); await pg.click('[data-a="preparer-export"]')
            sauvegarde = await pg.input_value("#export"); assert len(json.loads(sauvegarde)["seances"]) == 3
            await pg.click('[data-a="effacer"]'); await pg.click('[data-a="effacer"]')
            await pg.click('nav a[data-vue="seance"]'); assert "Aucune séance enregistrée" in await pg.inner_text("main")
            await pg.click('nav a[data-vue="reglages"]')
            await pg.fill("#import", "n'importe quoi"); await pg.click('[data-a="verifier-import"]')
            assert "pas une sauvegarde lisible" in await pg.inner_text("main")
            await pg.fill("#import", sauvegarde); await pg.click('[data-a="verifier-import"]')
            assert "3 séance(s)" in await pg.inner_text("main")
            await pg.click('[data-a="appliquer-import"]'); await pg.click('[data-a="appliquer-import"]')
            await pg.reload(); await pg.wait_for_selector("h1"); await pg.click('nav a[data-vue="seance"]')
            t = await pg.inner_text("main"); assert t.count("séance A") == 3, t[-600:]
            # 7. sommeil court deux nuits de suite un jour de séance → alerte, puis allègement
            await pg.clock.set_fixed_time("2027-01-12T08:00:00"); await pg.reload(); await pg.wait_for_selector("h1")
            for jour in ("2027-01-12T08:00:00", "2027-01-13T08:00:00"):
                await pg.clock.set_fixed_time(jour); await pg.reload(); await pg.wait_for_selector("h1")
                await pg.goto(URL + "#point"); await pg.wait_for_selector('[data-a="enregistrer-point"]')
                await pg.fill('input[data-k="coucher"]', "01:00"); await pg.fill('input[data-k="lever"]', "06:30")
                await pg.click('[data-a="enregistrer-point"]')
            t = await pg.inner_text("main"); assert "SOMMEIL COURT" in t.upper(), t
            await pg.click('[data-a="decider"][data-choix="Alléger"]')
            await pg.click('[data-a="demarrer"][data-id="C"]')
            assert await pg.locator('.serie:not(.titres)').count() == 3, "pistol squat : 4 séries moins 1"
            # 8. planning, largeur, thème sombre
            await pg.click('nav a[data-vue="planning"]'); await pg.screenshot(path="tests/planning.png", full_page=True)
            for v in ("aujourdhui", "seance", "planning", "bilan", "reglages", "point"):
                await pg.goto(URL + "#" + v); await pg.wait_for_selector("h1")
                ov = await pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                assert ov <= 0, (v, ov)
            await pg.emulate_media(color_scheme="dark"); await pg.goto(URL + "#reglages"); await pg.screenshot(path="tests/reglages-sombre.png", full_page=True)
            assert not errs, errs
            print("PARCOURS OK · aucune erreur de page")
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
