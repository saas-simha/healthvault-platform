import sys
import os

APP_ROOT = os.path.dirname(os.path.abspath(__file__))
VENV_ROOT = "/home/wdddzygb/virtualenv/medivault/3.9"
INTERP = os.path.join(VENV_ROOT, "bin", "python")
SITE_PACKAGES = os.path.join(VENV_ROOT, "lib", "python3.9", "site-packages")

# CloudLinux/LiteSpeed leaks Python 2.7 env vars into this process.
# Purge them unconditionally before anything else.
for var in ("PYTHONHOME", "PYTHONPATH", "LD_LIBRARY_PATH"):
    os.environ.pop(var, None)

# If we are running under the wrong interpreter, re-exec with the correct one.
if os.path.realpath(sys.executable) != os.path.realpath(INTERP):
    clean_env = {k: v for k, v in os.environ.items()
                 if "PYTHON" not in k.upper()}
    clean_env["PYTHONPATH"] = SITE_PACKAGES + ":" + APP_ROOT
    os.execve(INTERP, [INTERP] + sys.argv, clean_env)

# Ensure site-packages and app root are on sys.path
if SITE_PACKAGES not in sys.path:
    sys.path.insert(0, SITE_PACKAGES)
if APP_ROOT not in sys.path:
    sys.path.insert(0, APP_ROOT)

from app import application
