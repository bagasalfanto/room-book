import { app } from "./app.ts";

const port = process.env.PORT || 4000;

app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Back-end RoomBook berjalan di port ${port}`);
});
