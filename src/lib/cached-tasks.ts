import { cacheLife, cacheTag } from "next/cache";
import { listTasks } from "@/lib/tasks";

export async function getCachedTasks() {
  "use cache";
  cacheLife("hours");
  cacheTag("tasks");
  return listTasks();
}
