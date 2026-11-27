# Adapta las ilustraciones de Everkinetic (CC BY-SA 4.0) al tema oscuro:
# quita el fondo blanco, aclara el trazo y elimina el tamaño fijo (se queda el viewBox).
import re, sys, pathlib
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
s = src.read_text()
s = re.sub(r'<g fill="#FFF">.*?</g>', '', s, flags=re.S)
s = s.replace('fill="#333"', 'fill="#e4e4e7"')
s = re.sub(r'<svg[^>]*?(viewBox="[^"]+")[^>]*>', r'<svg xmlns="http://www.w3.org/2000/svg" \1>', s, count=1)
assert '#FFF' not in s and 'viewBox' in s
dst.write_text(s)
