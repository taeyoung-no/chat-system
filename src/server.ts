import { app } from "./app.js";
import { connectDB } from "./db.js";

await connectDB();

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
