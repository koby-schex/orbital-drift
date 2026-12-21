import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

const root = new URL("../", import.meta.url);
const html = await readFile(new URL("index.html", root), "utf8");
const script = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i)?.[1];
assert.ok(script, "Game script must exist");

class FakeClassList {
  constructor(initial = "") {
    this.values = new Set(String(initial).split(/\s+/).filter(Boolean));
  }
  add(...names) { names.forEach((name) => this.values.add(name)); }
  remove(...names) { names.forEach((name) => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const enabled = force === undefined ? !this.values.has(name) : !!force;
    enabled ? this.values.add(name) : this.values.delete(name);
    return enabled;
  }
}

const gradient = { addColorStop() {} };
const canvasContext = new Proxy(
  {
    canvas: { width: 1280, height: 800 },
    measureText: (text) => ({ width: String(text).length * 7 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    createPattern: () => ({}),
    getImageData: () => ({ data: new Uint8ClampedArray(16) }),
  },
  {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => {};
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  },
);

const attributeMap = new Map();
for (const match of html.matchAll(/<([a-z0-9-]+)\b([^>]*\bid=["']([^"']+)["'][^>]*)>/gi)) {
  const attrs = {};
  for (const attr of match[2].matchAll(/([\w:-]+)=["']([^"']*)["']/g))
    attrs[attr[1]] = attr[2];
  attributeMap.set(match[3], attrs);
}

class FakeElement {
  constructor(id = "", attrs = {}) {
    this.id = id;
    this.attrs = { ...attrs };
    this.className = attrs.class || "";
    this.classList = new FakeClassList(this.className);
    this.style = { setProperty() {}, removeProperty() {} };
    this.children = [];
    this.dataset = {};
    this.value = "";
    this.textContent = "";
    this.innerHTML = "";
    this.disabled = false;
    this.files = [];
  }
  getContext() { return canvasContext; }
  addEventListener(type, handler) { this[`on${type}`] = handler; }
  removeEventListener() {}
  appendChild(child) { this.children.push(child); return child; }
  prepend(child) { this.children.unshift(child); }
  removeChild(child) { this.children = this.children.filter((item) => item !== child); }
  remove() {}
  focus() {}
  get firstChild() { return this.children[0] || null; }
  get lastChild() { return this.children.at(-1) || null; }
  click() { this.onclick?.({ target: this, preventDefault() {}, stopPropagation() {} }); }
  closest() { return null; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  setPointerCapture() {}
  releasePointerCapture() {}
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 100, bottom: 44, width: 100, height: 44 };
  }
}

const elements = new Map();
const getElement = (id) => {
  if (!elements.has(id)) elements.set(id, new FakeElement(id, attributeMap.get(id)));
  return elements.get(id);
};
const body = new FakeElement("body");
const documentElement = new FakeElement("html");
const documentEvents = new Map();
const windowEvents = new Map();
const document = {
  body,
  documentElement,
  hidden: false,
  fonts: { ready: Promise.resolve() },
  getElementById: getElement,
  createElement: (tag) => new FakeElement(tag),
  addEventListener(type, handler) { documentEvents.set(type, handler); },
  removeEventListener() {},
  querySelectorAll() { return []; },
  querySelector(selector) {
    if (selector === 'meta[name="viewport"]')
      return { content: "width=device-width,viewport-fit=cover" };
    if (selector === 'link[rel="manifest"]') return { href: "./manifest.webmanifest" };
    return null;
  },
};

const storage = new Map();
const localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
  clear: () => storage.clear(),
};

const timeoutTasks = [];
const context = {
  console,
  document,
  localStorage,
  navigator: { vibrate() {} },
  location: { protocol: "file:" },
  crypto: webcrypto,
  innerWidth: 1280,
  innerHeight: 800,
  devicePixelRatio: 1,
  performance: { now: () => 1000 },
  requestAnimationFrame: () => 1,
  cancelAnimationFrame() {},
  addEventListener(type, handler) { windowEvents.set(type, handler); },
  removeEventListener() {},
  setTimeout: (fn, delay) => { timeoutTasks.push({fn, delay}); return timeoutTasks.length; },
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {},
  Blob,
  URL: { createObjectURL: () => "blob:test", revokeObjectURL() {} },
  Uint8ClampedArray,
  Uint32Array,
  Image: class {},
  Math,
  Date,
  JSON,
  Intl,
  structuredClone,
};
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(
  `${script.replace("      initializeJourneyStorage();","      journeySlots = localStorage; storageReady = true; journeyBase = localStorage.getItem(SAVE_KEY); commitSlots = done => done();")}\n;globalThis.__releaseApi={
    get game(){return game}, get systems(){return systems},
    get currentSystemIndex(){return currentSystemIndex},
    get universeSeed(){return universeSeed},
    initGame, body, nearestBody, capture, finishCapture, captureLimit, captureCapacityUsed,
    upgradeShip, upgradePlanet, updateShip, scanPlanet,
    buildFrigate, frigatePosition, frigateHomePosition, toggleOrbit, jumpSystem,
    startPioneerRescue, updatePioneerRescue, updateDrift, shipStats, refuel,
    chooseUnchartedSystemIndex, unchartedSystemCandidates,
    ensureSystemIndex, menuNavigationHtml, normalizeMenuName, openSection, closeMenu, openPause, closePause, renderFrigate,
    fleetFormationSlot, fleetEscortMotion, fleetSkinForKey,
    startFleetMission, updateFleetMissions, completeFleetMission,
    systemVisualProfile, systemRarityClass, proc, parallelSystem, cosmicSpiritSystem,
    saveState, saveGame, loadGame, validSavePayload, importSaveFile, acceptConfirm,
    continueGame, getStoredSaveMeta, hydratePioneerRescue, autosave,
    get hasActiveJourney(){return hasActiveJourney}, get zoom(){return zoom},
    setShipSkin, setFrigateSkin, setTrailSkin, owns, ownsTrailSkin, activeTrailSkin,
    trailSkins, refreshSkins, smartAction, releaseChecks,
    generateContracts, makeDailyOps, settingsHtml, storeHtml,
    monetizationStatusText,
    discoveryMysteries, discoveryCollections, discoveryState,
    systemMysteryProfile, currentMysteryRecord, scanSectorMystery,
    discoveryCollectionProgress, checkDiscoveryCollections,
    vaultCatalog, vaultState, vaultCapacity, vaultContainment,
    vaultSecuredEntries, registerVaultDiscovery, secureVaultEntry,
    unlockVaultSkin, vaultHtml, frigateSkins, frigateBenefit,
    crewTemplates, crewUniforms, crewState, crewMember, crewUpgradeCost,
    crewXpNeeded, recruitCrew, renameCrew, cycleCrewUniform, setCrewDuty,
    grantCrewXp, upgradeCrew, crewHtml,
    expeditionThemes, expeditionState, expeditionSimilarity,
    makeExpeditionOffer, generateExpeditionOffers, acceptExpedition,
    assignCrewToExpedition, trackExpeditionProgress, expeditionsHtml,
    livingEventTemplates, worldEventState, currentLivingSystemEvent,
    ensureLivingSystemEvent, resolveLivingSystemEvent, livingSystemEventHtml,
    majorThreatTemplates, spawnMajorThreat, prepareMajorThreat,
    resolveMajorThreat, majorThreatHtml, journeyPulseHtml,
    resolveExplorationEncounter, createSectorEvent, ensureSectorEventEncounter,
    ensureFleet, enterBlackHole, startEcho, showUpgradePanel,
    shouldRenderFrame, followShipCamera, drawTitleShowcase,
    get echoRecorder(){return echoRecorder},
    closeUpgradePanel, closeMissionPanel, settleOverlayPause,
    showDiscovery, closeDiscoveryPanel, updateCinematicTimeScale,
    dismissPanels(){
      [ui.missionOverlay,ui.upgradeOverlay,ui.discoveryOverlay,ui.choiceOverlay,ui.confirmOverlay]
        .forEach((panel)=>panel?.classList.remove("show"));
      titleOpen=false; titleMenuMode=false; modalFreeze=false; paused=false;
    },
    prepareDiscoveryTest(seed=424242){
      const testSystem=proc(seed);
      systems=[sol(),testSystem]; currentSystemIndex=1; game.system=testSystem;
      updateBodies(game.system); resetShip(); game.sectorEvent=createSectorEvent(1);
      game.ship.x=game.sectorEvent.x; game.ship.y=game.sectorEvent.y;
      return game.sectorEvent;
    },
    prepareVaultTest(seed=626262){
      const testSystem=proc(seed);
      systems=[sol(),testSystem]; currentSystemIndex=1; game.system=testSystem;
      updateBodies(game.system); resetShip(); game.vault=defaultVault();
      Object.assign(game.frigate,{built:true,vaultLevel:0});
      game.ship.orbitLocked=true; game.ship.lockBody="__FRIGATE__";
      return testSystem;
    },
    get keys(){return keys}, get specialSystemOdds(){return specialSystemOdds},
    get pioneerRescue(){return pioneerRescue},
    get paused(){return paused}, get modalFreeze(){return modalFreeze},
    get upgradePanelOpen(){return ui.upgradeOverlay.classList.contains("show")},
    get missionPanelOpen(){return ui.missionOverlay.classList.contains("show")},
    get menuOpen(){return ui.menu.classList.contains("open")},
    get pauseOpen(){return ui.pauseOverlay.classList.contains("show")},
    get cinematicTimeScale(){return cinematicTimeScale},
    get cinematicPausePending(){return cinematicPausePending},
    get SAVE_KEY(){return SAVE_KEY}, get SAVE_BACKUP_KEY(){return SAVE_BACKUP_KEY},
    get SAVE_VERSION(){return SAVE_VERSION}, get APP_VERSION(){return APP_VERSION}
  };`,
  context,
  { filename: "index.html" },
);
const api = context.__releaseApi;
const checkpoint = (label) => {
  if (process.env.DEBUG_RELEASE_TESTS) console.error(`[release-test] ${label}`);
};
checkpoint("script initialized");

// The animated title scene must never replace a journey before Continue.
const titleSave = JSON.stringify(api.saveState());
localStorage.setItem(api.SAVE_KEY, titleSave);
localStorage.setItem(api.SAVE_BACKUP_KEY, titleSave);
assert.equal(api.hasActiveJourney, false);
assert.equal(api.saveGame(false), false);
for (const event of ["beforeunload", "pagehide"]) windowEvents.get(event)();
document.hidden = true; documentEvents.get("visibilitychange")(); document.hidden = false;
assert.equal(localStorage.getItem(api.SAVE_KEY), titleSave);
assert.equal(localStorage.getItem(api.SAVE_BACKUP_KEY), titleSave);
localStorage.removeItem(api.SAVE_KEY);
getElement("loadBtn").click();
assert.equal(api.hasActiveJourney, true, "Continue must restore a backup-only journey");
assert.equal(localStorage.getItem(api.SAVE_KEY), titleSave);
api.dismissPanels();


assert.equal(api.APP_VERSION, "0.26.0", "Expected release candidate version");
assert.equal(api.SAVE_VERSION, 20, "Expected current save schema");
assert.ok(api.universeSeed > 0, "New runs need a universe seed");
assert.equal(api.systems.length, 1, "New runs must begin with only the fixed tutorial system");
assert.equal(api.game.system.name, "Sol System", "Every pilot must start in Sol");
assert.equal(api.game.system.isTutorial, true, "Sol must remain the tutorial route");
assert.equal(api.captureLimit(), 3, "A new flight must begin with three frontier capture slots");
assert.equal(api.captureCapacityUsed(), 0, "Protected Earth must not consume a frontier capture slot");
for (const worldName of ["Mars", "Venus", "Uranus"]) {
  api.game.ship.orbitLocked = true;
  api.game.ship.lockBody = worldName;
  api.capture();
  api.dismissPanels();
}
assert.equal(api.captureCapacityUsed(), 3, "All three starting frontier slots must be usable");
assert.equal(api.game.captured.size, 4, "Earth plus three frontier worlds must remain captured");
api.game.ship.orbitLocked = true;
api.game.ship.lockBody = "Neptune";
api.capture();
assert.equal(api.game.captured.has("Neptune"), false, "A fourth frontier capture must open replacement flow");
assert.equal(api.captureCapacityUsed(), 3, "A blocked fourth capture must preserve the existing network");
api.dismissPanels();
assert.equal(
  new Set(api.systems.map((system) => system.name)).size,
  api.systems.length,
  "Generated systems must have unique names",
);

api.unchartedSystemCandidates(8);
const firstRunNames = api.systems.slice(1, 9).map((system) => system.name);
const firstRunSeed = api.universeSeed;
api.initGame(false);
checkpoint("second new run initialized");
assert.equal(api.systems.length, 1, "Restarting must not pre-chart random systems");
api.unchartedSystemCandidates(8);
const secondRunNames = api.systems.slice(1, 9).map((system) => system.name);
assert.notEqual(api.universeSeed, firstRunSeed, "Every new run needs a new seed");
assert.notDeepEqual(secondRunNames, firstRunNames, "New runs need different systems");
assert.ok(
  !api.menuNavigationHtml().includes('data-arg="&quot;flight&quot;"'),
  "Flight controls must not be duplicated in menu navigation",
);
assert.notEqual(api.normalizeMenuName("flight"), "flight", "Legacy Flight links must redirect");

api.dismissPanels();
api.openSection("hub");
assert.equal(api.menuOpen, true, "Opening a command menu must reveal the menu sheet");
assert.equal(api.paused, true, "Opening any command menu must pause flight");
api.closeMenu();
assert.equal(api.menuOpen, false, "Closing the command menu must hide the sheet");
assert.equal(api.paused, false, "Closing a menu opened during flight must resume play");

api.openSection("frigate");
api.openPause();
assert.equal(api.menuOpen, false, "Opening Pause must cleanly close the command sheet");
assert.equal(api.pauseOpen, true, "Pause must replace the command sheet");
assert.equal(api.paused, true, "Opening Pause from another menu must keep flight stopped");
api.closePause();
assert.equal(api.pauseOpen, false, "Closing Pause must return to flight");
assert.equal(api.paused, false, "Flight must resume only after the final menu closes");

api.showDiscovery(api.body("Venus"), { Crystal: 1 });
assert.equal(api.cinematicPausePending, true, "Survey panels must begin with eased time dilation");
assert.equal(api.paused, false, "Survey arrival should slow flight before fully pausing it");
for (let frame = 0; frame < 28; frame++) api.updateCinematicTimeScale(1);
assert.equal(api.paused, true, "Survey time dilation must settle into a complete pause");
assert.equal(api.cinematicTimeScale, 0, "Survey panels must fully stop simulation time");
api.closeDiscoveryPanel();
assert.equal(api.paused, false, "Closing the survey panel must resume flight");
for (let frame = 0; frame < 28; frame++) api.updateCinematicTimeScale(1);
assert.equal(api.cinematicTimeScale, 1, "Flight must smoothly return to full speed after dismissal");

for (let seed = 1; seed <= 24; seed++) {
  api.generateContracts(seed);
  assert.equal(
    new Set(api.game.contracts.map((contract) => contract.type)).size,
    api.game.contracts.length,
    `Frontier contracts must not repeat for seed ${seed}`,
  );
}
const dailyOps = api.makeDailyOps().ops;
assert.equal(
  new Set(dailyOps.map((operation) => operation.type)).size,
  dailyOps.length,
  "Daily Operations must offer distinct objectives",
);

api.game.monetization.storeKitReady = false;
api.game.monetization.adMobReady = false;
const playerFacingCopy = [
  api.monetizationStatusText(),
  api.settingsHtml(),
  api.storeHtml(),
].join(" ");
assert.doesNotMatch(
  playerFacingCopy,
  /StoreKit|AdMob|placeholder|product\s?id|test unlock|browser test|procedural|seed|route pool/i,
  "Player-facing menus must not expose implementation language",
);
assert.match(
  playerFacingCopy,
  /Web Edition has no advertisements or payments/,
  "Web players need an accurate commerce status",
);
assert.doesNotMatch(
  api.settingsHtml(),
  /Reset Save \+ Run/,
  "Destructive actions need player-facing language",
);

api.prepareVaultTest(515151);
api.game.resources = Object.fromEntries(
  Object.keys(api.game.resources).map((key) => [key, 9999]),
);
const offers = api.generateExpeditionOffers(true);
assert.equal(offers.length, 3, "The Pioneer should present three distinct expedition leads");
assert.equal(
  new Set(offers.map((offer) => offer.family)).size,
  offers.length,
  "An expedition board must not repeat a subject family",
);
for (let left = 0; left < offers.length; left++) {
  for (let right = left + 1; right < offers.length; right++) {
    assert.ok(
      api.expeditionSimilarity(offers[left], offers[right]) < 0.72,
      "Expedition leads on the same board must not use similar objective routes",
    );
  }
}
for (const theme of api.expeditionThemes) {
  const vaultName = api.vaultCatalog.find((entry) => entry.key === theme.vaultKey)?.name;
  assert.ok(vaultName, `${theme.name} needs a real Vault discovery reward`);
  assert.match(
    theme.rewardText,
    new RegExp(vaultName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
    `${theme.name} must describe its matching Vault reward`,
  );
  assert.equal(
    api.majorThreatTemplates.filter((entry) => entry.key === theme.threat).length,
    1,
    `${theme.name} needs one matching final threat`,
  );
}
const accepted = offers[0];
assert.equal(api.acceptExpedition(accepted.id), true, "A Pioneer-orbit expedition should be accepted");
assert.equal(api.expeditionState().active.family, accepted.family);
api.expeditionState().active = null;
api.expeditionState().offers = [];
const nextOffers = api.generateExpeditionOffers(true);
assert.ok(
  nextOffers.every((offer) => offer.family !== accepted.family),
  "Accepted expedition families must remain retired even when progress is abandoned",
);

const starterCrew = api.crewState().members;
assert.equal(starterCrew.length, 3, "The Pioneer should launch with three core specialists");
assert.equal(new Set(starterCrew.map((member) => member.role)).size, 3);
const marshalTemplate = api.crewTemplates.find((entry) => entry.id === "tactical");
assert.equal(api.recruitCrew(marshalTemplate.id), true, "Recruitable specialists should join at Pioneer orbit");
const marshal = api.crewMember(marshalTemplate.id);
const firstUniform = marshal.uniform;
api.cycleCrewUniform(marshal.id);
assert.notEqual(marshal.uniform, firstUniform, "Crew uniforms should be customizable");
getElement(`crewName-${marshal.id}`).value = "Sera Horizon";
api.renameCrew(marshal.id);
assert.equal(marshal.name, "Sera Horizon", "Crew names should be customizable");
api.setCrewDuty(`${marshal.id}|fleet`);
assert.equal(marshal.duty, "fleet", "Crew duties should be assignable");
api.grantCrewXp(api.crewXpNeeded(marshal) + 5, marshal.id);
assert.equal(api.upgradeCrew(marshal.id), true, "Experienced crew should advance through training");
assert.equal(marshal.level, 2, "Crew training should raise specialist level");
assert.match(api.crewHtml(), /Sera Horizon/, "Crew customization must appear on the Pioneer deck");
assert.match(api.expeditionsHtml(), /Independent adventures/, "Expeditions must be presented as open adventures");

const livingEvent = api.ensureLivingSystemEvent(api.game.system, true);
assert.equal(livingEvent.status, "active", "A forced living-system event should become active");
api.resolveLivingSystemEvent(0);
assert.equal(livingEvent.status, "resolved", "Living-system choices should persist their resolution");
assert.ok(livingEvent.reward && Object.keys(livingEvent.reward).length, "Living-system decisions need themed rewards");

api.game.majorThreat = null;
const threat = api.spawnMajorThreat("thermal-burrower", "ambient");
const hullBeforeRetreat = api.game.ship.hull;
const threatPreview = api.majorThreatHtml();
assert.match(threatPreview,/Lead .*Escorts .*Total/);
assert.match(threatPreview,/Build an escort first/);
assert.doesNotThrow(()=>api.prepareMajorThreat("unknown"));
assert.equal(api.resolveMajorThreat("engineering"), false, "An unprepared major threat should force a safe retreat");
assert.ok(threatPreview.includes("Hull after retreat "+api.game.ship.hull));
assert.equal(threat.readiness,1.5);
assert.ok(api.game.ship.hull < hullBeforeRetreat, "A retreat should carry a recoverable hull setback");
api.game.fleet.ships = [{ id: "threat-screen", type: "scout", status: "idle" }];
api.prepareMajorThreat("crew");
api.prepareMajorThreat("fleet");
api.prepareMajorThreat("systems");
assert.equal(api.resolveMajorThreat("engineering"), true, "Preparation and the right crew role should resolve a major threat");
assert.equal(threat.status, "resolved", "Resolved threats must enter the journey record");
assert.match(api.journeyPulseHtml(), /Major Threats/, "The open-journey record should include major threats");

const featureCopy = [api.expeditionsHtml(), api.crewHtml(), api.livingSystemEventHtml(), api.journeyPulseHtml()].join(" ");
assert.doesNotMatch(
  featureCopy,
  /procedural generation|random seed|similarity threshold|telemetry|retention system|developer|main campaign/i,
  "New player-facing systems must avoid implementation language",
);
assert.equal(api.saveState().crew.members.length, 4, "Crew progression must be included in saves");
assert.ok(api.saveState().expeditions.retiredFamilies.includes(accepted.family), "Expedition history must be included in saves");
assert.ok(Object.keys(api.saveState().worldEvents.records).length, "Living-system records must be included in saves");
assert.equal(api.saveGame(false), true, "Open-journey progress should save");
api.game.crew.members = [];
api.game.expeditions.retiredFamilies = [];
api.game.worldEvents.records = {};
assert.equal(api.loadGame(false), true, "Open-journey progress should load");
assert.equal(api.crewState().members.length, 4, "Customized crew must survive save/load");
assert.ok(api.expeditionState().retiredFamilies.includes(accepted.family), "Retired expedition leads must survive save/load");
assert.ok(Object.keys(api.worldEventState().records).length, "Living-system decisions must survive save/load");

assert.equal(api.discoveryMysteries.length, 8, "Every system family needs a mystery profile");
assert.equal(
  new Set(api.discoveryMysteries.map((mystery) => mystery.archetype)).size,
  api.discoveryMysteries.length,
  "Mystery profiles must be unique by system family",
);
assert.ok(api.discoveryCollections.length >= 12, "Discovery Depth needs a substantial collection board");

const discoveryEvent = api.prepareDiscoveryTest(112233);
const mysteryProfile = api.systemMysteryProfile();
for (const key of Object.keys(api.game.resources)) api.game.resources[key] = 999;
api.game.shipSystems = { thrust: 6, fuel: 6, brake: 6, accel: 6, handling: 6, cargo: 6 };
Object.assign(api.game.frigate, {
  built: true,
  scannerLevel: 4,
  reactorLevel: 4,
  hangarLevel: 4,
  capacityLevel: 4,
  commandLevel: 4,
});
api.game.fleet.ships = [{ id: "qa-scout", type: "scout", status: "idle" }];
api.game.echoStats.harvested = 3;
api.game.encounters.reputation = { coalition: 5, wayfarers: 5, echo: 5 };
api.scanSectorMystery();
const scannedMystery = api.currentMysteryRecord();
assert.equal(discoveryEvent.mysteryScanned, true, "Nearby mysteries should become decoded");
assert.equal(scannedMystery?.name, mysteryProfile.name, "Decoded mystery must match the system family");
assert.ok(scannedMystery?.clue, "Decoded mysteries need a persistent clue");
api.resolveExplorationEncounter(mysteryProfile.insightChoice);
assert.equal(api.currentMysteryRecord()?.resolved, true, "Encounter choices must resolve the mystery record");
assert.equal(api.currentMysteryRecord()?.usedInsight, true, "Decoded choices must apply their discovery advantage");

api.initGame(false);
api.game.codex = Object.fromEntries(
  ["A", "B", "C"].map((name) => [
    name,
    { name, archetypeKey: "innerForge", rarity: "Common" },
  ]),
);
const collectionRewardBefore = api.game.resources.Titanium;
api.checkDiscoveryCollections();
assert.ok(
  api.discoveryState().claimedCollections.has("forgeSurvey"),
  "Completing a themed Codex set must claim its collection",
);
assert.ok(
  api.game.resources.Titanium > collectionRewardBefore,
  "Codex collections must grant their listed rewards",
);

api.prepareVaultTest();
assert.ok(api.vaultCatalog.length >= 24, "Vault needs a substantial discovery catalog");
assert.ok(
  api.vaultCatalog.some((entry) => entry.kind === "artifact") &&
    api.vaultCatalog.some((entry) => entry.kind === "lifeform") &&
    api.vaultCatalog.some((entry) => entry.kind === "phenomenon"),
  "Vault catalog must include artifacts, lifeforms, and phenomena",
);
assert.ok(
  api.vaultCatalog.some((entry) => entry.source === "planet") &&
    api.vaultCatalog.some((entry) => entry.source === "space"),
  "Discoveries must come from planets and space",
);
assert.equal(api.vaultCapacity(0), 4, "Base Vault should begin with four secure slots");
assert.equal(api.vaultCapacity(6), 28, "Fully upgraded Vault should hold 28 discoveries");
assert.equal(api.vaultContainment(0), 1, "Base Vault should contain Benign discoveries");
assert.equal(api.vaultContainment(5), 6, "High-level Vault should contain Reality-Bending discoveries");
const dangerousFind = api.registerVaultDiscovery(
  "planet",
  "QA Ruins",
  true,
  "absence-glass",
);
assert.equal(dangerousFind.status, "pending", "Dangerous finds must enter quarantine");
api.game.frigate.vaultLevel = 3;
assert.equal(api.secureVaultEntry(dangerousFind.id), true, "Upgraded containment must secure quarantined finds");
assert.equal(dangerousFind.status, "secured", "Secured find must persist its new state");
assert.match(api.vaultHtml(), /Absence Glass/, "Vault UI must show visual discovery records");
assert.match(api.vaultHtml(), /Threat 4 • Volatile/, "Vault UI must explain threat ratings");

api.prepareVaultTest(737373);
api.game.frigate.vaultLevel = 6;
api.vaultCatalog.slice(0, 18).forEach((template, index) => {
  const entry = api.registerVaultDiscovery(
    template.source,
    `QA Site ${index}`,
    true,
    template.key,
  );
  assert.equal(entry?.status, "secured", `Vault specimen ${index + 1} should be secured`);
});
assert.equal(api.vaultSecuredEntries().length, 18, "Rare hull goal must require 18 secured finds");
assert.equal(api.unlockVaultSkin(false), false, "Threshold unlock should be idempotent");
assert.ok(
  api.game.ownedFrigateSkins.has("Astral Archaeologist"),
  "Eighteen secured discoveries must unlock Astral Archaeologist",
);
assert.equal(
  api.frigateSkins.find((skin) => skin.key === "Astral Archaeologist")?.rarity,
  "Rare",
  "Astral Archaeologist must be a Rare frigate skin",
);
assert.match(
  api.frigateBenefit("vault", 2).stat,
  /slots.*Hazardous.*Volatile/,
  "Vault upgrades must describe both capacity and containment gains",
);
assert.equal(api.saveState().vault.entries.length, 18, "Vault entries must be included in saves");
assert.equal(api.saveGame(false), true, "Vault progress save should succeed");
api.game.vault.entries = [];
api.game.ownedFrigateSkins.delete("Astral Archaeologist");
assert.equal(api.loadGame(false), true, "Vault progress save should load");
assert.equal(api.vaultSecuredEntries().length, 18, "Vault entries must survive save/load");
assert.ok(
  api.game.ownedFrigateSkins.has("Astral Archaeologist"),
  "Vault reward must remain unlocked after load",
);

api.initGame(false);

api.game.ship.orbitLocked = true; api.game.ship.lockBody = "Mars";
api.finishCapture(api.body("Mars"));
api.dismissPanels();
api.upgradeShip("thrust");
assert.equal(api.upgradePanelOpen, true, "First subsystem upgrade should show its result panel");
assert.equal(api.missionPanelOpen, true, "First subsystem upgrade should also show the next tutorial step");
assert.equal(api.paused, true, "Stacked upgrade panels should pause gameplay");
api.closeMissionPanel();
assert.equal(api.paused, true, "Closing the tutorial panel first must keep the remaining upgrade panel paused");
assert.equal(api.modalFreeze, true, "The remaining upgrade panel must retain modal freeze");
api.closeUpgradePanel();
assert.equal(api.paused, false, "Closing the final stacked panel must always resume gameplay");
assert.equal(api.modalFreeze, false, "No stale modal freeze may remain after stacked panels close");

api.initGame(false);
api.game.ship.orbitLocked = true; api.game.ship.lockBody = "Mars";
api.finishCapture(api.body("Mars"));
api.dismissPanels();
api.upgradeShip("fuel");
api.closeUpgradePanel();
assert.equal(api.paused, true, "Closing the upgrade panel first must preserve the tutorial panel pause");
api.closeMissionPanel();
assert.equal(api.paused, false, "Closing stacked panels in reverse order must also resume gameplay");

for (const subsystem of ["thrust", "fuel", "brake", "accel", "handling", "cargo"]) {
  checkpoint(`tutorial path: ${subsystem}`);
  api.initGame(false);
  checkpoint(`${subsystem}: init complete`);
  api.game.ship.orbitLocked = true; api.game.ship.lockBody = "Mars";
api.finishCapture(api.body("Mars"));
  api.dismissPanels();
  checkpoint(`${subsystem}: capture complete`);
  assert.equal(api.game.missionStage, 1, `${subsystem}: Mars capture should advance training`);
  api.upgradeShip(subsystem);
  api.dismissPanels();
  checkpoint(`${subsystem}: ship upgrade complete`);
  assert.equal(api.game.missionStage, 2, `${subsystem}: first upgrade should advance training`);
  api.upgradePlanet();
  api.dismissPanels();
  checkpoint(`${subsystem}: planet upgrade complete`);
  assert.equal(api.game.missionStage, 3, `${subsystem}: Mars upgrade should advance training`);
  const venus = api.body("Venus");
  api.game.ship.orbitLocked = false;
  api.game.ship.lockBody = null;
  api.game.ship.x = venus.x + venus.radius + 4;
  api.game.ship.y = venus.y;
  api.game.ship.vx = venus.vx || 0;
  api.game.ship.vy = venus.vy || 0;
  checkpoint(`${subsystem}: nearest before survey ${api.nearestBody().body?.name}/${api.nearestBody().d}`);
  api.updateShip(0.001);
  assert.equal(venus.discoveryRewardClaimed, false, `${subsystem}: flyby must not auto-complete survey`);
  assert.equal(api.game.missionStage, 3, `${subsystem}: flyby should preserve training until scan`);
  api.scanPlanet("Venus");
  api.dismissPanels();
  checkpoint(`${subsystem}: survey complete`);
  assert.equal(api.game.missionStage, 4, `${subsystem}: Venus survey should advance training`);
  Object.keys(api.game.resources).forEach((resource) => {
    api.game.resources[resource] = 0;
  });
  api.buildFrigate();
  checkpoint(`${subsystem}: frigate complete`);
  assert.equal(api.game.frigate.built, true, `${subsystem}: Earth reserve must guarantee Pioneer construction`);
  assert.ok(
    Object.values(api.game.resources).every((amount) => amount >= 0),
    `${subsystem}: reserve-backed construction must never create negative resources`,
  );
  assert.ok(
    api.game.activity.some((entry) => entry.title === "Pioneer reserve released"),
    `${subsystem}: the construction reserve must be visible in the activity log`,
  );
}

assert.ok(
  api.specialSystemOdds.cosmicSpirit <= 0.005 && api.specialSystemOdds.blackHole <= 0.005,
  "Cosmic Spirit and Parallel gateways must remain extremely rare",
);
const spiritNaming = api.cosmicSpiritSystem(848484);
assert.ok(
  spiritNaming.bodies.filter((b) => b.type !== "star").every((b) => !/^Cosmic Spirit\b/i.test(b.name) && !/^Cosmic Spirit\b/i.test(b.biome)),
  "Cosmic Spirit worlds need distinct names and biome language",
);
assert.equal(
  new Set(spiritNaming.bodies.map((b) => b.name)).size,
  spiritNaming.bodies.length,
  "Special-system world names must be unique",
);

api.initGame(false);
api.game.frigate.built = true;
api.game.ship.orbitLocked = false;
api.game.ship.lockBody = null;
api.game.ship.fuel = 0;
assert.equal(api.startPioneerRescue(), true, "A built Pioneer should answer a fuel distress call");
for (let i = 0; i < 450 && api.pioneerRescue; i++) api.updatePioneerRescue(1);
assert.equal(api.pioneerRescue, null, "Pioneer rescue should complete its return to stellar orbit");
assert.equal(api.game.ship.lockBody, "__FRIGATE__", "Recovered Starling should orbit the Pioneer");
assert.equal(api.game.ship.fuel, api.game.ship.maxFuel, "Pioneer rescue should fully refuel the Starling");

api.game.ship.orbitLocked = false;
api.game.ship.vx = 2.4;
api.game.ship.vy = 0;
api.game.ship.angle = Math.PI / 2;
api.game.ship.driftCharge = 0;
api.keys.add("d");
api.updateDrift(1, api.shipStats());
api.keys.clear();
assert.ok(api.game.ship.driftCharge > 0, "High-speed steering should engage orbital drift");

api.initGame(false);
checkpoint("rendezvous path initialized");
api.game.ship.orbitLocked = true; api.game.ship.lockBody = "Mars";
api.finishCapture(api.body("Mars"));
api.dismissPanels();
api.upgradeShip("fuel");
api.dismissPanels();
api.upgradePlanet();
api.dismissPanels();
api.game.missionStage = 4;
api.buildFrigate();
const frigate = api.frigatePosition();
api.game.ship.orbitLocked = false;
api.game.ship.lockBody = null;
api.game.ship.x = frigate.x + frigate.radius + 70;
api.game.ship.y = frigate.y;
api.game.ship.vx = frigate.vx;
api.game.ship.vy = frigate.vy;
api.toggleOrbit();
assert.equal(api.game.missionStage, 6, "Pioneer rendezvous should arm the first jump");
assert.equal(api.smartAction().label, "Jump Outward", "Frigate orbit needs a direct travel action");

const visited = [];
const archetypes = new Set();
const modifiers = new Set();
for (let jump = 0; jump < 7; jump++) {
  checkpoint(`random jump: ${jump + 1}`);
  api.jumpSystem();
  visited.push(api.currentSystemIndex);
  archetypes.add(api.game.system.archetype?.key);
  modifiers.add(api.game.system.modifier?.key);
}
assert.equal(new Set(visited).size, visited.length, "Outward jumps must never revisit a charted system");
assert.ok(visited.some((index, position) => index !== position + 1), "Outward routing must not be a linear index walk");
assert.ok(archetypes.size >= 3, "Early jumps should expose multiple system archetypes");
assert.ok(modifiers.size >= 2, "Early jumps should expose multiple sector modifiers");

api.game.frigate.commandLevel = 5;
api.game.frigate.hangarLevel = 4;
api.game.resources = Object.fromEntries(Object.keys(api.game.resources).map((key) => [key, 9999]));
api.game.fleet.ships.push({
  id: "fleet-test-scout",
  type: "scout",
  level: 2,
  name: "Scout Test",
  status: "idle",
  missionId: null,
});
const slot = api.fleetFormationSlot(0);
assert.ok(Math.hypot(slot.x, slot.y) > 220, "Fleet formation must clear the Starling orbit lane");
const missionTemplate = api.game.fleet.available[0];
api.startFleetMission(missionTemplate.id, "fleet-test-scout");
const fleetShip = api.game.fleet.ships.find((ship) => ship.id === "fleet-test-scout");
assert.equal(fleetShip.status, "launching", "Expeditions must begin with a departure animation");
assert.ok(api.fleetEscortMotion(fleetShip, slot), "Departing escorts remain visible while flying out");
fleetShip.departureAt = Date.now() - 3000;
api.updateFleetMissions();
assert.equal(fleetShip.status, "mission", "Departed escorts must become deployed");
assert.equal(api.fleetEscortMotion(fleetShip, slot), null, "Deployed escorts must disappear from formation");
const fleetMission = api.game.fleet.missions.find((mission) => mission.shipId === fleetShip.id);
fleetMission.endAt = Date.now() - 10;
api.updateFleetMissions();
assert.equal(fleetShip.status, "returning", "Completed expeditions must fly back to base");
assert.ok(api.fleetEscortMotion(fleetShip, slot), "Returning escorts must be visible on approach");
fleetShip.returnStartedAt = Date.now() - 3000;
api.updateFleetMissions();
assert.equal(fleetShip.status, "ready", "Returned escorts must settle into formation before claiming");
api.completeFleetMission(fleetMission.id);
api.dismissPanels();
assert.equal(fleetShip.status, "idle", "Claimed escorts must resume formation duty");

const commandPalette = api.fleetSkinForKey("Command Match");
assert.equal(commandPalette.key, "Command Match", "Command Match must resolve a live palette");
assert.match(commandPalette.primary, /^#[0-9a-f]{6}$/i, "Adaptive fleet palettes need valid hull colors");
assert.notDeepEqual(
  api.systemVisualProfile(api.proc(41021)),
  api.systemVisualProfile(api.parallelSystem(41021)),
  "Parallel space must have a unique visual-event identity",
);
assert.equal(api.systemRarityClass(api.parallelSystem(41022)), "Parallel");

api.game.ownedShipSkins.add("Solar Flare");
api.setShipSkin("Solar Flare");
assert.equal(api.game.frigate.shipSkin, "Solar Flare", "Owned ship skin should equip");
api.game.ownedFrigateSkins.add("Abyss");
api.setFrigateSkin("Abyss");
assert.equal(api.game.frigate.skin, "Abyss", "Owned frigate skin should equip");
assert.ok(api.trailSkins.length >= 6, "The cosmetic hangar must offer a full trail collection");
assert.equal(api.activeTrailSkin().key, "Ion Wake", "New pilots need a clean starter trail");
api.game.echoStats.created = 25;
api.refreshSkins(false);
assert.equal(api.ownsTrailSkin("Echo Lattice"), true, "Echo mastery must unlock its trail reward");
api.setTrailSkin("Echo Lattice");
assert.equal(api.activeTrailSkin().key, "Echo Lattice", "Earned trail designs must equip");
assert.match(api.storeHtml(), /Starship Trail Designs/, "The hangar must expose trail customization");
assert.match(api.storeHtml(), /Relic Ember/, "Premium trail designs must appear in the hangar");
checkpoint("cosmetics equipped");

assert.equal(api.saveGame(false), true, "Primary save should succeed");
const saved = localStorage.getItem(api.SAVE_KEY);
assert.ok(api.validSavePayload(JSON.parse(saved)), "Current save should pass validation");
assert.ok(Array.isArray(JSON.parse(saved).ownedTrailSkins), "Trail ownership must persist in saves");
api.game.resources.Alloy = 999999;
assert.equal(api.loadGame(false), true, "Current save should load");
assert.notEqual(api.game.resources.Alloy, 999999, "Load should restore saved state");

api.saveGame(false);
localStorage.setItem(api.SAVE_KEY, "{damaged-json");
assert.equal(api.loadGame(false), true, "Damaged primary save should recover from backup");
assert.doesNotThrow(() => JSON.parse(localStorage.getItem(api.SAVE_KEY)));
checkpoint("backup recovered");

api.saveGame(false);
localStorage.setItem(api.SAVE_KEY, JSON.stringify({ version: 15, resources: {} }));
assert.equal(api.loadGame(false), true, "Structurally invalid primary save should recover from backup");
assert.ok(
  api.validSavePayload(JSON.parse(localStorage.getItem(api.SAVE_KEY))),
  "Recovered primary save should be structurally valid",
);

const migrated = api.saveState();
delete migrated.universeSeed;
migrated.version = 14;
const migratedNames = migrated.bodyStates.map((system) => system.name);
localStorage.setItem(api.SAVE_KEY, JSON.stringify(migrated));
assert.equal(api.loadGame(false), true, "Version 14 saves should migrate");
assert.ok(api.universeSeed > 0, "Migrated saves should receive randomized future routes");
assert.deepEqual(
  api.systems.slice(0, migratedNames.length).map((system) => system.name),
  migratedNames,
  "Save migration must preserve already-charted system names",
);
checkpoint("save migrated");

const readiness = api.releaseChecks();
assert.ok(readiness.length >= 16, "Release checklist should cover all critical groups");
assert.ok(readiness.every((check) => check.pass), `Runtime release checks failed: ${readiness.filter((check) => !check.pass).map((check) => check.label).join(", ")}`);

assert.match(html, /bottom:\s*calc\(var\(--miniMapSize\) \+ 30px/, "Desktop action must clear Nav Map");
const compactFlightCss = html.slice(html.indexOf("/* Pass 23: compact flight controls"));
assert.match(compactFlightCss, /\.smart\s*\{\s*bottom:\s*calc\(208px/, "Mobile action must clear controls and Nav Map");
assert.ok(208 >= 108 + 92 + 8, "Context action must clear even the large orbit button");
assert.ok(112 >= 14 + 92 + 6, "Brake must clear the large thrust button");
const thrustSizes = [...html.matchAll(/--thrustSize:\s*(\d+)px/g)].map(match => Number(match[1]));
assert.equal(thrustSizes[0], 68, "Default thrust control must match the approved compact layout");
assert.ok(thrustSizes.every(size => size >= 44), "Every thrust size must retain a comfortable touch target");
assert.ok(thrustSizes.includes(92), "Large thrust accessibility option must remain available");
assert.match(html, /prefers-reduced-motion:\s*reduce/, "Reduced motion support must remain present");
assert.match(html, /Web Edition designs are complimentary and never require payment/, "Web commerce copy must be accurate and player-facing");
assert.match(html, /audio\.ctx\.suspend/, "Backgrounding should suspend audio");
assert.match(html, /audio\.ctx\.resume/, "Returning should resume configured audio");

// Rendering contracts use the production functions. The canvas stub records pixels;
// physical browser/GPU frame rates remain a separate device release gate.
checkpoint("visual budgets");
const visual = vm.runInContext(`({
  renderAssets, SURFACE_CACHE_BYTES, visualNoise, visualFbm, visualSeed,
  surfaceTexture, buildDeepSky, advanceSkyBuild, buildBackdrop, bodyOnScreen,
  setHudMarkup, resize, loop,
  stars:()=>stars,
  dpr:()=>DPR,
  time:()=>t,
})`, context);
canvasContext.createImageData = (width, height) => ({data:new Uint8ClampedArray(width * height * 4)});
canvasContext.putImageData = (pixels) => { canvasContext.lastPixels = pixels.data; };
const visualWorld = {name:"Test Ocean",featureSeed:123,pattern:"continents",color:"#2979a3",atmosphere:true};
const originalUniverse = api.universeSeed;
const originalResources = JSON.stringify(api.game.resources);
visual.renderAssets.builds = 0;
const texture = visual.surfaceTexture(visualWorld, 24);
const firstPixels = canvasContext.lastPixels.slice();
assert.equal(firstPixels[3], 0, "Texture corners must be transparent");
assert.equal(firstPixels[(12 * 24 + 12) * 4 + 3], 255, "Planet centers must be opaque");
assert.ok(new Set(firstPixels).size > 50, "Planet texture must contain surface detail");
assert.equal(visual.surfaceTexture(visualWorld, 24), texture, "Warm textures must be reused");
assert.equal(visual.surfaceTexture({...visualWorld, name:"Second Ocean"}, 24), null,
  "Only one new planet texture may be built per frame");
visual.renderAssets.surfaces.clear(); visual.renderAssets.bytes = 0; visual.renderAssets.builds = 0;
visual.surfaceTexture(visualWorld, 24);
assert.deepEqual(canvasContext.lastPixels, firstPixels, "The same world must reproduce identical pixels");
visual.renderAssets.builds = 0;
visual.surfaceTexture({...visualWorld,featureSeed:456},24);
assert.notDeepEqual(canvasContext.lastPixels,firstPixels,"Different worlds must receive different textures");
assert.equal(api.universeSeed, originalUniverse, "Rendering cannot mutate the universe seed");
assert.equal(JSON.stringify(api.game.resources), originalResources, "Rendering cannot alter progression");
// Fill the cache budget with cheap fake canvases to test actual LRU eviction.
visual.renderAssets.surfaces.clear(); visual.renderAssets.bytes = visual.SURFACE_CACHE_BYTES;
const oldestTexture = {width:1024,height:1024};
visual.renderAssets.surfaces.set("oldest",oldestTexture);
visual.renderAssets.surfaces.set("middle",{width:1024,height:1024});
visual.renderAssets.surfaces.set("newest",{width:1024,height:1024});
visual.renderAssets.builds = 0; visual.surfaceTexture(visualWorld,24);
assert.equal(visual.renderAssets.surfaces.has("oldest"),false,"Evict the oldest cached texture first");
assert.equal(oldestTexture.width,1,"Release the evicted canvas backing allocation");
assert.ok(visual.renderAssets.bytes <= visual.SURFACE_CACHE_BYTES,"Texture cache must stay within 12 MiB");
assert.ok(visual.bodyOnScreen({type:"planet"},{x:100,y:100},20));
assert.equal(visual.bodyOnScreen({type:"planet"},{x:-9000,y:100},20),false);
assert.ok(visual.bodyOnScreen({type:"star"},{x:-100,y:100},40),"Keep partially visible stellar coronas");
const hudElement = new FakeElement(); let markupWrites = 0;
Object.defineProperty(hudElement,"innerHTML",{set(){markupWrites++}});
visual.setHudMarkup(hudElement,"same"); visual.setHudMarkup(hudElement,"same"); visual.setHudMarkup(hudElement,"changed");
assert.equal(markupWrites,2,"Unchanged HUD markup must not rebuild the DOM");
api.game.settings.graphics = "Low";
visual.buildBackdrop(); const seededStars = JSON.stringify(visual.stars());
visual.buildBackdrop(); assert.equal(JSON.stringify(visual.stars()),seededStars,"Resizing must preserve seeded star placement");
assert.ok(visual.renderAssets.skyJob,"Sky generation should queue instead of blocking system entry");
visual.advanceSkyBuild(1);
assert.equal(visual.renderAssets.skyJob.row,1,"Sky generation must respect its row budget");
assert.equal(visual.renderAssets.sky,null,"Do not display an unfinished sky texture");
const previousJob=visual.renderAssets.skyJob;
api.game.settings.graphics="High"; visual.buildDeepSky();
assert.notEqual(visual.renderAssets.skyJob,previousJob,"Quality changes cancel obsolete generation work");
visual.renderAssets.skyJob.row=visual.renderAssets.skyJob.height-1;
visual.advanceSkyBuild(1);
assert.equal(visual.renderAssets.skyJob,null,"Completed sky jobs must be released");
assert.ok(visual.renderAssets.sky,"Completed sky texture must become drawable");
context.innerWidth=3840; context.innerHeight=2160; context.devicePixelRatio=3;
visual.resize();
assert.ok(getElement("game").width*getElement("game").height<=6000000,"Retina/4K rendering must respect the pixel budget");
api.game.settings.graphics="Low"; context.innerWidth=390; context.innerHeight=844;
visual.resize(); assert.equal(visual.dpr(),1,"Low quality must actually reduce the canvas resolution");
const timeBeforeHide=visual.time(); const shipBeforeHide=JSON.stringify(api.game.ship);
document.hidden=true; visual.loop(10000); document.hidden=false;
assert.equal(visual.time(),timeBeforeHide,"Hidden tabs must not advance simulation");
assert.equal(JSON.stringify(api.game.ship),shipBeforeHide,"Hidden tabs must not move the ship");
assert.equal(visual.loop.last,10000,"Hidden frames must reset the frame timing origin");
context.innerWidth=1280;context.innerHeight=800;context.devicePixelRatio=1;
checkpoint("visual budgets verified");

checkpoint("spacecraft models");
const craft = vm.runInContext(`({
  craftModel,craftBounds,craftSprite,spacecraftModels,spacecraftSprites,
  shipSkins,frigateSkins,fleetSkins,fleetShipTypes,fleetPreviewLayout,
  fleetFormationPreviewShips,fleetUnitPreviewHtml,drawShipVisual,drawFrigateVisual,
  drawFleetShipVisual,drawFrigateUpgradeModules,paintCraftHull,
})`,context);
const modelFingerprint=model=>JSON.stringify(model.parts);
for(const [kind,skins] of [["ship",craft.shipSkins],["frigate",craft.frigateSkins]]) {
  const fingerprints=new Set();
  for(const skin of skins) {
    const model=craft.craftModel(kind,"scout",skin.motif,0);
    assert.equal(craft.craftModel(kind,"scout",skin.motif,0),model,"Warm hull geometry must be reused");
    assert.ok(model.parts.length>12 && model.engines.length>0,"Every hull needs layered geometry and real drives");
    const bounds=craft.craftBounds(model);
    assert.ok(bounds.right>bounds.left && bounds.bottom>bounds.top);
    for(const part of model.parts) for(const [x,y] of part.points) {
      assert.ok(Number.isFinite(x)&&Number.isFinite(y));
      assert.ok(x>=bounds.left && x<=bounds.right && y-part.z>=bounds.top && y-part.z+part.depth<=bounds.bottom,
        "The sprite bounds must enclose every raised deck and hull side");
    }
    fingerprints.add(modelFingerprint(model));
  }
  assert.equal(fingerprints.size,skins.length,"Every Starling/Pioneer skin must change physical geometry");
}
const fleetFingerprints=Object.keys(craft.fleetShipTypes).map(type=>modelFingerprint(craft.craftModel("fleet",type,"frontier",0)));
assert.equal(new Set(fleetFingerprints).size,5,"All five fleet roles need distinct hulls");
const shipModel=craft.craftModel("ship","starling","circuit",0);
assert.notEqual(modelFingerprint(craft.craftModel("ship","starling","circuit",3)),modelFingerprint(shipModel),"Upgrades must change hull details");
const sprite=craft.craftSprite(shipModel,craft.shipSkins[1],2);
assert.equal(craft.craftSprite(shipModel,craft.shipSkins[1],2),sprite,"Warm hull sprites must be reused");
const higher=craft.craftSprite(shipModel,craft.shipSkins[1],3);
assert.ok(higher.canvas.width>sprite.canvas.width,"Retina and enlarged previews need higher-resolution artwork");
assert.notEqual(craft.craftSprite(shipModel,{...craft.shipSkins[1],primary:"#ff9900"},2),sprite,
  "Dynamic fleet palette changes must invalidate the sprite key");
const sprites=craft.spacecraftSprites;
sprites.entries.clear();sprites.bytes=sprites.budget;
const oldCanvas={width:1024,height:1024};
for(let i=0;i<3;i++)sprites.entries.set("old-"+i,{canvas:i===0?oldCanvas:{width:1024,height:1024},bytes:4194304});
craft.craftSprite(shipModel,craft.shipSkins[1],2);
assert.equal(sprites.entries.has("old-0"),false);assert.equal(oldCanvas.width,1);
assert.ok(sprites.bytes<=sprites.budget,"Hull art must respect its independent 12 MiB cache budget");
for(const width of [180,220,320,480]) for(const skin of craft.fleetSkins) {
  const height=176,layout=craft.fleetPreviewLayout(width,height),rects=[];
  for(const slot of layout) {
    const b=craft.craftBounds(craft.craftModel("fleet",slot.type,skin.motif,0)),q=slot.scale*0.62;
    const rect={left:slot.x+b.left*q,right:slot.x+b.right*q,top:slot.y+b.top*q,bottom:slot.y+b.bottom*q};
    assert.ok(rect.left>=-width/2 && rect.right<=width/2 && rect.top>=-height/2 && rect.bottom<=height/2,
      "Every fleet skin must fit narrow preview canvases");
    for(const other of rects)assert.ok(rect.right<=other.left||rect.left>=other.right||rect.bottom<=other.top||rect.top>=other.bottom,
      "Fleet preview hulls must not overlap");
    rects.push(rect);
  }
}
const previousFleet=api.game.fleet.ships;
api.game.fleet.ships=[{id:"visible",type:"scout",status:"idle"},{id:"away",type:"miner",status:"mission"},{id:"launch",type:"warden",status:"launching"}];
assert.deepEqual(Array.from(craft.fleetFormationPreviewShips(),item=>item.ship.id),["visible"],
  "The command preview must show owned, present ships only");
assert.match(craft.fleetUnitPreviewHtml("miner"),/data-ship-type="miner"/);
api.game.fleet.ships=previousFleet;
for(const skin of craft.shipSkins)assert.doesNotThrow(()=>craft.drawShipVisual(canvasContext,0.4,skin,true));
for(const skin of craft.frigateSkins)assert.doesNotThrow(()=>craft.drawFrigateVisual(canvasContext,0.4,skin));
for(const skin of craft.fleetSkins)for(const type of Object.keys(craft.fleetShipTypes))
  assert.doesNotThrow(()=>craft.drawFleetShipVisual(canvasContext,0.4,{type,level:6},skin,1));
assert.ok(sprites.bytes<=sprites.budget,"Reviewing the full cosmetic catalog cannot exceed the hull cache limit");
checkpoint("spacecraft models verified");

// Stabilization: malformed imports, storage failures, menu input, and rescue reloads.
api.initGame(false); api.dismissPanels();
api.game.resources.Alloy = 4321;
assert.equal(api.saveGame(false), true);
const protectedSave = localStorage.getItem(api.SAVE_KEY);
const protectedBackup = localStorage.getItem(api.SAVE_BACKUP_KEY);
for (const mutate of [
  d => d.currentSystemIndex = 1000000000,
  d => d.systemCount = 1000000000,
  d => d.bodyStates = [null],
  d => d.captured = {},
  d => d.resources.Alloy = "broken",
  d => d.ship.x = null,
]) {
  const broken = JSON.parse(protectedSave); mutate(broken);
  assert.equal(api.validSavePayload(broken), false, "Malformed state must be rejected before reconstruction");
  assert.equal(await api.importSaveFile({text: async () => JSON.stringify(broken)}), false);
  assert.equal(localStorage.getItem(api.SAVE_KEY), protectedSave);
}
const importCandidate = JSON.parse(protectedSave);
importCandidate.resources.Alloy = 123;
const originalSetItem = localStorage.setItem;
localStorage.setItem = (key, value) => {
  if (key === api.SAVE_KEY) throw new Error("Simulated storage quota failure");
  originalSetItem(key, value);
};
await api.importSaveFile({text: async () => JSON.stringify(importCandidate)});
assert.doesNotThrow(() => api.acceptConfirm(), "Async import confirmation must handle storage errors");
localStorage.setItem = originalSetItem;
assert.equal(api.game.resources.Alloy, 4321, "Failed import must restore the in-memory journey");
assert.equal(localStorage.getItem(api.SAVE_KEY), protectedSave);
assert.equal(localStorage.getItem(api.SAVE_BACKUP_KEY), protectedBackup);
assert.equal(api.hasActiveJourney, true);
// Storage failures must not trigger another autosave and toast every frame.
let failedSaveWrites = 0;
const saveConsole = context.console;
context.console = {...console, error() {}};
localStorage.setItem = (key, value) => {
  if (key === api.SAVE_KEY) { failedSaveWrites++; throw new Error("Storage full"); }
  originalSetItem(key, value);
};
assert.equal(api.saveGame(false), false);
api.autosave(); api.autosave();
assert.equal(failedSaveWrites, 1);
localStorage.setItem = originalSetItem; context.console = saveConsole;
await api.importSaveFile({text: async () => JSON.stringify(importCandidate)});
vm.runInContext("lastAutosave = 0",context);
api.acceptConfirm();
api.autosave();
assert.equal(api.game.resources.Alloy, 123);
assert.equal(JSON.parse(localStorage.getItem(api.SAVE_KEY)).resources.Alloy, 123);
assert.equal(localStorage.getItem(api.SAVE_BACKUP_KEY), protectedSave);

// Failed Continue must not silently create a new journey.
const quietConsole = context.console;
context.console = {...console, error() {}};
const importedPrimary = localStorage.getItem(api.SAVE_KEY);
localStorage.setItem(api.SAVE_KEY, "{bad"); localStorage.removeItem(api.SAVE_BACKUP_KEY);
api.continueGame();
assert.equal(api.game.resources.Alloy, 123);
assert.equal(localStorage.getItem(api.SAVE_KEY), "{bad");
context.console = quietConsole;
assert.equal(api.saveGame(false), false, "A failed Continue cannot grant overwrite permission");
localStorage.setItem(api.SAVE_KEY, importedPrimary);
assert.equal(api.saveGame(false), true);

api.dismissPanels();
api.keys.add("w"); api.openPause();
assert.equal(api.keys.size, 0, "Pausing must release held keyboard and touch inputs");
api.closePause(); api.openSection("help");
const zoomBeforeScroll = api.zoom;
windowEvents.get("wheel")({deltaY:100});
assert.equal(api.zoom, zoomBeforeScroll, "Menu scrolling must not zoom the flight camera");
windowEvents.get("keydown")({key:"w", target:{closest:()=>null}, preventDefault(){}});
assert.equal(api.keys.size, 0, "Menu input must not arm flight controls");
windowEvents.get("keydown")({key:"Escape", preventDefault(){}});
assert.equal(api.menuOpen, false, "Escape must dismiss the actual command menu");
assert.equal(api.paused, false);
windowEvents.get("keydown")({key:"w", target:{closest:()=>({})}, preventDefault(){}});
assert.equal(api.keys.size, 0, "Editable inputs must retain normal keyboard behavior");
api.keys.add("w"); windowEvents.get("blur")();
assert.equal(api.keys.size, 0); assert.equal(api.pauseOpen, true);
api.closePause();
document.hidden=true; documentEvents.get("visibilitychange")();
assert.equal(api.pauseOpen,true,"Backgrounding active flight must leave a resumable pause screen");
document.hidden=false; documentEvents.get("visibilitychange")(); api.closePause();

// Rescue state and frigate orbit must survive reload in each phase.
api.prepareVaultTest(); api.dismissPanels();
api.game.ship.orbitLocked=false; api.game.ship.lockBody=null; api.game.ship.fuel=0;
api.startPioneerRescue();
for (const phase of ["outbound", "service", "returning"]) {
  assert.equal(api.pioneerRescue.phase, phase);
  const position = {x:api.pioneerRescue.x, y:api.pioneerRescue.y};
  api.saveGame(false); assert.equal(api.loadGame(false), true);
  assert.equal(api.pioneerRescue.phase, phase);
  assert.equal(api.pioneerRescue.x, position.x); assert.equal(api.pioneerRescue.y, position.y);
  if (phase !== "outbound") {
    assert.equal(api.game.ship.orbitLocked, true);
    assert.equal(api.game.ship.lockBody, "__FRIGATE__");
  }
  api.updatePioneerRescue(api.pioneerRescue.duration);
}
assert.equal(api.pioneerRescue, null);
api.saveGame(false); api.loadGame(false);
assert.equal(api.game.ship.orbitLocked, true);
assert.equal(api.game.ship.lockBody, "__FRIGATE__");
api.game.ship.orbitLocked=false; api.startPioneerRescue(); api.initGame(false);
assert.equal(api.pioneerRescue, null, "A fresh journey must clear the previous rescue");
assert.equal(api.hydratePioneerRescue({phase:"outbound",duration:-1}), null);
checkpoint("stabilization regressions verified");

// Travel boundaries: reject stale/invalid Atlas targets and prevent rescue relocation.
api.initGame(false); api.dismissPanels();
api.game.frigate.built = true;
api.game.ship.orbitLocked = true; api.game.ship.lockBody = "__FRIGATE__";
const beforeNoopJump = JSON.stringify(api.saveState().resources);
const jumpsBefore = api.game.sectorJumps;
const systemsBefore = api.systems.length;
for (const target of [0, -1, Infinity, 1e9, 0.5, "bad"]) api.jumpSystem(target);
assert.equal(api.game.sectorJumps,jumpsBefore);
assert.equal(api.systems.length,systemsBefore,"Invalid Atlas inputs must not allocate systems");
assert.equal(JSON.stringify(api.game.resources),beforeNoopJump);
api.game.ship.orbitLocked=false; api.startPioneerRescue();
api.jumpSystem(); api.enterBlackHole();
assert.equal(api.currentSystemIndex,0,"Travel must wait for rescue completion");
assert.equal(api.systems.length,systemsBefore);
api.initGame(false); api.dismissPanels();
api.game.frigate.built=true; api.game.ship.orbitLocked=true; api.game.ship.lockBody="__FRIGATE__";
api.startEcho("route","Earth");
assert.ok(api.echoRecorder);
api.jumpSystem(); api.dismissPanels();
assert.equal(api.echoRecorder,null,"A route recording cannot span a system jump");
const firstSector = api.currentSystemIndex;
const firstEvent = api.game.sectorEvent;
const encounterIdentity = firstEvent.encounterKey;
api.game.encounters.decisions.unshift({key:encounterIdentity});
api.jumpSystem(); api.dismissPanels(); api.jumpSystem(firstSector); api.dismissPanels();
assert.equal(api.game.sectorEvent.encounterKey,encounterIdentity,"An unscanned signal must retain its assigned encounter after other decisions");
assert.equal(api.game.sectorEvent,firstEvent,"Returning to a system must reuse its pending signal");
api.game.ship.x=firstEvent.x; api.game.ship.y=firstEvent.y;
for (const key of Object.keys(api.game.resources)) api.game.resources[key]=9999;
api.scanSectorMystery(); api.dismissPanels();
const resolvedTemplate = api.ensureSectorEventEncounter();
const freeChoice = resolvedTemplate.choices.findIndex(choice=>!choice.requirement);
assert.ok(freeChoice>=0);
api.resolveExplorationEncounter(freeChoice); api.dismissPanels();
assert.equal(firstEvent.complete,true);
api.jumpSystem(); api.dismissPanels();
api.saveGame(false); api.initGame(false); api.loadGame(false); api.dismissPanels();
api.jumpSystem(firstSector); api.dismissPanels();
assert.equal(api.game.sectorEvent.complete,true,"Completed encounters must survive travel plus a save reload");
const rewardBeforeDuplicate = JSON.stringify(api.game.resources);
api.resolveExplorationEncounter(freeChoice);
assert.equal(JSON.stringify(api.game.resources),rewardBeforeDuplicate,"Completed signals cannot pay twice");
api.startEcho("route","Test"); api.saveGame(false); api.loadGame(false);
assert.equal(api.echoRecorder,null,"Loading must clear an unfinished old route");
api.startEcho("route","Test"); api.initGame(false);
assert.equal(api.echoRecorder,null,"New journeys must clear unfinished routes");

// Frequent fleet reads must preserve objects and custom values.
api.ensureFleet();
const fleetReferences = [api.game.fleet,api.game.fleet.boosts,api.game.fleet.stats];
api.game.fleet.boosts.production=0.5;
for(let read=0;read<120;read++) api.ensureFleet();
assert.equal(api.game.fleet,fleetReferences[0]);
assert.equal(api.game.fleet.boosts,fleetReferences[1]);
assert.equal(api.game.fleet.stats,fleetReferences[2]);
assert.equal(api.game.fleet.boosts.production,0.5);
delete api.game.fleet.stats.completed; api.ensureFleet();
assert.equal(api.game.fleet.stats.completed,0,"Missing migrated fields must still receive defaults");

// Title rendering must not repeatedly read and parse saves.
const originalGetItem = localStorage.getItem;
let titleStorageReads=0;
localStorage.getItem = key => {titleStorageReads++; return originalGetItem(key);};
vm.runInContext("titleOpen=true;ui.titleCanvas.width=640;ui.titleCanvas.height=400",context);
const titleShipSystems=JSON.stringify(api.game.shipSystems);
for(let frame=0;frame<10;frame++) api.drawTitleShowcase();
assert.equal(titleStorageReads,0,"Title drawing must not parse local saves each frame");
assert.equal(JSON.stringify(api.game.shipSystems),titleShipSystems);
windowEvents.get("storage")({key:api.SAVE_KEY});
assert.ok(titleStorageReads>0,"Cross-tab save changes must still refresh Continue");
localStorage.getItem=originalGetItem;

function countDraws() {
  delete visual.loop.drawAt;
  let draws=0;
  for(let frame=0;frame<120;frame++) if(api.shouldRenderFrame(frame*1000/120)) draws++;
  return draws;
}
assert.equal(countDraws(),30,"Title artwork should render at 30 fps on a 120 Hz display");
api.dismissPanels(); api.openSection("help");
assert.equal(countDraws(),30,"Paused backdrops should render at 30 fps");
api.closeMenu(); api.game.settings.performanceMode="Auto";
assert.equal(countDraws(),120,"Active flight must keep the display's full rendering cadence");
api.game.settings.performanceMode="Battery Saver";
assert.equal(countDraws(),30);
api.game.settings.performanceMode="Auto";
api.game.ship.x=1000;api.game.ship.y=-500;
vm.runInContext("cam={x:0,y:0}",context);
for(let frame=0;frame<60;frame++) api.followShipCamera(1);
const camera60=vm.runInContext("({...cam})",context);
vm.runInContext("cam={x:0,y:0}",context);
for(let frame=0;frame<120;frame++) api.followShipCamera(0.5);
const camera120=vm.runInContext("({...cam})",context);
assert.ok(Math.abs(camera60.x-camera120.x)<1e-8 && Math.abs(camera60.y-camera120.y)<1e-8,
  "Camera following must match at 60 and 120 Hz for equal elapsed time");

// Two upgrades in the same clock millisecond must have independent dismissal timers.
const originalNow = Date.now;
Date.now = () => 123456789;
api.showUpgradePanel("First upgrade","Test");
const firstTimer = timeoutTasks.at(-1);
api.showUpgradePanel("Second upgrade","Test");
const secondTimer = timeoutTasks.at(-1);
Date.now = originalNow;
firstTimer.fn();
assert.equal(api.upgradePanelOpen,true,"A stale timer must not dismiss a newer upgrade");
secondTimer.fn();
assert.equal(api.upgradePanelOpen,false);
checkpoint("travel and rendering stabilization verified");

// Cinematic art must degrade safely and stay bounded across travel and resize.
const art = vm.runInContext(`({cinematicArt, cinematicArtKind, environmentImage, cinematicSky,
  hex, rgba, light, earthAlbedo, paintEarthTexel})`, context);
assert.equal(art.rgba(art.light("#000000",0.5),0.4),"rgba(128,128,128,0.4)","Composed lighting must not turn RGB highlights black");
assert.equal(art.rgba("#abc",1),"rgba(170,187,204,1)");
assert.equal(art.cinematicArtKind({specialType:"parallel"}),"parallel");
assert.equal(art.cinematicArtKind({specialType:"cosmicSpirit"}),"spirit");
assert.equal(art.cinematicArtKind({isTutorial:true}),"deep");
art.cinematicArt.images.clear();
assert.equal(art.environmentImage("deep"),null,"Pending images must leave procedural rendering available");
const pending=art.cinematicArt.images.get("deep");
pending.image.onerror();
assert.equal(art.environmentImage("deep"),null);
assert.equal(art.cinematicArt.images.get("deep"),pending,"Failed images must not retry every frame");
art.environmentImage("parallel");art.environmentImage("spirit");
assert.equal(art.cinematicArt.images.size,2,"Retain at most two decoded environments");
assert.equal(art.cinematicArt.images.has("deep"),false);
assert.equal(pending.image.onload,null,"Eviction must detach pending callbacks");
const activeKind=art.cinematicArtKind(api.game.system);
art.environmentImage(activeKind);
const loaded=art.cinematicArt.images.get(activeKind);loaded.image.width=1536;loaded.image.height=1024;loaded.image.onload();
vm.runInContext('W=3840;H=2160;game.settings.graphics="High"',context);
const highArt=art.cinematicSky();
assert.equal(Math.max(highArt.width,highArt.height),1920,"Cap viewport art independently of device pixel ratio");
assert.equal(art.cinematicSky(),highArt,"Warm frames must reuse the graded image");
vm.runInContext('game.settings.graphics="Low"',context);
const lowArt=art.cinematicSky();
assert.equal(Math.max(lowArt.width,lowArt.height),960);
assert.equal(highArt.width,1,"Release old viewport rasters on resize/quality changes");
const mapped=new Uint8ClampedArray(4);
art.earthAlbedo.width=2;art.earthAlbedo.height=2;
art.earthAlbedo.pixels=new Uint8ClampedArray([120,160,200,255,120,160,200,255,120,160,200,255,120,160,200,255]);
art.paintEarthTexel(mapped,0,0,0,1,32,0);
assert.deepEqual([...mapped],[120,160,200,255],"Albedo mapping must retain RGB and opaque sphere centers");
art.paintEarthTexel(mapped,0,0,1,0,32,1);
assert.equal(mapped[3],0,"Sphere edges must antialias to transparent");
for(const asset of ["deep-field","parallel-rift","spirit-nebula","earth-albedo"]) {
  const binary=await readFile(new URL("assets/"+asset+".webp",root));
  assert.equal(binary.toString("ascii",0,4),"RIFF");assert.equal(binary.toString("ascii",8,12),"WEBP");
  assert.ok(binary.length<500000,"Keep individual environment downloads small");
  assert.ok((await readFile(new URL("sw.js",root),"utf8")).includes("./assets/"+asset+".webp"),"Art must be available offline");
}
checkpoint("cinematic art loading and budgets verified");

const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", root), "utf8"));
assert.equal(manifest.display, "standalone");
assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192"));
assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512"));
for (const path of [
  "sw.js",
  "assets/orbital-drift-icon.svg",
  "assets/orbital-drift-icon-192.png",
  "assets/orbital-drift-icon-512.png",
]) await access(new URL(path, root));
const worker = await readFile(new URL("sw.js", root), "utf8");
assert.doesNotThrow(() => new Function(worker), "Service worker must parse");
assert.match(worker, /cache\.match\(event\.request\)/, "Service worker must serve cached app assets");
assert.match(worker, /cache\.match\("\.\/index\.html"\)/, "Service worker needs an offline navigation fallback");
assert.match(worker, /CORE_ASSETS\.some/, "Service worker must scope runtime cache interception to bundled game assets");

console.log(
  `Orbital Drift release readiness passed: tutorial economy (${Object.keys({ thrust: 1, fuel: 1, brake: 1, accel: 1, handling: 1, cargo: 1 }).length} paths), ${visited.length} unique randomized jumps, Discovery Depth, Pioneer Vault progression, save migration/recovery, cosmetics, responsive invariants, texture determinism/LRU limits, staged sky generation, viewport culling, hidden-tab suspension, distinct spacecraft geometry, sprite budgets, all-skin preview fit, owned-fleet previews, title save protection, transactional imports, rescue reloads, input isolation, persistent sector signals, travel boundaries, title storage reads, render cadence, refresh-independent camera, audio lifecycle, and PWA assets.`,
);


checkpoint("frontier expansion");
api.initGame(false);api.dismissPanels();
const frontier=api.prepareVaultTest(626262);
const priorVaultKeys = ["cinder-loom","ember-filament","fold-bell","curtain-brood","facet-suture","prismatic-wake","root-veil","hush-pollen","unclaimed-seal","palimpsest-frame","still-skin","hollow-thread","paired-witness","offset-skein","veil-censer","lantern-weave","ember-reliquary","foundry-heart","cinder-mite","storm-ray","thunder-pearl","choir-eel","mnemonic-shard","prism-beetle","refraction-ghost","spore-cathedral","orbiting-kelp","genesis-pod","witness-coin","cartographer-sarcophagus","archive-moth","absence-glass","void-mimic","gravity-knot","pilgrim-moth","mercy-seed","memory-tide","inverted-astrolabe","counterself","causality-lace","slag-lantern","iron-orchid","solar-spindle","plasma-nest","aether-shell","cloud-larva","cyclone-needle","storm-crown","opal-eye","glass-fern","prismatic-keel","spectrum-anvil","seed-compass","amber-colony","lantern-jelly","living-keystone","oath-tablet","archive-scarab","silent-key","epoch-dial","null-pebble","echo-compass","night-fin","impossible-room","mercy-lantern","dawn-pearl","star-garden","second-sun","mirror-flower","fractured-seal","counter-clock","unwritten-star","ember-ray","forge-heart","storm-whale","pressure-bloom","prism-mantle","facet-loom","veil-medusa","root-archive","choir-relic","pilgrim-mask","null-seraph","dark-bell","aurora-pilgrim","dawn-reliquary","mirror-leviathan","fracture-lens"];
const catalogKeys = new Set(api.vaultCatalog.map(x=>x.key));
for(const key of priorVaultKeys) assert.ok(catalogKeys.has(key),"Retain previously released discovery: "+key);
assert.ok(api.vaultCatalog.length>=priorVaultKeys.length,"The released catalog is a minimum, not a cap");
assert.equal(new Set(api.vaultCatalog.map(x=>x.key)).size,api.vaultCatalog.length);
const frontierQA=vm.runInContext(`({
  frontierContacts,activeFrontierContacts,frontierContactKey,recoverFrontierContact,
  vaultPerk,vaultBonus,vaultDiscoveryCandidates,vaultSpecimenArt,hydrateVault,
  setWorldControlMode,worldControlMode,worldControlStability,planetCaptureReady,
  selectWorld(name){selectedPlanetName=name;},
  targetContact(){const n=nearestFrontierContact();manualTargetName="@contact:"+n.contact.id;return currentTarget();},
  drawFrontierContacts
})`,context);
const diversityQA=vm.runInContext(`({proc,frontierWorldName,frontierFeatureDescription,frontierFeatures})`,context);
const names=new Set(),shapes=new Set(),features=new Set(),colors=new Set();
let total=0,minRadius=Infinity,maxRadius=0;
for(let seed=1;seed<=100;seed++){
  const sys=diversityQA.proc(seed*317+19,2);
  if(sys.specialType)continue;
  const legacy=diversityQA.proc(sys.seed,1);
  assert.equal(legacy.generationVersion,1);
  assert.equal(sys.generationVersion,2);
  assert.deepEqual(sys.bodies.map(b=>b.name),diversityQA.proc(sys.seed,2).bodies.map(b=>b.name));
  assert.equal(new Set(sys.bodies.map(b=>b.name)).size,sys.bodies.length);
  assert.equal(legacy.bodies.length,sys.bodies.length);
  assert.ok(legacy.bodies.slice(1).every(b=>!b.frontierFeature));
  for(const b of sys.bodies.slice(1)){
    total++;names.add(b.name);colors.add(b.color);shapes.add(b.frontierFeature.shape);features.add(b.frontierFeature.feature);
    minRadius=Math.min(minRadius,b.radius);maxRadius=Math.max(maxRadius,b.radius);
    assert.ok(b.frontierFeature.flatten>=.78&&b.frontierFeature.flatten<=1);
    assert.ok(diversityQA.frontierFeatureDescription(b).length>15);
    assert.ok(b.lore.includes(diversityQA.frontierFeatureDescription(b)));
    assert.ok(Number.isFinite(b.mass)&&b.mass>0);
  }
}
assert.ok(names.size>total*.65,"Names should rarely repeat across surveyed sectors");
assert.equal(shapes.size,3);assert.ok(features.size>=12);assert.ok(colors.size>=20);assert.ok(maxRadius/minRadius>4);
const eligible=frontier.bodies.find(b=>b.type!=="star"&&b.capturable);
assert.ok(eligible,"Frontier systems must offer genuine capture opportunities");
for(let seed=1;seed<300;seed++){
  const system=api.proc(seed*31+7);
  if(!system.specialType)assert.ok(system.bodies.some(b=>b.type!=="star"&&b.capturable),"Every ordinary generated sector needs a foothold");
}
const contacts=frontierQA.activeFrontierContacts();
assert.ok(contacts.length>=7&&contacts.length<=16,"Up to 14 salvage contacts plus two independent observation contacts");
assert.equal(new Set(contacts.map(c=>c.id)).size,contacts.length);
assert.deepEqual(frontierQA.frontierContacts(),frontierQA.frontierContacts(JSON.parse(JSON.stringify({...frontier,frontierContacts:undefined}))));
const contact=contacts[0];
api.game.ship.x=contact.x;api.game.ship.y=contact.y;
api.game.ship.orbitLocked=false;api.game.ship.lockBody=null;
assert.equal(frontierQA.targetContact().id,contact.id);
assert.equal(frontierQA.recoverFrontierContact(),true);
const recoveredResources=JSON.stringify(api.game.resources);
assert.equal(frontierQA.activeFrontierContacts().some(c=>c.id===contact.id),false);
assert.equal(frontierQA.recoverFrontierContact(),false);
assert.equal(JSON.stringify(api.game.resources),recoveredResources);
const one=api.registerVaultDiscovery("planet","Test planet A",true);
const two=api.registerVaultDiscovery("planet","Test planet B",true);
assert.ok(one&&two&&one.catalogKey!==two.catalogKey);
const count=api.vaultState().entries.length;
api.registerVaultDiscovery("planet","Repeated known item",true,one.catalogKey);
assert.equal(api.vaultState().entries.length,count);
assert.equal(frontierQA.hydrateVault({entries:[one,{...one,status:"secured"}]}).entries.length,1);
assert.equal(new Set(api.vaultCatalog.map(t=>frontierQA.vaultSpecimenArt({catalogKey:t.key}))).size,api.vaultCatalog.length);
assert.ok(api.vaultCatalog.every(t=>t.entry.length>=60),"Every specimen should have a substantive field record");
assert.equal(api.vaultCatalog.filter(t=>frontierQA.vaultPerk({catalogKey:t.key})).length,4,"Only four research breakthroughs grant perks");
const fieldQA=vm.runInContext(`({lore,vaultEntryHtml})`,context);
const patterns=["bands","continents","craters","lava","crystal","storm","rings","glow"];
const fieldNotes=patterns.map(p=>fieldQA.lore("Test frontier","Alloy",true,p));
assert.equal(new Set(fieldNotes).size,patterns.length,"Survey language must distinguish visible terrain");
assert.ok(fieldNotes.every(note=>note.includes("Alloy")&&!note.includes("Newly charted world")));
assert.equal(fieldQA.lore("Test frontier","Alloy",true,"star"),"A concentrated gravitational anchor shapes local passage routes.");
const legacy={...one,entry:"Legacy specimen note"};
const refreshed=api.vaultCatalog.find(t=>t.key===one.catalogKey);
assert.ok(fieldQA.vaultEntryHtml(legacy).includes(refreshed.entry.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"))||!fieldQA.vaultEntryHtml(legacy).includes("Legacy specimen note"),"Existing finds display updated field notes");
for(const key of ["second-sun","inverted-astrolabe","glass-fern","archive-scarab"]){
  const art=frontierQA.vaultSpecimenArt({catalogKey:key});
  assert.ok(art.startsWith("<svg")&&art.endsWith("</svg>")&&!/NaN|undefined/.test(art),"Specimen artwork must render valid coordinates");
}

assert.equal(frontierQA.vaultPerk({catalogKey:"iron-orchid"}),null,"Ordinary specimens are archive records");
assert.equal(frontierQA.vaultPerk({catalogKey:"storm-crown"}),null,"Rarity alone must not grant a perk");
for(const key of ["inverted-astrolabe","second-sun","impossible-room","unwritten-star"])assert.ok(frontierQA.vaultPerk({catalogKey:key}).value>0,"Exceptional research grants a bounded benefit");
assert.equal(frontierQA.vaultPerk({catalogKey:"unknown"}),null);
assert.ok(frontierQA.vaultBonus("survey")<=.22);
api.game.ship.orbitLocked=true;api.game.ship.lockBody=eligible.name;
assert.equal(frontierQA.planetCaptureReady().name,eligible.name);
api.capture();
assert.ok(api.game.captured.has(eligible.name));
frontierQA.selectWorld(eligible.name);
assert.equal(frontierQA.setWorldControlMode("relay"),true);
assert.equal(frontierQA.worldControlMode(eligible),"relay");
assert.equal(api.saveGame(false),true);
assert.equal(api.loadGame(false),true);
assert.equal(frontierQA.worldControlMode(api.body(eligible.name)),"relay");
assert.equal(frontierQA.activeFrontierContacts().some(c=>c.id===contact.id),false,"Recovered contact cannot respawn on reload");
assert.equal(api.game.system.generationVersion,3,"New sector generator version survives save/load");
const v2Save=api.saveState();
const legacyQA=vm.runInContext(`({prepareLegacy(){
  const sys=proc(626262,1);systems=[sol(),sys];currentSystemIndex=1;game.system=sys;updateBodies(sys);resetShip();
  const b=sys.bodies.find(b=>b.capturable);b.captured=true;b.discovered=true;b.level=2;
  game.captured=new Set([b.name]);game.discovered=new Set([b.name]);return b.name;
}})`,context);
const legacyName=legacyQA.prepareLegacy(),legacySave=api.saveState();
delete legacySave.bodyStates[1].generationVersion;
localStorage.setItem(api.SAVE_KEY,JSON.stringify(legacySave));
assert.equal(api.loadGame(false),true,"Unversioned sector saves remain loadable");
assert.equal(api.game.system.generationVersion,1);
assert.equal(api.body(legacyName).level,2);
assert.ok(api.game.captured.has(legacyName));
assert.equal(api.saveState().bodyStates[1].generationVersion,1);
localStorage.setItem(api.SAVE_KEY,JSON.stringify(v2Save));
assert.equal(api.loadGame(false),true);



checkpoint("cosmic life");
api.initGame(false);api.dismissPanels();
const cosmicQA=vm.runInContext(`({cosmicLifeContact,frontierContacts,drawCosmicLifeContact,activeFrontierContacts,recoverFrontierContact,frontierContactKey})`,context);
let lifeSeed=null;
for(let seed=626262;seed<626362;seed++){
 const sys=api.proc(seed);
 if(!sys.specialType&&cosmicQA.cosmicLifeContact(sys)){lifeSeed=seed;break;}
}
assert.ok(lifeSeed!==null);
const lifeSystem=api.prepareVaultTest(lifeSeed);
const life=cosmicQA.cosmicLifeContact(lifeSystem);
assert.ok(life&&life.catalogKey);
const cosmicContacts=cosmicQA.frontierContacts(lifeSystem).filter(c=>c.kind==="cosmic");
assert.ok(cosmicContacts.length>=1&&cosmicContacts.length<=2);
assert.equal(cosmicContacts.filter(c=>c.id===life.id).length,1,"Original cosmic contact remains present exactly once");
assert.equal(new Set(cosmicContacts.map(c=>c.origin)).size,cosmicContacts.length,"Observation sites need distinct persistent keys");
assert.ok(api.vaultCatalog.some(t=>t.key===life.catalogKey&&t.source==="space"));
cosmicQA.drawCosmicLifeContact(life,{x:100,y:100});
api.game.ship.x=life.x;api.game.ship.y=life.y;api.game.ship.orbitLocked=false;api.game.ship.lockBody=null;
assert.equal(cosmicQA.recoverFrontierContact(),true);
assert.ok(api.vaultState().entries.some(e=>e.catalogKey===life.catalogKey));
assert.ok(!cosmicQA.activeFrontierContacts().some(c=>c.id===life.id));
assert.equal(api.saveGame(false),true);assert.equal(api.loadGame(false),true);
assert.ok(!cosmicQA.activeFrontierContacts().some(c=>c.id===life.id));
checkpoint("orbital concord");
api.initGame(false);api.dismissPanels();api.prepareVaultTest(626262);api.dismissPanels();
const concordQA=vm.runInContext(`({charterConcordWorld,concordCharterReason,concordChartered,concordLocalBonus,concordLanes,recordConcordEcho,productionRate,worldControlMode,renderConcord,settlementProfile,drawConcordSettlement,
  establish(b){b.captured=true;b.discovered=true;b.developed=true;b.level=1;game.captured.add(b.name);game.discovered.add(b.name);},
  lock(b){game.ship.orbitLocked=true;game.ship.lockBody=b.name;},
  release(b){b.captured=false;b.developed=false;game.captured.delete(b.name);},
  get markup(){return ui.menuContent.innerHTML}
})`,context);
const [portA,portB]=api.game.system.bodies.filter(b=>b.type!=="star"&&b.capturable);
assert.ok(portA&&portB);
concordQA.establish(portA);concordQA.establish(portB);
api.game.resources.Alloy=100;api.game.resources.DataCores=100;
concordQA.lock(portA);
assert.match(concordQA.concordCharterReason(portA),/station branch/);
portA.memory.refuels=2;portB.memory.echoes=2;
assert.equal(concordQA.charterConcordWorld(portB.name),false,"Remote ratification is prohibited");
assert.equal(concordQA.charterConcordWorld(portA.name),true);
assert.equal(api.game.resources.Alloy,90);assert.equal(api.game.resources.DataCores,95);
assert.equal(concordQA.charterConcordWorld(portA.name),false,"No repeated charter cost");
assert.equal(api.game.resources.Alloy,90);
concordQA.lock(portB);assert.equal(concordQA.charterConcordWorld(portB.name),true);
const lane={system:api.game.system.name,startBody:portA.name,endBody:portB.name,quality:80,points:[{x:portB.x,y:portB.y}]};
assert.equal(concordQA.recordConcordEcho({...lane,quality:59}),false);
assert.equal(concordQA.recordConcordEcho({...lane,system:"Other sector"}),false);
assert.equal(concordQA.recordConcordEcho({...lane,points:[{x:1e8,y:1e8}]}),false);
assert.equal(concordQA.recordConcordEcho({...lane,endBody:portA.name}),false);
assert.equal(concordQA.recordConcordEcho(lane),true);
assert.equal(concordQA.concordLanes().length,1);
assert.equal(concordQA.recordConcordEcho({...lane,quality:70}),false);
assert.equal(concordQA.recordConcordEcho({...lane,quality:90}),true);
assert.equal(concordQA.concordLanes().length,1,"Better route replaces previous route");
assert.equal(concordQA.concordLocalBonus(portA),0,"Identical roles do not create a supply benefit");
portA.memory.controlMode="research";portB.memory.controlMode="industry";
assert.ok(Math.abs(concordQA.concordLocalBonus(portA)-.072)<1e-8);
assert.ok(Math.abs(concordQA.concordLocalBonus(portB)-.072)<1e-8);
concordQA.renderConcord();assert.match(concordQA.markup,/90% route quality/);
assert.equal(concordQA.settlementProfile(portA).stage,0);
portA.branches={extractor:2,station:3,research:3};
const developedProfile=concordQA.settlementProfile(portA);
assert.equal(developedProfile.stage,3);
assert.match(developedProfile.name,/Observatory/);
concordQA.drawConcordSettlement(portA,{x:100,y:100},30,developedProfile);
const portNames=[portA.name,portB.name];
assert.equal(api.saveGame(false),true);assert.equal(api.loadGame(false),true);
const restoredA=api.body(portNames[0]),restoredB=api.body(portNames[1]);
assert.equal(concordQA.settlementProfile(restoredA).stage,3);
assert.ok(concordQA.concordChartered(restoredA));assert.equal(concordQA.concordLanes().length,1);
assert.ok(Math.abs(concordQA.concordLocalBonus(restoredA)-.072)<1e-8);
concordQA.release(restoredB);assert.equal(concordQA.concordLanes()[0].active,false);
assert.equal(concordQA.concordLocalBonus(restoredA),0,"Released settlements cannot supply production");
concordQA.establish(restoredB);assert.equal(concordQA.concordLanes()[0].active,true,"Historical routes reconnect without repeated rewards");
api.initGame(false);api.dismissPanels();assert.equal(concordQA.concordLanes().length,0,"New journeys cannot inherit territory");
checkpoint("independent civilizations");
api.initGame(false);api.dismissPanels();
const civQA=vm.runInContext(`({civilizationProfile,civilizationContactReason,advanceCivilizationContact,recordCivilizationEcho,drawCivilizationInfrastructure,renderCivilizations,finishCapture,raid,
  survey(b){b.discovered=true;b.discoveryRewardClaimed=true;game.discovered.add(b.name);},
  lock(b){game.ship.orbitLocked=true;game.ship.lockBody=b.name;},
  markup(){return ui.menuContent.innerHTML}
})`,context);
let civSeed=null;const cultures=new Set();
for(let seed=10000;seed<10200;seed++){
 const sys=api.proc(seed,3),legacy=api.proc(seed,2);
 if(sys.specialType)continue;
 assert.deepEqual(sys.bodies.map(b=>b.name),legacy.bodies.map(b=>b.name));
 assert.ok(legacy.bodies.every(b=>!b.civilization));
 assert.ok(sys.bodies.filter(b=>b.capturable).length>=2);
 for(const b of sys.bodies.filter(b=>b.civilization)){
   cultures.add(b.civilization.key);assert.equal(b.capturable,false);assert.equal(b.upgradeable,false);
   if(civSeed===null)civSeed=seed;
 }
}
assert.ok(civSeed!==null);assert.equal(cultures.size,6);
const civSystem=api.prepareVaultTest(civSeed),inhabited=civSystem.bodies.find(b=>b.civilization),destination=civSystem.bodies.find(b=>b.capturable);
assert.ok(inhabited&&destination);
civQA.lock(inhabited);
assert.match(civQA.civilizationContactReason(inhabited),/survey/i);
assert.equal(civQA.finishCapture(inhabited),false);assert.equal(civQA.raid(inhabited),false);
civQA.survey(inhabited);civQA.survey(destination);
assert.equal(civQA.advanceCivilizationContact(inhabited.name),true);
const culture=civQA.civilizationProfile(inhabited);
for(const k of Object.keys(culture.cost))api.game.resources[k]=100;
assert.equal(civQA.advanceCivilizationContact(inhabited.name),true);
for(const [k,v] of Object.entries(culture.cost))assert.equal(api.game.resources[k],100-v);
assert.equal(civQA.advanceCivilizationContact(inhabited.name),false);
const culturalEcho={system:civSystem.name,startBody:inhabited.name,endBody:destination.name,quality:80,points:[{x:destination.x,y:destination.y}]};
assert.equal(civQA.recordCivilizationEcho({...culturalEcho,quality:59}),false);
assert.equal(civQA.recordCivilizationEcho(culturalEcho),true);
assert.equal(civQA.advanceCivilizationContact(inhabited.name),true);
assert.equal(civQA.advanceCivilizationContact(inhabited.name),false);
assert.equal(civQA.civilizationProfile(inhabited).stage,3);
civQA.drawCivilizationInfrastructure(inhabited,{x:100,y:100},30);
civQA.renderCivilizations();assert.match(civQA.markup(),/Accord established/);
const inhabitedName=inhabited.name;
assert.equal(api.saveGame(false),true);assert.equal(api.loadGame(false),true);
assert.equal(civQA.civilizationProfile(api.body(inhabitedName)).stage,3);
assert.equal(api.body(inhabitedName).capturable,false);assert.equal(api.game.captured.has(inhabitedName),false);
checkpoint("cultural commitments");
const pactQA=vm.runInContext(`({culturalCommitments,culturalCommitment,chooseCulturalCommitment,recordCulturalSurvey,recordCulturalRoute,completeCulturalCommitment,culturalHarbor,culturalCard,culturalRouteTarget,withdrawCulturalCommitment,refuel,
  establish(b){b.discovered=true;b.discoveryRewardClaimed=true;b.memory.firstContact=3;game.discovered.add(b.name);game.ship.orbitLocked=true;game.ship.lockBody=b.name;},
  lock(b){game.ship.orbitLocked=true;game.ship.lockBody=b.name;},
  survey(b){b.discovered=true;b.discoveryRewardClaimed=true;game.discovered.add(b.name);}
})`,context);
assert.equal(Object.values(pactQA.culturalCommitments).flat().length,12);
const exercised=new Set();
for(let seed=10000;seed<10200&&exercised.size<3;seed++){
 const sys=api.proc(seed,3),native=sys.bodies.find(b=>b.civilization);
 if(!native)continue;
 const option=pactQA.culturalCommitments[native.civilization.key].find(p=>!exercised.has(p.goal));
 if(!option)continue;
 api.initGame(false);api.dismissPanels();const here=api.prepareVaultTest(seed);
 const resident=here.bodies.find(b=>b.civilization),other=here.bodies.find(b=>b!==resident&&b.type!=="star"&&!b.captured);
 pactQA.establish(resident);
 const arg={world:resident.name,key:option.key};
 assert.equal(pactQA.chooseCulturalCommitment(arg),true);
 assert.equal(pactQA.chooseCulturalCommitment(arg),false);
 assert.equal(pactQA.withdrawCulturalCommitment(resident.name),true);
 assert.equal(pactQA.chooseCulturalCommitment(arg),true);
 assert.match(pactQA.culturalCard(resident),/In progress/);
 if(option.goal==="route"){
   pactQA.survey(other);
   const echo={system:here.name,startBody:resident.name,endBody:other.name,quality:option.quality,points:[{x:other.x,y:other.y}]};
   assert.equal(pactQA.recordCulturalRoute({...echo,quality:option.quality-1}),false);
   assert.equal(pactQA.recordCulturalRoute({...echo,points:[{x:1e8,y:1e8}]}),false);
   assert.equal(pactQA.recordCulturalRoute(echo),true);
   assert.equal(pactQA.recordCulturalRoute(echo),false);
 }else if(option.goal==="survey"){
   assert.equal(pactQA.completeCulturalCommitment(resident.name),false);
   pactQA.survey(other);assert.equal(pactQA.recordCulturalSurvey(other),true);
   assert.equal(pactQA.recordCulturalSurvey(other),false);
 }else{
   for(const k of Object.keys(option.cost))api.game.resources[k]=0;
   assert.equal(pactQA.completeCulturalCommitment(resident.name),false);
   for(const k of Object.keys(option.cost))api.game.resources[k]=100;
 }
 pactQA.lock(other);assert.equal(pactQA.completeCulturalCommitment(resident.name),false);
 pactQA.lock(resident);
 const dataBefore=api.game.resources.DataCores;
 assert.equal(pactQA.completeCulturalCommitment(resident.name),true);
 assert.equal(pactQA.completeCulturalCommitment(resident.name),false);
 assert.equal(pactQA.culturalCommitment(resident).complete,true);
 assert.equal(pactQA.withdrawCulturalCommitment(resident.name),false);
 if(option.service==="research")assert.equal(api.game.resources.DataCores,dataBefore+12);
 if(option.service==="harbor"){
   for(const [k,v] of Object.entries(option.cost))assert.equal(api.game.resources[k],100-v);
   api.game.ship.fuel=1;pactQA.refuel();assert.equal(api.game.ship.fuel,api.game.ship.maxFuel);
 }
 if(option.service==="navigation")assert.equal(pactQA.culturalRouteTarget(resident.name),true);
 const name=resident.name;
 assert.equal(api.saveGame(false),true);assert.equal(api.loadGame(false),true);
 assert.equal(pactQA.culturalCommitment(api.body(name)).complete,true);
 assert.equal(api.body(name).capturable,false);
 exercised.add(option.goal);
}
assert.equal(exercised.size,3,"All three diplomatic objective types must be exercised");
checkpoint("unified menu navigation");
api.closeMenu();api.initGame(false);api.dismissPanels();api.prepareVaultTest(626262);api.dismissPanels();
const navQA=vm.runInContext(`({
  openSection,setMenuTab,openWorldDetails,navigateMenuBack,backToMainMenu,closeMenu,currentMenuRoute,
  get title(){return ui.menuTitle.textContent},get markup(){return ui.menuContent.innerHTML},
  get scroll(){return ui.menu.scrollTop},set scroll(v){ui.menu.scrollTop=v},
  get depth(){return menuHistory.length},get backDisabled(){return ui.menuBack.disabled},
  get visible(){return ui.menu.classList.contains("open")}
})`,context);
const navigationPages={hub:[null],explore:[null],hangar:[null],journal:[null],resources:[null],planets:[null],echoes:[null],codex:[null],concord:[null],civilizations:[null],activity:[null],guide:[null],help:[null],
  upgrades:["ship","planet"],frigate:["overview","expeditions","crew","fleet","shipyard","missions","history","vault","upgrades","cosmetics"],
  system:["status","ops","daily","contracts","milestones","travel","records","achievements","reputation","collections","settings","display","audio","controls","data","privacy"],
  cosmetics:["overview","ship","frigate","trail","fleet","sets"]};
for(const [section,tabs] of Object.entries(navigationPages))for(const tab of tabs){
  navQA.openSection(section,tab);
  assert.ok(navQA.markup.length>0,section+" / "+tab+" must render");
  assert.doesNotMatch(navQA.markup,/class="(?:menu-card-ready|tab-count)"/,"No ambiguous notification bubbles");
  assert.equal(navQA.currentMenuRoute().section,section);
  if(tab)assert.equal(navQA.currentMenuRoute().tab,tab);
}
navQA.closeMenu();navQA.openSection("hub");
assert.equal(navQA.backDisabled,true);
navQA.openSection("explore");navQA.scroll=73;navQA.openSection("planets");
const navWorld=api.game.system.bodies.find(b=>b.type!=="star");
navQA.openWorldDetails(navWorld.name);assert.match(navQA.currentMenuRoute().tab,/^world:/);
assert.match(navQA.markup,/Set as Target|Pin target|Clear target/);
navQA.navigateMenuBack();assert.equal(navQA.title,"Formations");
navQA.navigateMenuBack();assert.equal(navQA.title,"Explore");assert.equal(navQA.scroll,73);
navQA.navigateMenuBack();assert.equal(navQA.title,"Command");assert.equal(navQA.depth,0);
navQA.openSection("frigate");navQA.setMenuTab("frigate|fleet");navQA.setMenuTab("frigate|missions");
assert.equal(navQA.title,"Fleet missions");
const previousDepth=navQA.depth;navQA.setMenuTab("frigate|missions");assert.equal(navQA.depth,previousDepth,"Same page must not duplicate history");
navQA.navigateMenuBack();assert.equal(navQA.title,"Fleet");
navQA.navigateMenuBack();assert.equal(navQA.title,"Pioneer");
navQA.backToMainMenu();assert.equal(navQA.title,"Command");assert.equal(navQA.depth,0);
navQA.openSection("system","audio");assert.match(navQA.markup,/id="musicVolumeSelect"/);assert.doesNotMatch(navQA.markup,/id="graphicsSelect"/);
navQA.openSection("system","controls");assert.match(navQA.markup,/id="controlLayoutSelect"/);
navQA.openSection("system","data");assert.match(navQA.markup,/Export Backup/);assert.match(navQA.markup,/Import Backup/);
navQA.openSection("cosmetics","trail");assert.match(navQA.markup,/Starship Trail Designs/);
navQA.closeMenu();assert.equal(navQA.visible,false);assert.equal(api.paused,false);
console.log("Unified navigation: all menu pages, back history, home, scroll, focused settings and badge removal passed.");

// Deep playtest regressions use the same storage and game code as the journey above.
const review = vm.runInContext(`({ raidEligible, availableFieldContractTypes, raid, retireImpossibleRaid,
  shipPurchasePreview, shipSubsystemCard, shipSubsystemDefs, upgradeShip, syncShipClassFromSystems,
  defaultShipSystems, shipStats, fieldBodyName, tutorialFlightHint, currentTarget, renderFrigate,
  markup:()=>ui.menuContent.innerHTML, buildCost, deleteSave, smartAction, body, optionalFieldRoute })`,context);
api.initGame(false);
api.dismissPanels();
assert.equal(api.saveGame(true),true);
const slots = () => [api.SAVE_KEY,api.SAVE_BACKUP_KEY].map(k=>localStorage.getItem(k));
const stale = slots()[0];
const newer = JSON.stringify({...JSON.parse(stale),revision:"other-tab"});
localStorage.setItem(api.SAVE_KEY,newer);
const protectedSlots = slots();
for (const manual of [false,false,true]) {
  assert.equal(api.saveGame(manual),false);
  assert.deepEqual(slots(),protectedSlots);
}
review.deleteSave();
assert.deepEqual(slots(),protectedSlots);
await api.importSaveFile({size:stale.length,text:async()=>stale});
api.acceptConfirm();
assert.deepEqual(slots(),protectedSlots);
assert.equal(api.loadGame(false),true);
localStorage.removeItem(api.SAVE_KEY);
localStorage.removeItem(api.SAVE_BACKUP_KEY);
assert.equal(api.saveGame(false),false);
assert.equal(api.saveGame(true),false);
assert.deepEqual(slots(),[null,null]);
localStorage.setItem(api.SAVE_KEY,newer);
assert.equal(api.loadGame(false),true);
assert.equal(api.saveGame(true),true);
assert.notEqual(JSON.parse(slots()[0]).revision,"other-tab");

const freeTarget = {type:"planet",name:"Drift",capturable:true};
const ownedTarget = {...freeTarget,name:"Port",captured:true};
const raidedTarget = {...freeTarget,memory:{raidRewardClaimed:true}};
for (const [bodies,expected] of [[[ownedTarget],false],[[freeTarget],true],
  [[ownedTarget,raidedTarget],false],[[{...freeTarget,civilization:{}}],false]]) {
  assert.equal(review.availableFieldContractTypes({bodies}).has("raid"),expected);
  assert.equal(bodies.some(b=>review.raidEligible(b)),expected);
}
assert.equal(review.availableFieldContractTypes({bodies:[freeTarget]},
  {captured:new Set(["Drift"])}).has("raid"),false);
const mars = review.body("Mars");
assert.equal(review.raid(mars),false);
assert.equal(review.fieldBodyName(mars.name),"Redglass Shelf");
assert.equal(review.fieldBodyName("Opposite Earth"),"Inverted Anchorage");
assert.match(review.tutorialFlightHint({orbitLocked:true,lockBody:"Earth",lockCharge:0},0,"",true),/Hold W/);
assert.doesNotMatch(review.smartAction().label,/Scan Earth|Scan First Anchorage/);
for (const stage of [1,4]) {
  api.game.missionStage=stage;
  assert.equal(review.currentTarget(),null);
}
for (const amount of [0,100000]) {
  for (const k of Object.keys(review.buildCost())) api.game.resources[k]=amount;
  review.renderFrigate();
  assert.equal(review.markup().includes("First Anchorage construction reserve"),!amount);
}
for (const k of Object.keys(api.game.resources)) api.game.resources[k]=100000;
for (const [total,cls] of [[4,"Pathfinder"],[9,"Comet Runner"],[15,"Starfarer"]]) {
  api.game.shipSystems={...review.defaultShipSystems(),thrust:Math.min(6,total-1),
    cargo:Math.min(6,Math.max(0,total-7)),handling:Math.max(0,total-13)};
  review.syncShipClassFromSystems();
  api.game.ship.fuel=1;
  const plan=review.shipPurchasePreview("fuel");
  const row=review.shipSubsystemCard("fuel",review.shipSubsystemDefs.fuel,true);
  assert.ok(row.includes(cls) && row.includes(plan.fuel.toFixed(1)) && row.includes("Thrust"));
  review.upgradeShip("fuel");
  assert.equal(review.shipStats().name,cls);
  assert.equal(api.game.ship.fuel,1+review.shipStats().maxFuel*.32);
  assert.deepEqual(review.shipStats(),plan.after);
  api.dismissPanels();
}
for (const k of Object.keys(review.shipSubsystemDefs)) api.game.shipSystems[k]=6;
for (const [k,def] of Object.entries(review.shipSubsystemDefs)) {
  const row=review.shipSubsystemCard(k,def,true);
  assert.match(row,/Maxed/);
  assert.doesNotMatch(row,/→|NaN|undefined|refill/);
}
api.game.contracts=[{type:"raid",complete:false},{type:"raid",complete:true}];
for (const b of api.game.system.bodies) b.captured=true;
review.retireImpossibleRaid();
assert.equal(api.game.contracts.length,1);
assert.equal(api.game.contracts[0].complete,true);
console.log("Deep playtest save, raid, guidance, reserve and promotion checks passed.");
api.initGame(false);
api.dismissPanels();
const raidReach = api.prepareVaultTest(626262);
const salvage = raidReach.bodies.find(b=>review.raidEligible(b,api.game.captured));
assert.ok(salvage);
assert.match(review.optionalFieldRoute(),/frigate\|shipyard/);
api.game.contracts=[{type:"raid",title:"Salvage",reward:{Alloy:4},complete:false}];
assert.equal(review.raid(salvage),false,"Must lock locally before collecting salvage");
api.game.ship.lockBody=salvage.name;
assert.equal(review.raid({...salvage}),false,"A detached body is not the local target");
review.raid(salvage);
assert.equal(api.game.contracts[0].complete,true);
const afterSalvage=JSON.stringify(api.game.resources);
assert.equal(review.raid(salvage),false);
assert.equal(JSON.stringify(api.game.resources),afterSalvage);
assert.equal(api.loadGame(false),true);
assert.equal(review.raidEligible(review.body(salvage.name),api.game.captured),false);
