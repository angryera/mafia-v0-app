export interface BookmakerEventStatus {
  status: number | bigint;
  closeTime: number | bigint;
}

/** The contract directory count can include events whose betting window has ended. */
export function countBettableEvents(events: readonly BookmakerEventStatus[], nowSeconds: number): number {
  return events.filter((event) => Number(event.status) === 0 && Number(event.closeTime) > nowSeconds).length;
}
