/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers, for one year. The amount charged is set in Stripe under the price id. */
  yearly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Coverplate",
  /** Short, lower case. Used for cookies and file names. */
  slug: "coverplate",
  port: 5218,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", yearly: 0, currency: "USD", limits: { homes: 3, members: 5, storageMb: 500 } } as Plan,
  plans: [
    { id: "ten", name: "Ten homes", yearly: 99, currency: "USD", stripePriceEnv: "STRIPE_PRICE_TEN", limits: { homes: 10, members: 5, storageMb: 4000 } },
    { id: "forty", name: "Forty homes", yearly: 249, currency: "USD", stripePriceEnv: "STRIPE_PRICE_FORTY", limits: { homes: 40, members: 15, storageMb: 16000 } },
  ] as Plan[],
  uploads: {
    maxMb: 10,
    /** Checked against the bytes of the file, not its name. */
    types: ["image/png", "image/jpeg"],
  },
};
