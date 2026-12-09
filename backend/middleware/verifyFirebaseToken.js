import { getFirebaseAuth } from '../config/firebaseAdmin.js';
import User from '../models/User.js';

export async function verifyFirebaseToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authorization Bearer token is required.' });
    }

    const token = authHeader.slice(7).trim();
    const auth = getFirebaseAuth();
    if (!auth) {
      return res.status(503).json({ error: 'Firebase Authentication is not configured on the server.' });
    }

    const decoded = await auth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const email = (decoded.email || '').trim().toLowerCase();
    const isPrimaryAdmin = email === 'adhikaripradeep11@gmail.com';

    let user = await User.findOne({
      $or: [{ firebaseUID: decoded.uid }, ...(email ? [{ email }] : [])],
    });

    if (!user) {
      user = await User.create({
        firebaseUID: decoded.uid,
        name: decoded.name || email.split('@')[0] || 'Kids Durbar Customer',
        email: email || `${decoded.uid}@users.kidsdurbar.local`,
        photoURL: decoded.picture || '',
        role: isPrimaryAdmin ? 'admin' : 'customer',
      });
    } else {
      let changed = false;
      if (user.firebaseUID !== decoded.uid) {
        user.firebaseUID = decoded.uid;
        changed = true;
      }
      if (isPrimaryAdmin && user.role !== 'admin') {
        user.role = 'admin';
        user.isBlocked = false;
        changed = true;
      }
      if (changed) await user.save();
    }

    if (user.isBlocked) {
      return res.status(403).json({ error: 'Account is suspended. Contact store support.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export async function optionalFirebaseToken(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const auth = getFirebaseAuth();
      if (auth) {
        const decoded = await auth.verifyIdToken(token);
        req.firebaseUser = decoded;
        const user = await User.findOne({ firebaseUID: decoded.uid });
        if (user && !user.isBlocked) req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional token for guest routes
  }
  next();
}
