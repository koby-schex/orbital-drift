"""Run with Python Playwright and Chromium. Uses only a disposable browser profile."""
import os
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def ready(page):
    page.wait_for_function("storageReady && pendingWrites === 0", timeout=8000)


def slots(page):
    return page.evaluate("""() => new Promise((resolve, reject) => {
      const read = journeyDB.transaction("journey").objectStore("journey").get("slots");
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
    })""")


def run(browser, url):
    context = browser.new_context(service_workers="block", viewport={"width":390,"height":844})

    def tab():
        page = context.new_page()
        page.goto(url)
        ready(page)
        return page

    a = tab()
    a.evaluate("startNew()")
    ready(a)
    for delay in [0, 250]:
        b = tab()
        b.evaluate("continueGame(); openPause(); game.resources.Alloy += 41; saveGame(true)")
        ready(b)
        latest = slots(b)
        a.wait_for_timeout(delay)
        a.reload()
        ready(a)
        assert slots(a) == latest
        b.close()
        a.evaluate("continueGame();openPause()")
    # Suppress change notifications to force both writers through the database check.
    b = tab()
    b.evaluate("continueGame();openPause()")
    for page in [a,b]:
        page.evaluate("window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)")
    base = slots(a)
    for page, amount in [(a,301),(b,302)]:
        page.evaluate("n=>{game.resources.Alloy=n;saveGame(true)}", amount)
    for page in [a,b]:
        page.wait_for_function("pendingWrites===0")
    assert a.evaluate("storageReady") != b.evaluate("storageReady")
    winner, stale = (a,b) if a.evaluate("storageReady") else (b,a)
    current = slots(winner)
    assert current["backup"] == base["primary"]
    stale.evaluate("deleteSave(); resetSaveAndRun(); acceptConfirm(); saveGame(true)")
    stale.evaluate("""async text=>{await importSaveFile(new File([text],"old.json"));acceptConfirm()}""",
                   base["primary"])
    stale.close()
    assert slots(winner) == current
    # A legacy worker can write both old keys after deployment.
    winner.evaluate("x=>{localStorage.setItem(SAVE_KEY,x);localStorage.setItem(SAVE_BACKUP_KEY,x)}",
                    base["primary"])
    winner.reload()
    ready(winner)
    assert slots(winner) == current
    # Hold a transaction open and kill its owner before it can commit.
    doomed = tab()
    doomed.evaluate("""() => {
      const tx=journeyDB.transaction("journey","readwrite"), s=tx.objectStore("journey");
      s.put({token:"partial",primary:null,backup:null},"slots");
      function hold(){s.get("slots").onsuccess=hold}
      hold();
    }""")
    doomed.close()
    assert slots(winner) == current
    winner.evaluate("continueGame();openPause();game.frigate.built=true;placeShipAtFrigate()")
    ev = winner.evaluate
    for phase in ["early","finale","retreat","ambient"]:
        ev("generateExpeditionOffers(true);acceptExpedition(expeditionState().offers[0].id)")
        if phase == "ambient":
            ev("spawnAmbientThreat()")
        elif phase != "early":
            ev("""() => {
              const arc=expeditionState().active;
              arc.stageIndex=arc.stages.length-2;
              const step=currentExpeditionStage();
              trackExpeditionProgress(step.type,step.goal);
            }""")
            assert ev("game.majorThreat.runId===expeditionState().active.runId")
        if phase == "retreat":
            ev("game.ship.hull=7;resolveMajorThreat(game.majorThreat.strategies[0].key)")
            assert ev("game.ship.hull===7 && game.majorThreat.setbacks===1")
        ev("archiveExpedition();acceptConfirm()")
        ready(winner)
        winner.reload()
        ready(winner)
        ev("continueGame();openPause();placeShipAtFrigate()")
        assert ev("!expeditionState().active")
        if phase == "ambient":
            assert ev("game.majorThreat.source==='ambient'")
            ev("game.majorThreat.readiness=100;resolveMajorThreat(game.majorThreat.strategies[0].key)")
        assert ev("!game.majorThreat")
    ev("""() => {
      const state=expeditionState();
      acceptExpedition(state.offers.find(x=>x.threatKey!==state.history[1].threatKey).id);
      const arc=state.active;
      arc.stageIndex=arc.stages.length-2;
      const step=currentExpeditionStage();
      trackExpeditionProgress(step.type,step.goal);
      if(game.majorThreat.runId!==arc.runId || game.majorThreat.templateKey!==arc.threatKey)
        throw Error("Wrong finale");
      game.majorThreat.readiness=100;
      resolveMajorThreat(game.majorThreat.strategies[0].key);
    }""")
    ready(winner)
    assert ev("!game.majorThreat && !expeditionState().active && expeditionState().completed===1")
    ev("deleteSave()")
    ready(winner)
    winner.reload()
    ready(winner)
    assert slots(winner)["primary"] is None and slots(winner)["backup"] is None
    context.close()

    # First launch with a broken legacy primary and a valid older backup.
    legacy = json.loads(base["primary"])
    legacy.pop("revision", None)
    legacy["majorThreat"] = {"source":"expedition","status":"active","templateKey":"void-leviathan"}
    backup = json.dumps(legacy)
    context = browser.new_context(service_workers="block")
    page = context.new_page()
    page.goto(url+"manifest.webmanifest")
    page.evaluate("""raw => {
      localStorage.setItem("orbital-drift-save-v12","{broken");
      localStorage.setItem("orbital-drift-save-backup-v1",raw);
    }""",backup)
    page.goto(url)
    ready(page)
    page.evaluate("continueGame();openPause()")
    ready(page)
    assert page.evaluate("hasActiveJourney && !game.majorThreat")
    assert slots(page)["backup"] == backup
    context.close()
    print("Passed save races, interruption, deletion, archive, retreat, ambient and replacement finale")


