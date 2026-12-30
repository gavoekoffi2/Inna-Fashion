import { creerApi } from '../../lib/api.mjs';
import { coffreNetlify } from '../../lib/coffre-netlify.mjs';

export default (req, ctx) => creerApi({ coffre: coffreNetlify() })(req, ctx.ip || 'inconnue');
export const config = { path: ['/api/*', '/visuel/*'] };
