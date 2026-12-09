import { connectDB } from './config/db.js';
import { initFirebaseAdmin } from './config/firebaseAdmin.js';
import app from './app.js';

const PORT = Number(process.env.PORT || 5000);

await connectDB();
initFirebaseAdmin();

app.listen(PORT, () => {
  console.log(`Kids Durbar API server running on http://localhost:${PORT}`);
});