def touch_recovery(browser, url, width, height):
    """No save fixture or state changes. Touch controls only, timed by visible cues."""
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True)
    page.goto(url)
    ready(page)
    page.tap("#newGameBtn")
    page.tap("#nextOnboard")
    page.wait_for_selector("#orbitRelease.release-mode")
    page.tap("#orbitRelease")
    page.wait_for_function("ui.objectivePillTitle.textContent.includes('another pass')", timeout=60000)
    page.tap("#objectivePill")
    assert page.evaluate("game.ship.lockBody === 'Earth'")
    session = page.context.new_cdp_session(page)
    for attempt in range(3):
        thrust = page.locator("#touchThrust").bounding_box()
        release = page.locator("#orbitRelease").bounding_box()
        session.send("Input.dispatchTouchEvent", dict(type="touchStart", touchPoints=[
            dict(x=thrust["x"]+25, y=thrust["y"]+25)]))
        page.wait_for_function("ui.orbitRelease.classList.contains('aligned')", timeout=60000)
        session.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[]))
        page.touchscreen.tap(release["x"]+25, release["y"]+25)
        page.wait_for_function("""ui.objectivePillSub.textContent.includes('LOCK now') ||
            ui.objectivePillTitle.textContent.includes('another pass')""", timeout=60000)
        if page.is_visible("#orbitRelease.lock-mode"):
            page.touchscreen.tap(release["x"]+25, release["y"]+25)
            if page.evaluate("game.ship.lockBody === 'Mars'"):
                break
        page.wait_for_function("ui.objectivePillTitle.textContent.includes('another pass')", timeout=60000)
        page.tap("#objectivePill")
    assert page.evaluate("game.ship.lockBody === 'Mars'")
    page.tap("#smartBtn")
    page.wait_for_selector("#discoveryOverlay.show")
    page.tap("#discoveryText")
    for expanded in (False, True):
        if expanded:
            page.tap("#surveyDetails summary")
        for selector in ("#discoveryCapture", "#surveyContinue"):
            bounds = page.locator(selector).bounding_box()
            assert bounds and bounds["y"] + bounds["height"] <= height, bounds
        assert not page.is_visible("#toasts .toast")
    page.tap("#discoveryCapture")
    assert page.evaluate("game.captured.has('Mars')")
    print("Touch recovery and first Claim passed at", width, "on retry", attempt+1)
    page.close()


