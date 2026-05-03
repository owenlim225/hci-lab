/** Unsafe demo helper: issuing auth tokens from user id. Disabled outside demo configurations. */
export function isFoodDemoAuthEnabled(): boolean {
  return process.env.FOOD_DEMO === "1" || process.env.NODE_ENV !== "production";
}
