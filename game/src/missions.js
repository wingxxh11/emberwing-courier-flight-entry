// The fire sortie: four different goals in one flight, so throttle and
// turn discipline keep mattering. Skim the scoop gates over the river to
// fill the 6,000-litre tank, climb the smoke column to save fuel, drop
// water on two fire lines against the wind, then land on the lit runway.
// Fuel, water and hull turn every shortcut into a decision.
import { WORLD } from "./world.js";
import { judgeLanding } from "./flight-model.js";

export function newSortie() {
  return {
    phase: "rings",
    ringsThreaded: 0,
    thermalPeak: 0,
    cratesAboard: 2,
    cratesDelivered: 0,
    score: 0,
    elapsed: 0,
    message: "Skim the three scoop gates over the river — fill the tank",
    messageUntil: 6,
    finished: false,
    grade: "",
  };
}

export function currentObjective(sortie) {
  if (sortie.phase === "rings") {
    const ring = WORLD.rings[sortie.ringsThreaded];
    return { kind: "ring", x: ring.x, y: ring.y, z: ring.z, label: ring.label };
  }
  if (sortie.phase === "thermal") {
    const thermal = WORLD.thermals[0];
    return { kind: "thermal", x: thermal.x, y: 900, z: thermal.z, label: "Ride the smoke column to 900 m" };
  }
  if (sortie.phase === "cargo") {
    const pad = WORLD.cargoPads[sortie.cratesDelivered];
    return { kind: "pad", x: pad.x, y: 0, z: pad.z, label: `Drop water on the ${pad.label}` };
  }
  return { kind: "runway", x: WORLD.runway.x, y: 0, z: WORLD.runway.z + 300, label: "Land on runway 36, slow and gentle" };
}

function say(sortie, text) {
  sortie.message = text;
  sortie.messageUntil = sortie.elapsed + 5;
}

// Ring threading is checked on the crossing plane, not by proximity, so a
// pilot must actually fly through the hoop, centred for full points.
export function checkRingCrossing(sortie, before, plane) {
  if (sortie.phase !== "rings") return;
  const ring = WORLD.rings[sortie.ringsThreaded];
  if (before.z < ring.z && plane.z >= ring.z) {
    const off = Math.hypot(plane.x - ring.x, plane.y - ring.y);
    if (off < ring.radius) {
      const points = Math.round(300 + (1 - off / ring.radius) * 300);
      sortie.score += points;
      sortie.ringsThreaded++;
      if (sortie.ringsThreaded >= WORLD.rings.length) {
        sortie.phase = "thermal";
        say(sortie, `Tank full +${points}. Now circle in the smoke column — free height, saved fuel`);
      } else {
        say(sortie, `${ring.label} skimmed +${points} — tank filling`);
      }
    } else {
      say(sortie, "Missed the scoop gate — turn back and skim it low");
    }
  }
}

export function checkThermalClimb(sortie, plane, lift) {
  if (sortie.phase !== "thermal") return;
  if (lift > 1) sortie.thermalPeak = Math.max(sortie.thermalPeak, plane.y);
  if (plane.y >= 900 && sortie.thermalPeak > 700) {
    sortie.score += 500;
    sortie.phase = "cargo";
    say(sortie, "900 m on the smoke column +500. Fire lines ahead — mind the west wind");
  }
}

export function scoreCargoDrop(sortie, crate) {
  const pad = WORLD.cargoPads[sortie.cratesDelivered];
  const off = Math.hypot(crate.x - pad.x, crate.z - pad.z);
  if (off < 175) {
    const points = Math.round(650 - off * 2.6);
    sortie.score += points;
    sortie.cratesDelivered++;
    if (sortie.cratesDelivered >= WORLD.cargoPads.length) {
      sortie.phase = "landing";
      say(sortie, `Fire line doused +${points}. Home to runway 36 — flaps down, sink gentle`);
    } else {
      say(sortie, `Water down ${Math.round(off)} m from the flames +${points}. One tank left`);
    }
  } else {
    say(sortie, `Water wasted ${Math.round(off)} m from the flames. The fire still spreads`);
    if (sortie.cratesAboard <= 0 && sortie.cratesDelivered < WORLD.cargoPads.length) {
      sortie.phase = "landing";
      say(sortie, "Tank empty — bring her home to runway 36");
    }
  }
}

export function finishSortie(sortie, plane, crashed) {
  sortie.finished = true;
  if (crashed) {
    sortie.grade = "Scooper lost";
    return sortie;
  }
  const landing = judgeLanding(plane);
  sortie.score += landing.quality * 6 + Math.round(plane.fuel) * 4;
  const total = sortie.score;
  sortie.grade = total > 3600 ? "Fireline Captain" : total > 2900 ? "Smoke Jumper"
    : total > 2100 ? "Ridge Runner" : "Home in one piece";
  return sortie;
}

export function missionChecklist(sortie) {
  return [
    { label: `Scoop gates ${sortie.ringsThreaded}/3`, done: sortie.ringsThreaded >= 3 },
    { label: `Smoke climb ${Math.min(900, Math.round(sortie.thermalPeak))}/900 m`, done: sortie.phase !== "rings" && sortie.phase !== "thermal" },
    { label: `Fire lines doused ${sortie.cratesDelivered}/2`, done: sortie.cratesDelivered >= 2 },
    { label: "Land runway 36", done: sortie.finished && sortie.grade !== "Sortie lost" },
  ];
}