def first_crossing(browser, url):
    for width, height in [(320, 568), (390, 844)]:
        touch_recovery(browser, url, width, height)
        page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url)
        ready(page)
        page.tap("#newGameBtn")
        page.tap("#nextOnboard")
        ev = page.evaluate
        assert ev("game.ship.lockBody === 'Earth' && !!firstApproach()")
        assert ev("""() => {
          const target = {x:100,y:0,vx:2};
          const ship = {x:0,y:0,vx:1,vy:0};
          const away = approachVector(ship,target,null);
          ship.vx = 5;
          const toward = approachVector(ship,target,null);
          return away.closing === -1 && !away.aligned && toward.closing === 3 && toward.aligned;
        }""")
        assert ev("""() => {
          const {right} = menuLauncher.getBoundingClientRect();
          return right <= pauseBtn.getBoundingClientRect().left;
        }""")
        ev("""lockShipToBody(body('Mars'));followShipCamera(200)""")
        assert ev("!firstApproach()")
        for landscape in (900, 901, 932, 1024):
            page.set_viewport_size(dict(width=landscape, height=430))
            assert page.is_visible("#touchThrust") and page.is_visible("#stick")
            assert not ev("keyboardFlight()")
        page.set_viewport_size(dict(width=width, height=height))
        ev("""game.frigate.built=true;game.missionStage=6;placeShipAtFrigate();
              jumpSystem();openMenu('hub')""")
        page.get_by_text("Track this signal", exact=True).first.tap(timeout=4000)
        assert ev("currentTarget().type === 'signal'")
        ready(page)
        page.reload()
        ready(page)
        ev("continueGame()")
        assert ev("currentTarget()?.type === 'signal'")
        ev("placeShipAtFrigate();game.ship.fuel=game.ship.maxFuel/2")
        assert ev("smartAction().label === 'Refuel at Pioneer'")
        ev("game.ship.fuel=game.ship.maxFuel;openMenu('hub')")
        assert ev("smartAction().label === 'Jump Outward'")
        page.get_by_text("Untrack signal", exact=True).tap(timeout=4000)
        assert ev("!manualTargetName")
        page.get_by_text("Track this signal", exact=True).first.tap(timeout=4000)
        ev("""game.ship.orbitLocked=false;game.ship.x=game.sectorEvent.x;
              game.ship.y=game.sectorEvent.y;game.ship.vx=game.ship.vy=0;
              smartAction().run()""")
        assert ev("game.sectorEvent.mysteryScanned && smartAction().label === 'Respond'")
        ev("""placeShipAtFrigate();
             expeditionState().offers=[makeExpeditionOffer(expeditionTemplate("vanished-surveyors"),1)];
             acceptExpedition(expeditionState().offers[0].id)""")
        assert ev("commandLead().includes('Find a fresh signal') && currentExpeditionStage().progress===0")
        ev("""game.ship.orbitLocked=false;game.ship.x=game.sectorEvent.x+190;
              game.ship.y=game.sectorEvent.y;game.ship.vx=game.ship.vy=0""")
        assert ev("smartAction().label !== 'Respond'")
        ev("game.ship.x=game.sectorEvent.x;smartAction().run()")
        assert ev("document.body.classList.contains('encounter-open')")
        assert not errors, errors
        page.close()
    print("Passed portrait first flight and tracking through reload, scan and response")


