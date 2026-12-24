"""The schedule must fit the session, or Kaggle kills the run and publishes nothing.

v70 on 27 Sep 2026 was scheduled as 35 + 95 = 130 epochs, needed about 14.3 h,
and was hard-killed at Kaggle's 12 h limit with stage 2 at epoch 73 of 95. All
of stage 2 was lost. The cause was arithmetic: every epoch was priced at the
probe's rate, and the probe trains with freeze=10, so it only ever measures
STAGE 1. Stage 2 unfreezes the backbone and measured 1.57x slower.

    python Kaggle/test_budget.py

No framework on purpose -- asserts and a __main__, so it runs anywhere.
"""
import re
from pathlib import Path

SRC = Path(__file__).parent / "kaggle_train.py"

# fit_schedule lives in a notebook cell, so import it by executing just that
# function's source rather than the whole training script.
_txt = SRC.read_text(encoding="utf-8")
_m = re.search(r"^STAGE2_COST = .*?^    return n, e1, e2, hours\(e1, e2\)$",
               _txt, re.M | re.S)
assert _m, "fit_schedule not found in kaggle_train.py -- did it get renamed?"
# v81 added RUN_STAGE2, which STAGE1_SHARE reads at definition time. Load the
# trainer's own value so the extracted function sees the same switch.
_flag = re.search(r"^RUN_STAGE2 = .*$", _txt, re.M)
assert _flag, "RUN_STAGE2 not found in kaggle_train.py -- did it get renamed?"
_ns = {}
exec(_flag.group(0), _ns)
exec(_m.group(0), _ns)
fit_schedule = _ns["fit_schedule"]
STAGE2_COST = _ns["STAGE2_COST"]

# Measured from v70's own results.csv.
V70_STAGE1_PER_EPOCH = 9782 / 35        # 279.5 s
V70_STAGE2_PER_EPOCH = 31988 / 73       # 438.2 s
V70_SPENT_S = 30 * 60                   # data prep + baking + probe, approx
KAGGLE_KILL_H = 12.0


def hours_really_needed(e1, e2, spent_s=V70_SPENT_S, reserve_min=25):
    """Wall clock using the two rates v70 actually measured."""
    return ((spent_s + e1 * V70_STAGE1_PER_EPOCH + e2 * V70_STAGE2_PER_EPOCH) / 3600
            + reserve_min / 60)


def test_the_v70_schedule_would_have_been_killed():
    """The old behaviour, so the regression is on the record."""
    assert hours_really_needed(35, 95) > KAGGLE_KILL_H


def test_stage2_cost_matches_what_was_measured():
    measured = V70_STAGE2_PER_EPOCH / V70_STAGE1_PER_EPOCH
    assert abs(STAGE2_COST - measured) < 0.1, (
        f"STAGE2_COST is {STAGE2_COST} but v70 measured {measured:.2f}")


def test_v70_now_fits_under_the_kill():
    n, e1, e2, est = fit_schedule(
        V70_STAGE1_PER_EPOCH, V70_SPENT_S, 11.0, 25, 35, 95)
    # The trainer's own estimate must be honest...
    assert est <= 11.0, f"estimate {est:.2f} h exceeds its own 11 h budget"
    # ...and the real thing must land clear of the 12 h kill, with room for the
    # ONNX export and diagnostics that run after the last epoch.
    real = hours_really_needed(e1, e2)
    assert real < KAGGLE_KILL_H - 0.5, f"{e1}+{e2} epochs really needs {real:.2f} h"
    assert e1 >= 8 and e2 >= 10


def test_a_capped_stage1_does_not_overrun():
    """MAX_STAGE1 pushes spare epochs into the dearer stage 2."""
    # Fast epochs, so budget_epochs is large and MAX_STAGE1 binds.
    n, e1, e2, est = fit_schedule(60.0, 0, 11.0, 25, 35, 95)
    assert e1 == 35, e1
    assert est <= 11.0, f"capped stage 1 overran: {est:.2f} h"


def test_no_augmentation_still_gets_the_full_schedule():
    """v66/v69 ran 130 epochs on 893 images; that must not silently shrink."""
    n, e1, e2, est = fit_schedule(1.61 * 60, 20 * 60, 11.0, 25, 35, 95)
    assert (e1, e2) == (35, 95), f"expected the full 35+95, got {e1}+{e2}"
    assert est <= 11.0


def test_a_hopeless_budget_is_rejected_not_silently_shrunk():
    n, _, _, _ = fit_schedule(V70_STAGE1_PER_EPOCH, 0, 1.0, 25, 35, 95)
    assert n < 25, f"{n} epochs should have been too few to bother with"


if __name__ == "__main__":
    for name, fn in sorted(globals().items()):
        if name.startswith("test_"):
            fn()
            print(f"ok   {name}")
    n, e1, e2, est = fit_schedule(
        V70_STAGE1_PER_EPOCH, V70_SPENT_S, 11.0, 25, 35, 95)
    print(f"\nv70 rerun: {e1} + {e2} = {e1+e2} epochs, trainer says {est:.2f} h, "
          f"really {hours_really_needed(e1, e2):.2f} h (kill at {KAGGLE_KILL_H})")
    print(f"old schedule: 35 + 95 = 130 epochs, really "
          f"{hours_really_needed(35, 95):.2f} h -- killed")
