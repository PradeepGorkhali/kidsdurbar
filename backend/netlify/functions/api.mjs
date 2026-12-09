import serverless from 'serverless-http';
import app from '../../app.js';
import { connectDB } from '../../config/db.js';
import { initFirebaseAdmin } from '../../config/firebaseAdmin.js';

let initializationPromise;
const expressHandler = serverless(app);

export const config = {
  path: '/api/*',
};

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
  return expressHandler(event, context);
};