def return_with_lead(browser, url):
    context = browser.new_context(has_touch=True, viewport=dict(width=320, height=568))
    page = context.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    ready(page)
    page.tap("#newGameBtn")
    page.tap("#nextOnboard")
    ev = page.evaluate
    ev("""game.missionStage=3;lockShipToBody(body('Venus'));scanPlanet('Venus')""")
    assert not page.is_visible("#discoveryCapture")
    assert "Record survey" in page.text_content("#surveyContinue")
    assert "Standard planetary" not in page.text_content("#discoveryText")
    page.tap("#surveyContinue")
    ev("capture()")
    assert ev("!game.captured.has('Venus')")
    ev("game.ship.orbitLocked=false;showDiscovery(body('Venus'))")
    assert not page.is_visible("#discoveryCapture")
    assert "Record survey" in page.text_content("#surveyContinue")
    page.tap("#surveyContinue")
    assert ev("game.missionStage=5;!violetLesson(body('Venus'))")
    assert ev("journalText('Mars fully surveyed') === 'Redglass Shelf fully surveyed'")
    ev("""game.frigate.built=true;game.missionStage=6;placeShipAtFrigate();jumpSystem()""")
    assert ev("nearestSectorEvent().d < 720")
    ev("""game.resources.Helium3=12;game.sectorEvent.encounterKey='coalition_refuge';
        Object.assign(game.ship,{orbitLocked:false,x:game.sectorEvent.x,y:game.sectorEvent.y,vx:0,vy:0});
        scanSectorMystery();openExplorationEncounter()""")
    page.tap("#jumpChoices")
    page.tap('[data-encounter-choice="1"]')
    assert "Recognized" in page.inner_text("#encounterContext")
    page.tap("#pinResult")
    assert "A City Without a Sun" in page.inner_text(".approach-card")
    assert ev("evidenceLead(saveState().worldEvents.pin,saveState()).title==='A City Without a Sun'")
    ready(page)
    page.reload()
    ready(page)
    assert "A City Without a Sun" in page.inner_text("#titleJourney")
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=20000)
    context.set_offline(True)
    page.reload()
    ready(page)
    assert "A City Without a Sun" in page.inner_text("#titleJourney")
    page.tap("#loadBtn")
    page.tap("#menuLauncher")
    page.get_by_text("Unpin lead",exact=True).first.tap()
    assert ev("!worldEventState().pin && !!worldEventState().pendingLead")
    page.get_by_text("Pin this lead",exact=True).first.tap()
    page.get_by_text("Choose crossing",exact=True).first.tap()
    page.wait_for_selector("#crossing-atlas")
    ev("closeMenu();placeShipAtFrigate();game.ship.fuel=game.ship.maxFuel/2")
    assert ev("smartAction().label==='Refuel at Pioneer'")
    ev("refuel()")
    assert ev("smartAction().label==='Jump Outward'")
    ev("jumpSystem()")
    assert ev("commandLead().includes('Decode the next signal')")
    ev("""Object.assign(game.ship,{orbitLocked:false,x:game.sectorEvent.x,y:game.sectorEvent.y,vx:0,vy:0});
        scanSectorMystery()""")
    assert ev("!worldEventState().pin && !worldEventState().pendingLead")
    ready(page)
    page.reload()
    ready(page)
    assert "Pinned" not in page.inner_text("#titleJourney")
    ev("""continueGame(); expeditionState().history.unshift({runId:'test',themeKey:'vanished-surveyors',
        status:'completed',finding:'Charts',reviewed:true});setEvidencePin('chart:test')""")
    ready(page)
    page.reload()
    ready(page)
    assert "Compare a course correction" in page.inner_text("#titleJourney")
    ev("""continueGame();const formation=nearestReading();
        Object.assign(game.ship,{orbitLocked:false,x:formation.x,y:formation.y,vx:0,vy:0});
        scanPlanet(formation.name)""")
    assert ev("!worldEventState().pin && !!expeditionState().history[0].comparison")
    assert not errors, errors
    context.close()
    print("Passed Violet, donation, online and offline leads, crossing, retirement and chart comparison")




