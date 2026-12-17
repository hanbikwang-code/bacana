import { getCurrentUser } from "@/lib/auth";
import { CalendarApp } from "@/components/CalendarApp";

export default async function HomePage() {
  const user = await getCurrentUser();
  return <CalendarApp initialUser={user} />;
}
