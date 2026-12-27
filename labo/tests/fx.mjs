// node labo/tests/fx.mjs : l'effet proposé par le moteur est relié à la bonne phrase française, ou à rien si c'est incertain
import fs from 'fs'; import z from 'zlib'; import assert from 'assert';
import { matchFx, hintsOf } from '../../js/sim/fx.js';
const gz = f => JSON.parse(z.gunzipSync(fs.readFileSync(new URL('../../sim/' + f, import.meta.url)))); const S = gz('scripts.json.gz'), T = new Map(gz('texts.json.gz'));
const fx = (id, i, desc, loc) => matchFx(desc, hintsOf(S['c' + id + '.lua'], i, i == null ? '' : T.get(id)?.[i + 1] || '', loc), i);
const vac = 'Vous pouvez envoyer 1 carte depuis votre main au Cimetière, puis ciblez 1 carte contrôlée par votre adversaire ; détruisez-la.\nSi cette carte est co-liée : vous pouvez cibler 1 monstre dans la Zone Monstre Main de votre adversaire ; détruisez-le.';
assert.match(fx(30118200, 0, vac), /co-liée/); // numéro 0 = deuxième phrase
const bs = 'Ciblez 1 Monstre à Effet face recto contrôlé par votre adversaire ; jusqu\'à la fin de ce tour, le monstre a ses effets annulés.\nDurant votre tour, sauf le tour où cette carte a été envoyée au Cimetière : vous pouvez bannir cette carte depuis votre Cimetière, puis ciblez 1 Monstre à Effet face recto contrôlé par votre adversaire ; la cible a ses effets annulés.';
assert.match(fx(78474168, 0, bs), /bannir cette carte/); // effet du Cimetière
const pop = 'Si cette carte est ajoutée à votre main, sauf en la piochant : vous pouvez Invoquer Spécialement cette carte. Si cette carte est Invoquée Normalement ou Spécialement : vous pouvez ajouter 1 Magie/Piège "Œil de Serpent" depuis votre Deck à votre main. Si cette carte est envoyée au Cimetière : vous pouvez cibler 1 monstre FEU dans votre Cimetière ; placez-le face recto dans la Zone Magie & Piège de son propriétaire comme Magie Continue.';
assert.match(fx(90241276, null, pop, 4), /ajouter 1 Magie/); assert.match(fx(90241276, null, pop, 2), /Invoquer Spécialement cette carte/);
const g = fx(90241276, null, pop, 16); assert.ok(g === '' || /envoyée au Cimetière/.test(g)); // jamais un autre effet
assert.equal(fx(87532344, 0, 'Une fois par tour : vous pouvez activer 1 de ces effets ;\n● Si vous contrôlez "Yubel" : défaussez 1 carte ; Invoquez par Fusion 1 Monstre Fusion.'), ''); // choix : rien de précis
console.log('fx : ok, Cimetière du Peuplier =', g || '(incertain)');
