import serverless from 'serverless-http';
import app from '../../app.js';
import { connectDB } from '../../config/db.js';
import { initFirebaseAdmin } from '../../config/firebaseAdmin.js';

let initializationPromise;
const expressHandler = serverless(app, {
  basePath: '/.netlify/functions/api',
});

export function normalizeNetlifyEvent(event, context) {
  const incomingHeaders = event.headers || {};
  const netlifyClientIp = Object.entries(incomingHeaders).find(
    ([name]) => name.toLowerCase() === 'x-nf-client-connection-ip'
  )?.[1];
  const sourceIp =
    context.ip ||
    event.requestContext?.http?.sourceIp ||
    event.requestContext?.identity?.sourceIp ||
    netlifyClientIp;

  if (!sourceIp) {
    throw new Error('Netlify did not provide a client IP for API rate limiting.');
  }

  const headers = Object.fromEntries(
    Object.entries(incomingHeaders).filter(([name]) => name.toLowerCase() !== 'x-forwarded-for')
  );
  const requestContext = { ...event.requestContext };

  if (event.version === '2.0') {
    requestContext.http = { ...requestContext.http, sourceIp };
  } else {
    requestContext.identity = { ...requestContext.identity, sourceIp };
  }

  return { ...event, headers, requestContext };
}

export const handler = async (event, context) => {
  if (!initializationPromise) {
    initializationPromise = connectDB()
      .then(() => initFirebaseAdmin())
      .catch((error) => {
        initializationPromise = undefined;
        throw error;
      });
  }

  await initializationPromise;
  return expressHandler(normalizeNetlifyEvent(event, context), context);
};
