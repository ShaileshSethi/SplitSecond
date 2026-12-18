# Save in company-local alongside your own offline planner.
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1] / 'sdk'))
from splitsecond import serve
from my_planner import choose_action
serve(choose_action)
