import { rollPartyInitiative } from "./initiative.js";

const { NumberField } = foundry.data.fields;

export class FOCombatModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      partyInitiative: new NumberField({ required: false, integer: true }),
    };
  }

  async setPartyInitiative(rollTotal) {
    this.partyInitiative = rollTotal;
    await this.setCombatantsInitiative();
    // Update parent state last since this will construct a new instance of this class
    await this.parent.update({ "system.partyInitiative": rollTotal });
  }

  async setCombatantsInitiative() {
    const updates = this.parent.turns.map((t) => {
      return {
        _id: t.id,
        initiative: this.#getInitiative(t.token?.disposition),
      };
    });
    await this.parent.updateEmbeddedDocuments("Combatant", updates);
  }

  addPartyInitiative(data) {
    return data.map((combatant) => {
      const scene = game.scenes.get(combatant.sceneId) ?? this.parent.scene;
      const token = scene?.tokens.get(combatant.tokenId);
      return { ...combatant, initiative: this.#getInitiative(token?.disposition) };
    });
  }

  #getInitiative(disposition) {
    if (this.partyInitiative == null) {
      return null;
    }

    let result;
    if (disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY) {
      result = this.partyInitiative >= 4;
    } else {
      result = this.partyInitiative <= 3;
    }

    return result ? 1 : 0;
  }
}

export class FOCombat extends foundry.documents.Combat {
  /**
   * @inheritdoc
   */
  static createDocuments(data = [], operation = {}) {
    return super.createDocuments(
      data.map((combat) => ({ ...combat, type: combat.type ?? "fomoria" })),
      operation
    );
  }

  /**
   * Rolls party initiative by default and individual initiative when given a formula.
   * @override
   */
  async rollInitiative(ids, options = {}) {
    if (options.formula) {
      return super.rollInitiative(ids, options);
    }

    const id = typeof ids === "string" ? ids : ids[0];
    const currentId = this.combatant?.id;
    if (!id) {
      return;
    }

    const combatant = this.combatants.get(id);
    if (!combatant) {
      return;
    }

    await rollPartyInitiative(combatant.actor, this);

    if ((options.updateTurn ?? true) && currentId) {
      await this.update({
        turn: this.turns.findIndex((t) => t.id === currentId),
      });
    }

    return this;
  }

  /**
   * @inheritdoc
   */
  async createEmbeddedDocuments(embeddedName, data = [], operation = {}) {
    if (embeddedName === "Combatant") {
      data = this.system.addPartyInitiative(data);
    }
    return super.createEmbeddedDocuments(
      embeddedName,
      data,
      operation
    );
  }
}
