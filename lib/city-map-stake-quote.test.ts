import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getMafiaTileTopUpWei } from "./city-map-stake-quote.ts";

const MAFIA = 10n ** 18n;

describe("MAFIA tile stake top-up", () => {
  it("adds a 2% buffer to a new stake", () => {
    assert.equal(getMafiaTileTopUpWei(MAFIA, 0n), 1_020_000_000_000_000_000n);
  });

  it("subtracts an existing stake and returns zero once the buffer is met", () => {
    assert.equal(
      getMafiaTileTopUpWei(MAFIA, MAFIA / 4n),
      770_000_000_000_000_000n,
    );
    assert.equal(getMafiaTileTopUpWei(MAFIA, 1_010_000_000_000_000_000n), 10_000_000_000_000_000n);
    assert.equal(getMafiaTileTopUpWei(MAFIA, 1_020_000_000_000_000_000n), 0n);
    assert.equal(getMafiaTileTopUpWei(0n, 0n), 0n);
  });

  it("rounds even a tiny positive deficit up to 8 decimal precision", () => {
    assert.equal(getMafiaTileTopUpWei(1n, 1n), 10n ** 10n);
    assert.equal(
      getMafiaTileTopUpWei(1_000_000_000_000n, 1_019_999_999_999n),
      10n ** 10n,
    );
  });

  it("preserves exactness for stakes larger than safe JS numbers", () => {
    const requirement = 10n ** 30n + 1n;
    const alreadyStaked = 10n ** 30n;
    assert.equal(
      getMafiaTileTopUpWei(requirement.toString(), alreadyStaked.toString()),
      2n * 10n ** 28n + 10n ** 10n,
    );
  });

  it("rejects negative, malformed, and imprecise amounts", () => {
    for (const bad of [-1n, "-1", "1.5", "", Number.NaN, 10 ** 20]) {
      assert.throws(() => getMafiaTileTopUpWei(bad, 0n), /Invalid staking amount/);
      assert.throws(() => getMafiaTileTopUpWei(1n, bad), /Invalid staking amount/);
    }
  });
});
