import { showDice } from "../dice.js";
import { rollFormula, showOutcomeRollCard } from "../utils.js";

export async function rollPartyInitiative(actor, combat = game.combat) {
  const initiativeRoll = new Roll("d6", {});
  await initiativeRoll.evaluate();
  await showDice(initiativeRoll);
  let outcomeText = "";
  if (initiativeRoll.total <= 3) {
    outcomeText = game.i18n.localize("FO.InitiativeEnemiesGoFirst");
  } else {
    outcomeText = game.i18n.localize("FO.InitiativeCabalGoesFirst");
  }
  const rollResult = {
    cardTitle: game.i18n.localize("FO.CabalInitiative"),
    formula: "1d6",
    roll: initiativeRoll,
    outcome: outcomeText,
  };
  showOutcomeRollCard(actor, rollResult);

  // if a combat/encounter is happening, apply player/enemy ordering
  if (combat) {
    await combat.system.setPartyInitiative(initiativeRoll.total);
  }
}

export async function rollIndividualInitiative(actor) {
  const combat = game.combat;
  const formula = rollFormula("1d6", actor.system.abilities.agility.modified);
  if (combat) {
    const [combatant] = combat.getCombatantsByActor(actor);
    if (!combatant) {
      ui.notifications.warn("FO.ActorNotInEncounter", { localize: true });
      return;
    }
    return combat.rollInitiative(combatant.id, { formula });
  }

  // no encounter going on, so just show chat cards
  const initiativeRoll = new Roll(formula);
  await initiativeRoll.evaluate();
  await showDice(initiativeRoll);
  const rollResult = {
    cardTitle: game.i18n.localize("FO.Initiative"),
    formula: `1d6 + ${game.i18n.localize("FO.AgilityAbbrev")}`,
    roll: initiativeRoll,
  };
  showOutcomeRollCard(actor, rollResult);
}
