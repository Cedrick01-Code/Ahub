import mongoose from "mongoose";

const endpoint = process.env.D1_IMPORT_URL;
const token = process.env.D1_MIGRATION_TOKEN;

export async function migrateMongoToD1() {
  if (!endpoint || !token) throw new Error("D1 migration endpoint credentials are missing.");
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB is not connected.");
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  const names = collections.map(x => x.name).filter(name => !name.startsWith("system.") && /^[a-zA-Z0-9_]+$/.test(name));
  const priority = ["users", "productionunits", "products", "conversations", "workflowconversations", "orders", "messages", "conversationmessages", "courses", "assignments", "exams", "submissions", "examattempts"];
  names.sort((a, b) => { const ai = priority.indexOf(a), bi = priority.indexOf(b); return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || a.localeCompare(b); });
  let total = 0;
  for (const collection of names) {
    const cursor = db.collection(collection).find({});
    let batch = [];
    for await (const document of cursor) {
      batch.push(JSON.parse(JSON.stringify(document)));
      if (batch.length >= 10) {
        await sendBatch(collection, batch);
        total += batch.length;
        batch = [];
      }
    }
    if (batch.length) {
      await sendBatch(collection, batch);
      total += batch.length;
    }
    console.log(`D1 migration archived ${collection}`);
  }
  console.log(`D1 migration finished; ${total} MongoDB documents transferred.`);
}

async function sendBatch(collection, documents) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json", "x-ahub-migration-token": token },
    body: JSON.stringify({ collection, documents }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(`D1 import failed for ${collection}: HTTP ${response.status} ${message.slice(0, 300)}`);
  }
}
