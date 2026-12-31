#!/bin/bash
# range le moteur compilé dans sim/dist2 sous un nouveau nom : pack-engine.sh <lib/ocgcore.sync.wasm> <ancienne version> <nouvelle version>
set -e; W=$(realpath "$1"); cd "$(dirname "$0")/../sim/dist2"
if [ "$2" != "$3" ]; then for f in *"$2"*; do git mv "$f" "${f//$2/$3}"; done; { grep -l "$2" * || true; } | xargs -r sed -i "s/$2/$3/g"; fi
cp "$W" ocgcore.sync."$3".wasm
# le jeu charge la copie en base64 (ocgcore.sync-5XZFOLX3)
python3 - "$W" ocgcore.sync-5XZFOLX3-"$3".js <<'P'
import base64,re,sys
s=open(sys.argv[2]).read(); n=re.sub(r'A\("[A-Za-z0-9+/=]+"\)',lambda m:'A("'+base64.b64encode(open(sys.argv[1],'rb').read()).decode()+'")',s,count=1)
assert 'A("AGFzb' in n; open(sys.argv[2],'w').write(n)
P
echo "Pense à changer le nom dans js/sim/engine.js (engine-$3.js)"
