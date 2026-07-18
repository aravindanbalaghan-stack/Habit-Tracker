/**
 * OPTIONAL — only needed if you want an actual daily reminder to be pushed
 * to your phone even when the app is closed.
 *
 * Web push notifications can only be *received* while the app is closed —
 * something still has to *send* them at the right time. A website by itself
 * can't do that; it needs a small always-on trigger. This Cloud Function is
 * that trigger: it runs on a schedule (e.g. every evening) and sends a
 * notification to every device that has opted in.
 *
 * SETUP (one-time):
 *   1. Requires the Firebase "Blaze" (pay-as-you-go) plan to deploy Cloud
 *      Functions — the scheduled trigger itself costs effectively nothing
 *      at this scale (well within the free tier of usage), but Blaze is
 *      required to enable Cloud Functions + Cloud Scheduler at all.
 *   2. Install the Firebase CLI if you don't have it: npm install -g firebase-tools
 *   3. From your project root: firebase login
 *   4. firebase init functions   (choose your existing project, JavaScript, and
 *      when it asks to overwrite files, say NO to this one if it already exists)
 *   5. Copy this file into the generated functions/index.js
 *   6. Copy the accompanying functions/package.json dependencies in, or run:
 *      cd functions && npm install firebase-admin firebase-functions
 *   7. Deploy: firebase deploy --only functions
 *
 * Adjust the schedule string below to whatever time you want your reminder.
 */

const { onSchedule } = require("firebase-functions/v2/scheduler");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

initializeApp();

// Cron syntax: minute hour day month weekday. This example fires at 8:00 PM
// every day. Change the hour/minute and timezone to whatever suits you.
exports.dailyHabitReminder = onSchedule(
  { schedule: "0 20 * * *", timeZone: "Asia/Kolkata" },
  async () => {
    const db = getFirestore();
    const messaging = getMessaging();
    const usersSnap = await db.collection("users").get();

    const tokens = [];
    usersSnap.forEach((doc) => {
      const data = doc.data();
      if (Array.isArray(data.fcmTokens)) tokens.push(...data.fcmTokens);
    });

    if (tokens.length === 0) {
      console.log("No opted-in devices — nothing to send.");
      return;
    }

    const message = {
      notification: {
        title: "Starbound",
        body: "Your streak is waiting — mark today's habits before the day ends.",
      },
      tokens,
    };

    const response = await messaging.sendEachForMulticast(message);
    console.log(`Sent: ${response.successCount}, Failed: ${response.failureCount}`);

    // Clean up tokens that are no longer valid (uninstalled app, revoked
    // permission, etc.) so the list doesn't grow stale.
    if (response.failureCount > 0) {
      const invalidTokens = [];
      response.responses.forEach((r, i) => {
        if (!r.success) invalidTokens.push(tokens[i]);
      });
      if (invalidTokens.length > 0) {
        const batch = db.batch();
        usersSnap.forEach((doc) => {
          const data = doc.data();
          if (Array.isArray(data.fcmTokens)) {
            const cleaned = data.fcmTokens.filter((t) => !invalidTokens.includes(t));
            if (cleaned.length !== data.fcmTokens.length) {
              batch.update(doc.ref, { fcmTokens: cleaned });
            }
          }
        });
        await batch.commit();
      }
    }
  }
);
