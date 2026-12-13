/**
 * Every event category, in display order: the one list the frontend uses (form, tiles, footer, URL
 * parsing). Mirrors CATEGORIES in backend/src/events/event.types.ts. Kept out of api/ so tests that
 * mock the API still get the real list.
 */
export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const
export type Category = (typeof CATEGORIES)[number]
