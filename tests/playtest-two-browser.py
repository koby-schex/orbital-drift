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


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=ROOT)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
            run(browser, "http://127.0.0.1:%d/" % server.server_port)
            browser.close()
