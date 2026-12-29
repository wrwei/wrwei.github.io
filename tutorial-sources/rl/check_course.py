"""Compare the bilingual RL sources, rendered lessons and trusted local NumPy labs."""
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "artificial-intelligence"))
from check_numpy import check

# Compare the whole formula after translating only the four text labels.
LABELS = {
    r"T\text{ 步后的遗憾}": r"\text{regret after }T\text{ steps}",
    r"\text{因此}": r"\text{so}",
    r"\text{修理}": r"\text{repair}",
    r"\text{运行}": r"\text{run}",
}


if __name__ == "__main__":
    site = Path(sys.argv[1] if len(sys.argv) > 1 else "site")
    check(site.resolve(), HERE, {i: 3 for i in range(1, 13)}, LABELS)
