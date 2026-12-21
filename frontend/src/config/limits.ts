/** Every limit the UI enforces. Screens read from here and never hardcode numbers. */
export const limits = {
  groupSize: { min: 2, max: 6, default: 4 },
  aboutMeMax: 150,
  hangoutDescriptionMax: 100,
  hangoutTitleMax: 40,
  // Same as the backend's validation for POST /reports
  reportReason: { min: 5, max: 500 },
  /** "How long" choices; the first is preselected */
  hangoutDurationsHours: [1, 2, 3],
  /** How many places the search box suggests at once */
  placeSuggestions: 4,
  minInterests: 3,
  /** How many hangouts "Recent hangouts" shows on the profile */
  recentHangouts: 5,
  // Same as the backend's validation (src/services/chat.ts)
  chatMessageMax: 1000,
  // Same as the backend's validation (src/routes/auth.ts, src/routes/me.ts)
  passwordMin: 8,
  passwordMax: 72,
  displayNameMax: 50,
  emailMax: 254,
  maxInterests: 20,
  // Sign-up fields that only live in the browser for now
  professionMax: 60,
  areaMax: 100,
  addressMax: 200,
  businessDescriptionMax: 300,
  dealTitleMax: 60,
  dealDescriptionMax: 150,
  /** Largest photo or logo a user may pick, before it is shrunk */
  imageMaxBytes: 5 * 1024 * 1024,
  /** Photos and logos are shrunk to fit this many pixels on the longest side */
  imageSize: 256,
  imageTypes: ['image/jpeg', 'image/png', 'image/webp'],
  /** Coordinates are rounded to this many decimals (2 = about 1 km) */
  coordDecimals: 2,
  /** A deal shows "Ends soon" when it expires within this many hours */
  dealEndsSoonHours: 2,
  /** How often the notification bell polls /notifications/unread-count */
  unreadPollMs: 20_000,
} as const
