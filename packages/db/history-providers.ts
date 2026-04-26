export const historyProviderOptions = [
  { id: "carfax", label: "CARFAX" },
  { id: "autocheck", label: "AutoCheck" },
  { id: "nicb", label: "NICB VINCheck" },
  { id: "epicvin", label: "EpicVIN" },
  { id: "other", label: "Other" },
] as const;

export type HistoryProviderId = (typeof historyProviderOptions)[number]["id"];

export const historyProviderIds = historyProviderOptions.map((option) => option.id) as [
  HistoryProviderId,
  ...HistoryProviderId[],
];

export function getHistoryProviderLabel(providerId: string | null | undefined) {
  return historyProviderOptions.find((option) => option.id === providerId)?.label ?? "Vehicle History Report";
}
