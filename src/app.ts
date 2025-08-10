import express from "express";
import tradeRoutes from "./routes/tradeRoutes";
import "dotenv/config";

const app = express();
app.use(express.json());

app.use("/api", tradeRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
