"""Actualiza el secreto desde stdin sin escribirlo en salida ni argumentos."""
import os
from pathlib import Path
import re
import sys
import tempfile

secret = sys.stdin.read().strip()
if not re.fullmatch(r"[0-9a-fA-F]{32}", secret):
    sys.exit("El secreto debe ser una cadena hexadecimal completa de 32 caracteres.")

path = Path("/etc/alerta/backend.conf")
lines = path.read_text(encoding="utf-8").splitlines()
lines = [line for line in lines if not re.match(r"^\s*WHATSAPP_APP_SECRET\s*=", line)]
lines.append("WHATSAPP_APP_SECRET=" + secret)
fd, temporary = tempfile.mkstemp(prefix=".backend-", dir=path.parent)
try:
    os.fchmod(fd, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as output:
        output.write("\n".join(lines) + "\n")
    os.replace(temporary, path)
except BaseException:
    if os.path.exists(temporary):
        os.unlink(temporary)
    raise
print("Clave de Meta actualizada sin mostrar su valor.")
