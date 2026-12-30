import { creerApi } from '../../lib/api.mjs';
import { coffreNetlify } from '../../lib/coffre.mjs';

export default (req, ctx) => creerApi({ coffre: coffreNetlify() })(req, ctx.ip || 'inconnue');
export const config = { path: ['/api/*', '/visuel/*'] };
