import { test } from "node:test";
import assert from "node:assert/strict";
import {
  joursRestants, palierRappel, normaliserCode, dureeValide, offreBetaValide, messageErreurBeta, tauxConversion,
} from "../src/lib/beta-calcul.ts";

const maintenant = new Date("2026-12-04T12:00:00Z");
const dans = (h: number) => new Date(maintenant.getTime() + h * 3600_000);

test("jours restants arrondis au jour supérieur", () => {
  assert.equal(joursRestants(dans(30 * 24), maintenant), 30);
  assert.equal(joursRestants(dans(1), maintenant), 1);
  assert.equal(joursRestants(dans(24.5), maintenant), 2);
  assert.equal(joursRestants(dans(0), maintenant), 0);
  assert.equal(joursRestants(dans(-5), maintenant), 0);
});

test("paliers de rappel 7, 3, 1 et fin", () => {
  assert.equal(palierRappel(dans(8 * 24), maintenant), null);
  assert.equal(palierRappel(dans(7 * 24), maintenant), 7);
  assert.equal(palierRappel(dans(4 * 24), maintenant), 7);
  assert.equal(palierRappel(dans(3 * 24), maintenant), 3);
  assert.equal(palierRappel(dans(25), maintenant), 3);
  assert.equal(palierRappel(dans(24), maintenant), 1);
  assert.equal(palierRappel(dans(0.1), maintenant), 1);
  assert.equal(palierRappel(dans(-1), maintenant), 0);
  assert.equal(palierRappel(dans(-24 * 4), maintenant), null);
});

test("codes normalisés et validés", () => {
  assert.equal(normaliserCode("  beta-ab12 "), "BETA-AB12");
  assert.equal(normaliserCode("sa lon"), "SALON");
  assert.equal(normaliserCode("x"), null);
  assert.equal(normaliserCode("code;drop"), null);
  assert.equal(normaliserCode(null), null);
});

test("durées et offres", () => {
  assert.equal(dureeValide("30"), 30);
  assert.equal(dureeValide(45), 45);
  assert.equal(dureeValide(0), null);
  assert.equal(dureeValide(366), null);
  assert.equal(dureeValide("1.5"), null);
  assert.equal(offreBetaValide("pro"), "pro");
  assert.equal(offreBetaValide("gratuit"), null);
});

test("messages d'erreur et conversion", () => {
  assert.match(messageErreurBeta("ERROR: deja_beneficiaire"), /cumulée/);
  assert.match(messageErreurBeta("autre chose"), /n'a pas abouti/);
  assert.equal(tauxConversion(1, 3), 33.3);
  assert.equal(tauxConversion(0, 0), 0);
});
