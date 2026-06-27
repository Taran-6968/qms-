import cron from "node-cron";
import { processTodaysAppointments, expireStaleAppointmentTokens } from "../services/appointmentAutomation.service.js";

cron.schedule("0 7 * * *", async () => {
  console.log("Running daily appointment token generation...");
  await processTodaysAppointments();
  await expireStaleAppointmentTokens();
  console.log("Daily appointment processing finished.");
});

cron.schedule("0 * * * *", async () => {
  await expireStaleAppointmentTokens();
});