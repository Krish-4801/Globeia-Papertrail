import { app } from "./app";
import { initializeDatabase } from "./db";
try {
  initializeDatabase();
  const port = Number(process.env.PORT || 3000);
  app.listen(port, "127.0.0.1", () =>
    console.log(`PaperTrail API: http://127.0.0.1:${port}`),
  );
} catch (error) {
  console.error(
    "Could not start PaperTrail. Check the SQLite database file and permissions.",
    error,
  );
  process.exitCode = 1;
}
