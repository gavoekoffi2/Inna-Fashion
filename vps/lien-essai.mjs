// Test copy only: resets its counter to zero and prints a fresh gift link.
//   docker exec grace-fashion-essai node lien-essai.mjs
import { randomBytes } from 'node:crypto';
import { creerApi, hacher } from './lib/api.mjs';
import { coffreLocal } from './lib/coffre.mjs';

const O = 'https://essai-grace-fashion.srv1305401.hstgr.cloud', password = randomBytes(24).toString('hex'); // used once, never stored
const coffre = await coffreLocal(process.env.DONNEES);
for (const cle of await coffre.lister('')) await coffre.effacer(cle);
const api = creerApi({ coffre, env: { ...process.env, ATELIER_ACCES: hacher(password) } });
const appel = (chemin, corps, h = {}) => api(new Request(O + chemin, { method: 'POST', headers: { origin: O, 'content-type': 'application/json', ...h }, body: JSON.stringify(corps) }), 'essai');
const entree = await appel('/api/login', { password });
const cookie = entree.headers.getSetCookie()[0].split(';')[0];
const { csrf } = JSON.parse(Buffer.from(cookie.slice(3).split('.')[0], 'base64url'));
console.log((await (await appel('/api/gift', { password }, { cookie, 'x-csrf': csrf })).json()).url);
