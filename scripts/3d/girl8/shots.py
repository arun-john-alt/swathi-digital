"""All her angles and poses through the page's own code, a few browsers at once. shots.py prefix [which...]"""
import os
import subprocess
import sys

W = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(os.path.dirname(W), "build", "shot.py")
SETS = {"6": ["700", "blink", "half", "lookR"], "5": ["1000", "face", "face+"], "1": ["620", "face", "face-", "faceside"], "2": ["520", "front", "q", "side", "back"], "3": ["520", "wave", "cheer", "presL", "presR", "hop"], "4": ["420", "blink", "half", "lookL", "lookR", "lookU"]}
which = sys.argv[2:] or list(SETS)
ps = [subprocess.Popen([sys.executable, S, f"{W}/{sys.argv[1]}{k}.jpg", *SETS[k]]) for k in which]
sys.exit(max(p.wait() for p in ps))
