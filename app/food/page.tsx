import type { Metadata } from "next";

import { FoodExperience } from "./food-experience";

export const metadata: Metadata = {
  title: "Food ordering demo | HCI Lab",
  description: "Demo kitchen, delivery, and reporting flows.",
};

export default function FoodPage() {
  return <FoodExperience />;
}
