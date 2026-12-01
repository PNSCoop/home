import { json } from '../_lib.js';
export const onRequestGet = ({ data, env }) => json({ user: data.user, files: env.FILES_PROVIDER || 'none', media: 'https://' + String(env.GH_OWNER || 'pnscoop').toLowerCase() + '.github.io/home-media/' });
