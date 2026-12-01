import crypto from 'node:crypto';

export const newApiKey = () => 'gb_' + crypto.randomBytes(24).toString('hex');