def discovery_payoff(browser, url):
    # Stage the archive and flight position, then drive the actual Command and HUD buttons.
    for mode in ("tracked", "direct", "pinned"):
        page = browser.new_page(has_touch=True, viewport=dict(width=320, height=568), service_workers="block")
        page.set_default_timeout(15000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url)
        ready(page)
        page.tap("#newGameBtn")
        page.tap("#nextOnboard")
        ev = page.evaluate
        ev("""game.frigate.built=true;game.missionStage=6;placeShipAtFrigate();jumpSystem();
          expeditionState().history.unshift({runId:'test',themeKey:'vanished-surveyors',name:'The Vanished Surveyors',
            status:'completed',finding:'Charts',reviewed:true,finalReward:{}});
          const first=nearestReading();
          Object.assign(game.ship,{orbitLocked:false,x:first.x,y:first.y,vx:0,vy:0});
          scanPlanet(first.name);scanPlanet(first.name)""")
        assert ev("!expeditionState().history[0].comparison")
        if mode == "tracked":
            ev("game.ship.x=9000;game.ship.y=9000;openMenu('hub')")
            page.get_by_text("Track for comparison", exact=True).first.tap()
            target = ev("chartRoute().target.name")
            ev("""offerCrossingLead({id:'other',sector:game.system.name,reputation:{}});
               setEvidencePin('signal:other')""")
            ready(page)
            page.reload()
            ready(page)
            ev("continueGame()")
            assert ev("chartRoute().target.name") == target
            ev("""const b=chartRoute().target;
              Object.assign(game.ship,{orbitLocked:false,x:b.x,y:b.y,vx:0,vy:0})""")
            page.wait_for_function("ui.smartBtn.textContent==='Scan & compare'")
            page.tap("#smartBtn")
            assert ev("!manualTargetName && !worldEventState().chartRoute && worldEventState().pin==='signal:other'")
        else:
            if mode == "pinned":
                ev("setEvidencePin('chart:test')")
            ev("""const b=nearestReading();
              Object.assign(game.ship,{orbitLocked:false,x:b.x,y:b.y,vx:0,vy:0});openMenu('hub')""")
            page.get_by_text("Scan & compare", exact=True).first.tap()
            assert ev("!worldEventState().pin && !manualTargetName")
        page.wait_for_function("ui.objectivePillTitle.textContent==='Course correction compared'")
        page.tap("#objectivePill")
        page.wait_for_selector("#comparison-0")
        assert ev("expeditionState().history[0].comparison")
        ready(page)
        page.reload()
        ready(page)
        ev("continueGame()")
        assert ev("expeditionState().history[0].comparison && !evidenceLead('chart:test')")
        assert not errors, errors
        page.close()
        print("Passed comparison", mode)

    for choice, method in enumerate(("bearing", "engine", "position")):
        width, height = [(390,844), (320,568), (932,430)][choice]
        page = browser.new_page(has_touch=True, viewport=dict(width=width, height=height), service_workers="block")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url)
        ready(page)
        page.tap("#newGameBtn")
        page.tap("#nextOnboard")
        ev = page.evaluate
        ev("""game.frigate.built=true;game.missionStage=6;placeShipAtFrigate();jumpSystem();
          game.resources.Helium3=12;encounterState().reputation.coalition=1;
          game.sectorEvent.encounterKey='coalition_refuge';
          game.settings.graphics='Low';game.settings.motion='Reduced';applySettings();
          Object.assign(game.ship,{orbitLocked:false,x:game.sectorEvent.x,y:game.sectorEvent.y,vx:0,vy:0});
          scanSectorMystery();openExplorationEncounter()""")
        page.tap("#jumpChoices")
        assert ev("document.activeElement.id==='choiceHeading'")
        page.tap('[data-encounter-choice="%d"]' % choice)
        assert page.is_visible("#cityResponse ."+method)
        page.tap("#encounterContinue")
        ready(page)
        page.reload()
        ready(page)
        ev("continueGame()")
        assert ev("worldEventState().pendingLead.method") == method
        ev("""placeShipAtFrigate();jumpSystem();
          Object.assign(game.ship,{orbitLocked:false,x:game.sectorEvent.x,y:game.sectorEvent.y,vx:0,vy:0});
          scanSectorMystery()""")
        assert ev("worldEventState().cityRecords[0].reward===fmt({BioGel:4,DataCores:4})")
        page.wait_for_function("ui.objectivePillSub.textContent==='View city evidence'")
        page.tap("#objectivePill")
        page.wait_for_selector("#city-evidence")
        assert ev("cityRecordHtml().includes(cityEvidence[worldEventState().cityRecords[0].method].finding)")
        assert not errors, errors
        page.close()
        print("Passed city evidence", method)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=ROOT)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            discovery_payoff(browser, "http://127.0.0.1:%d/" % server.server_port)
            return_with_lead(browser, "http://127.0.0.1:%d/" % server.server_port)
            first_crossing(browser, "http://127.0.0.1:%d/" % server.server_port)
            run(browser, "http://127.0.0.1:%d/" % server.server_port)
            browser.close()
