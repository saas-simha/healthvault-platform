import sys
import os

INTERP = "/home/wdddzygb/virtualenv/medivault/3.9/bin/python"
if sys.executable != INTERP:
    os.execl(INTERP, INTERP, *sys.argv)

sys.path.insert(0, os.path.dirname(__file__))

from app import application
