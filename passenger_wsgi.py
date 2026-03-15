import sys
import os

APP_ROOT = os.path.dirname(__file__)
VENV_ROOT = "/home/wdddzygb/virtualenv/medivault/3.9"
INTERP = f"{VENV_ROOT}/bin/python"
SITE_PACKAGES = f"{VENV_ROOT}/lib/python3.9/site-packages"

# CloudLinux/LiteSpeed can leak old selector env vars (e.g. 2.7) into this process.
# Force a clean Python 3.9 runtime before importing the app.
os.environ.pop("PYTHONHOME", None)
os.environ.pop("PYTHONPATH", None)

if sys.executable != INTERP:
    clean_env = os.environ.copy()
    clean_env["PYTHONPATH"] = f"{SITE_PACKAGES}:{APP_ROOT}"
    os.execve(INTERP, [INTERP] + sys.argv, clean_env)

sys.path.insert(0, SITE_PACKAGES)
sys.path.insert(0, APP_ROOT)

from app import application
