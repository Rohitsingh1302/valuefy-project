import express from "express";
import cors from "cors";
import router from "./routes";

const app = express();
const PORT = 3001;

// Allow any localhost port (handles Vite port shifting during dev)
app.use(cors({ origin: /^http:\/\/localhost(:\d+)?$/ }));
app.use(express.json());
app.use("/api", router);

// Health check
app.get("/health", (_req, res) => res.json({ status: "ok", db: "sqlite" }));

app.listen(PORT, () => {
  console.log(`✅ RebalanceIQ API running at http://localhost:${PORT}`);
  console.log(`   SQLite DB: rebalance.db`);
});
