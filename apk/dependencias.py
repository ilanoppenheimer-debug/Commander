# Compara dos salidas de «gradlew :app:dependencies» (sin y con play-services-auth) y muestra lo que se agrega,
# con la licencia que declara cada paquete en su POM de la caché de Gradle.
import glob, os, re, sys
import xml.etree.ElementTree as ET


def resueltas(archivo):
    out = {}
    for linea in open(archivo, encoding='utf-8'):
        m = re.search(r'--- ([\w.\-]+):([\w.\-]+)(?::(\{strictly [^}]+\}|[\w.\-]+))?(?: -> ([\w.\-:]+))?', linea)
        if not m:
            continue
        version = (m.group(4) or m.group(3) or '').split(':')[-1]
        if version and not version.startswith('{'):
            out[f'{m.group(1)}:{m.group(2)}'] = version
    return out


def licencia(modulo, version):
    g, a = modulo.split(':')
    poms = glob.glob(os.path.expanduser(f'~/.gradle/caches/modules-2/files-2.1/{g}/{a}/{version}/*/*.pom'))
    if not poms:
        return 'sin POM en la caché'
    raiz = ET.parse(poms[0]).getroot()
    ns = raiz.tag[:raiz.tag.index('}') + 1] if raiz.tag.startswith('{') else ''
    nombres = [n.text.strip() for n in raiz.findall(f'{ns}licenses/{ns}license/{ns}name') if n.text]
    return ', '.join(nombres) or 'no la declara'


sin, con = resueltas(sys.argv[1]), resueltas(sys.argv[2])
nuevas = sorted(m for m in con if m not in sin)
subidas = sorted(m for m in con if m in sin and sin[m] != con[m])
print(f'NUEVAS ({len(nuevas)}):')
for m in nuevas:
    print(f'  {m}:{con[m]} | {licencia(m, con[m])}')
print(f'SUBEN DE VERSIÓN ({len(subidas)}):')
for m in subidas:
    print(f'  {m}: {sin[m]} -> {con[m]}')
