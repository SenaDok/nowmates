import { limits } from './limits'

/** All user-facing text. Screens show text from here, so wording can change in one place. */
export const copy = {
  appName: 'NowMates',
  motto: 'Together against loneliness.',

  nav: {
    skipToContent: 'Skip to content',
    logIn: 'Log in',
    logOut: 'Log out',
    home: 'NowMates home',
    mainLabel: 'Main',
    tabs: { feed: 'Feed', deals: 'Deals', post: 'Post', profile: 'Profile' },
    settings: 'Settings',
    businessTabs: { home: 'Home', deal: 'Post a deal', settings: 'Settings' },
  },

  /** Labels for the two account types, shared by Landing and the sign-up switch. */
  accountTypes: {
    person: { icon: '🙂', label: 'I’m a user' },
    business: { icon: '🏪', label: 'I’m a business' },
  },

  landing: {
    logoEmoji: '🤝',
    loginCta: 'Already have an account? Log in',
    eyebrow: 'Small meetups, right now',
    headline: 'Find someone to hang out with today.',
    subline:
      'Coffee, a walk, a game. NowMates turns “I’m bored” into a small, friendly meetup nearby, with people who like the same things.',
    primaryCta: 'Create an account',
    secondaryCta: 'I already have an account',
    howTitle: 'How it works',
    steps: [
      { title: 'Pick what you enjoy', text: 'Choose a few interests, like coffee, food, sports or games.' },
      { title: 'See who’s up for something', text: 'Join a hangout nearby, or post your own in a few taps.' },
      {
        title: 'Meet in a small group',
        text: `${limits.groupSize.min} to ${limits.groupSize.max} people, in a public place, for an hour or two.`,
      },
    ],
    trustTitle: 'Made to feel safe and easy',
    trust: [
      {
        icon: '🌱',
        title: 'Made for shy people too',
        text: 'Small groups and an ice-breaker question in every chat. No pressure to talk first.',
      },
      { icon: '☕', title: 'Always in public places', text: 'Cafés, parks and other open spots. Never at someone’s home.' },
      { icon: '🤝', title: 'Not a dating app', text: 'Just company and new friends. You can block or report anyone.' },
    ],
    businessTitle: 'Own a café or venue?',
    businessText: 'Put your place on the map and welcome small groups.',
    businessCta: 'List your place',
  },

  login: {
    title: 'Welcome back',
    subtitle: 'Log in to see what’s happening nearby.',
    email: 'Email',
    password: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    submit: 'Log in',
    submitting: 'Logging in…',
    noAccount: 'New to NowMates?',
    signUpLink: 'Create an account',
    sessionExpired: 'Your session ended. Please log in again.',
    errors: {
      emailRequired: 'Enter your email address.',
      emailInvalid: 'This doesn’t look like an email address.',
      passwordRequired: 'Enter your password.',
    },
  },

  signup: {
    title: 'Create your account',
    switchLabel: 'Account type',
    progress: (step: number, total: number) => `Step ${step} of ${total}`,
    next: 'Next',
    back: 'Back',
    submit: 'Create account',
    submitting: 'Creating your account…',
    showPassword: 'Show password',
    hidePassword: 'Hide password',

    fields: {
      name: 'Name',
      businessName: 'Business name',
      email: 'Email',
      password: 'Password',
      gender: 'Gender',
      genderOptions: { male: 'Male', female: 'Female', other: 'Other' },
      profession: 'Profession',
      aboutMe: 'About me',
      picture: 'Picture',
      uploadPhoto: 'Upload a photo',
      changePhoto: 'Change photo',
      removePhoto: 'Remove',
      orPickAvatar: 'Or pick an avatar',
      avatarLabel: (n: number) => `Avatar ${n}`,
      interests: 'Interests',
      interestsHint: (min: number) => `Choose at least ${min}.`,
      interestsLoadError: 'Couldn’t load the interests.',
      area: 'Approximate area',
      areaPlaceholder: 'District or city',
      useLocation: 'Use my location',
      locating: 'Finding your location…',
      locationSaved: 'Rough location saved',
      clearLocation: 'Remove',
      areaWhy: 'We only keep a rough location (about 1 km) to show hangouts near you. Nobody else sees it.',
      category: 'Category',
      categoryPlaceholder: 'Choose a category',
      address: 'Full address',
      description: 'Description',
      logo: 'Logo',
      uploadLogo: 'Upload a logo',
      changeLogo: 'Change logo',
    },

    errors: {
      nameRequired: 'Enter your name.',
      businessNameRequired: 'Enter your business name.',
      tooLong: (max: number) => `Use at most ${max} characters.`,
      emailRequired: 'Enter your email address.',
      emailInvalid: 'This doesn’t look like an email address.',
      passwordTooShort: (min: number) => `Use at least ${min} characters.`,
      genderRequired: 'Choose an option.',
      interestsTooFew: (min: number) => `Choose at least ${min} interests.`,
      interestsTooMany: (max: number) => `Choose at most ${max} interests.`,
      areaRequired: 'Enter your district or city, or use your location.',
      categoryRequired: 'Choose a category.',
      addressRequired: 'Enter the full address.',
      imageType: 'Use a JPG, PNG or WebP image.',
      imageSize: (mb: number) => `The image must be smaller than ${mb} MB.`,
      imageRead: 'This image couldn’t be read. Try another one.',
      locationDenied: 'Location access was blocked. You can type your area instead.',
      locationUnavailable: 'Your location isn’t available right now. You can type your area instead.',
    },
  },

  optional: '(optional)',

  home: {
    greeting: (period: 'morning' | 'afternoon' | 'evening', firstName: string) =>
      `Good ${period}, ${firstName} 👋`,
    title: 'What’s happening',
    titleAccent: 'now?',
    matching: (active: number) => `Matching your interests · ${active} active`,
    emptyText: 'Nothing nearby yet.',
    emptyCta: 'Start one?',
    join: 'I’m in!',
    joined: 'You’re in ✓',
    peopleIn: (n: number) => `✓ ${n} ${n === 1 ? 'person' : 'people'} in`,
    timeLeft: (minutes: number) => {
      if (minutes < 1) return '⏱ Ending now'
      const h = Math.floor(minutes / 60)
      const m = minutes % 60
      if (h === 0) return `⏱ ${m}m left`
      return m === 0 ? `⏱ ${h}h left` : `⏱ ${h}h ${m}m left`
    },
    postLabel: 'Post a hangout',
  },

  post: {
    title: 'Post a hangout',
    what: 'What do you want to do?',
    category: 'Category',
    place: 'Place',
    placeSearch: 'Search for a place',
    placeNote: 'Meet in public places.',
    noPlace: 'No matching place.',
    mapLabel: 'Map of places',
    partner: 'Partner',
    choosePlace: 'Choose this place',
    placeTypes: {
      cafe: 'Café',
      bistro: 'Bistro',
      bakery: 'Bakery',
      iceCream: 'Ice cream café',
      restaurant: 'Restaurant',
      snackBar: 'Snack bar',
      boardGameCafe: 'Board game café',
      library: 'Library',
      cinema: 'Cinema',
      park: 'Park',
      path: 'Walking path',
      sportsGround: 'Sports ground',
      pool: 'Outdoor pool',
      meadow: 'Meadow',
    },
    duration: 'How long',
    hours: (n: number) => `${n} h`,
    groupSize: 'Group size',
    description: 'Description',
    submit: 'Post',
    errors: {
      titleRequired: 'Enter a short title.',
      categoryRequired: 'Choose a category.',
      placeRequired: 'Choose a place from the list.',
    },
  },

  detail: {
    back: 'Back',
    more: 'More options',
    whosIn: 'Who’s in',
    spots: (filled: number, max: number) => `${filled} of ${max} spots filled`,
    join: 'I’m in',
    full: 'Full',
    openChat: 'Open chat',
    about: 'About',
    notNow: 'Not right now',
    leave: 'Leave',
    report: 'Report',
    reportLabel: 'What’s wrong?',
    send: 'Send',
    reportSent: 'Thanks, your report was sent.',
    blockHost: 'Block host',
    blockConfirm: (name: string) => `Block ${name}?`,
    block: 'Block',
    cancel: 'Cancel',
  },

  chat: {
    back: 'Back',
    subtitle: (people: number, minutes: number) => {
      const h = Math.floor(minutes / 60)
      const m = minutes % 60
      const left = h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`
      return `${people} ${people === 1 ? 'person' : 'people'} · expires in ${left}`
    },
    expiryNote: '🗑 This chat disappears when the hangout expires',
    iceBreaker: (category: string) => `Ice breaker · ${category} hangout`,
    sendQuestion: 'Send this question',
    placeholder: 'Say something...',
    message: 'Message',
    send: 'Send',
    messages: 'Messages',
  },

  bell: {
    label: (unread: number) => (unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'),
  },

  notifications: {
    title: 'Notifications',
    back: 'Back',
    empty: 'No notifications yet.',
    ended: (title: string) => `Your ${title} hangout just ended`,
    endedText: 'Did you show up? Rate the spot 👇',
    newHangout: 'New hangout matching your interests!',
    newHangoutText: (host: string, title: string, people: number) => `${host} posted “${title}” · ${people} in`,
    joined: 'Someone joined your hangout',
    joinedText: (title: string, people: number) => `“${title}” · ${people} in`,
    cancelled: 'Hangout cancelled',
    cancelledText: (title: string) => `“${title}” was cancelled`,
  },

  timeAgo: {
    now: 'Just now',
    minutes: (n: number) => `${n}m ago`,
    hours: (n: number) => `${n}h ago`,
    yesterday: 'Yesterday',
  },

  feedback: {
    title: 'How did it go?',
    done: (title: string) => `${title} is done!`,
    wasThere: '✓ Yes, I was there!',
    spot: (place: string) => `How was ${place}?`,
    noise: { QUIET: '🤫 Quiet', AVERAGE: '😐 Average', TOO_LOUD: '📢 Too loud' },
    finish: 'Done',
  },

  chatBubble: {
    badge: (joined: number) => `${joined} joined!`,
    label: (joined: number) => (joined > 0 ? `Open chat, ${joined} joined` : 'Open chat'),
  },

  deals: {
    title: 'Local Deals 🏷️',
    badge: '👑 Premium',
    lockedTitle: 'Unlock local deals',
    lockedText: 'Premium members get exclusive discounts from local cafés and businesses in Pfarrkirchen.',
    upgrade: 'Upgrade to Premium 👑',
    active: (n: number) => `${n} active ${n === 1 ? 'deal' : 'deals'} near you`,
    status: { active: 'Active', endsSoon: 'Ends soon' },
    validUntil: (time: string) => `⏱ Valid until ${time} today`,
    validUntilOn: (date: string) => `⏱ Valid until ${date}`,
  },

  business: {
    back: 'Back',
    badge: { free: 'Free', partner: '⭐ Partner' },
    dealsTitle: 'Your deals',
    noDeals: 'No deals yet',
    status: { active: 'Active', endsSoon: 'Ends soon', ended: 'Ended' },
    validUntil: (date: string) => `⏱ Until ${date}`,
    postDeal: '+ Post a deal',
    becomePartnerTitle: 'Become a Partner to post deals',
    subscribe: (price: string) => `Subscribe ${price}`,
    partner: {
      title: 'Become a Partner ⭐',
      perMonth: '/ month',
      perks: ['A bigger pin on the map', 'You can post deals'],
    },
    deal: {
      title: 'Post a deal',
      info: '🏷️ Deals are shown to Premium users in the Deals tab',
      dealTitle: 'Deal title',
      description: 'Description',
      validUntil: 'Valid until',
      expiry: '⏱ The deal ends at the end of this day, so there are no outdated offers',
      submit: 'Post deal 🚀',
      errors: {
        titleRequired: 'Enter a title.',
        descriptionRequired: 'Enter a short description.',
        dateRequired: 'Choose the last day of the deal.',
        datePast: 'Choose today or a later day.',
      },
    },
    settings: {
      title: 'Settings',
      details: 'Your business',
      name: 'Business name',
      category: 'Category',
      categoryPlaceholder: 'Choose a category',
      address: 'Full address',
      description: 'Description',
      save: 'Save changes',
      saved: 'Saved ✓',
      subscription: 'Subscription',
      unsubscribe: 'Unsubscribe',
      errors: {
        nameRequired: 'Enter your business name.',
        categoryRequired: 'Choose a category.',
        addressRequired: 'Enter the full address.',
      },
    },
  },


  premium: {
    back: 'Back',
    title: 'Go Premium 👑',
    subtitle: 'Unlock deals from local businesses and support the app',
    plan: (name: string) => `${name} ·`,
    perMonth: '/ month',
    features: [
      'Exclusive deals from local cafés & businesses',
      'Priority matching — your post shown first',
      'Premium badge on your profile',
      'Cancel anytime',
    ],
    subscribe: (price: string) => `Subscribe ${price}`,
  },

  profile: {
    settings: 'Settings',
    premiumBadge: '👑 Premium',
    stats: { joined: 'Joined', posted: 'Posted' },
    interests: 'My interests',
    edit: '✏️ Edit',
    recent: 'Recent hangouts',
    none: 'No hangouts yet',
    loadError: 'Couldn’t load your hangouts.',
  },

  settings: {
    title: 'Settings',
    back: 'Back',
    account: 'Account',
    editInterests: 'Edit interests',
    appearance: 'Appearance',
    themes: { light: 'Light', dark: 'Dark', system: 'System' },
    pause: 'Pause notifications',
    upgrade: (price: string) => `Upgrade to Premium ${price}`,
    unsubscribe: 'Unsubscribe',
    safety: 'Safety',
    report: 'Report a user',
    block: 'Block a user',
    support: 'Support',
    help: 'Help & FAQ',
    privacy: 'Privacy policy',
    danger: 'Danger zone',
    logOut: 'Log out',
    deleteAccount: 'Delete account',
    deleteTitle: 'Delete your account?',
    deleteText: 'This removes your hangouts, messages and settings for good. Enter your password to confirm.',
    password: 'Password',
    deleteConfirm: 'Yes, delete my account',
    cancel: 'Cancel',
  },

  interestsPage: {
    title: 'My interests',
    save: 'Save',
    needMore: (n: number) => `Pick at least ${n} interests.`,
  },

  report: {
    title: 'Report a user',
    back: 'Back',
    note: '🔒 Reports are private. We review every report.',
    who: 'Who do you want to report?',
    whoPlaceholder: 'Choose a person',
    noPeople: 'You can report people from your active hangouts.',
    reason: 'Reason',
    reasons: [
      { value: 'NO_SHOW', label: 'Didn’t show up repeatedly' },
      { value: 'INAPPROPRIATE', label: 'Inappropriate behaviour' },
      { value: 'FAKE_PROFILE', label: 'Fake profile' },
      { value: 'HARASSMENT', label: 'Harassment' },
      { value: 'OTHER', label: 'Other' },
    ],
    details: 'Additional details',
    detailsPlaceholder: 'Tell us what happened...',
    submit: 'Submit report 🚩',
    sent: 'Thanks, your report was sent.',
  },

  blocked: {
    title: 'Blocked users',
    back: 'Back',
    unblock: 'Unblock',
    empty: 'You haven’t blocked anyone.',
    howTo: 'To block someone, open their hangout and use the ⋯ menu.',
    loadError: 'Couldn’t load your blocked users.',
  },

  help: {
    title: 'Help & FAQ',
    back: 'Back',
    items: [
      {
        q: 'What is NowMates?',
        a: 'NowMates helps you meet people for small, spontaneous hangouts like a coffee or a walk. It’s for everyone, and built with shy people in mind. It’s not a dating app.',
      },
      {
        q: 'How do hangouts work?',
        a: 'Pick a hangout that fits your interests, or post your own with a place, a time and a small group size. Tap “I’m in” to join, then use the group chat to say hi.',
      },
      {
        q: 'Is it safe?',
        a: 'Hangouts happen in public places only. Others never see your gender or location, and you can report or block anyone at any time.',
      },
      {
        q: 'How do I report or block someone?',
        a: 'Open their hangout and use the ⋯ menu to report or block. You can also report from Settings, and unblock people there too.',
      },
      {
        q: 'How does Premium work?',
        a: 'Premium unlocks local deals from cafés and businesses. In this prototype there are no real payments: subscribing just switches your account to Premium.',
      },
    ],
  },

  privacy: {
    title: 'Privacy policy',
    back: 'Back',
    text: 'NowMates is a prototype built for a university course. A full privacy policy will be added before launch.',
  },

  notFound: {
    title: 'Page not found',
    text: 'This page doesn’t exist, or it has moved.',
    back: 'Go to the start',
  },

  common: {
    loading: 'Loading…',
    retry: 'Try again',
    offlineTitle: 'Can’t reach NowMates',
    offlineText: 'Check your connection and try again.',
  },

  /** Readable messages for API error codes (see docs/openapi.yaml). */
  apiErrors: {
    INVALID_CREDENTIALS: 'Email or password is incorrect.',
    EMAIL_TAKEN: 'An account with this email already exists.',
    HANGOUT_FULL: 'Sorry, this hangout just filled up.',
    NOT_ACTIVE: 'This hangout has ended.',
    ALREADY_REPORTED: 'You already reported this.',
    TOO_MANY_HANGOUTS: 'You have too many active hangouts. Wait until one ends.',
    RATE_LIMITED: 'Too many tries. Please wait a moment and try again.',
    NETWORK_ERROR: 'Can’t reach the server. Check your connection and try again.',
    VALIDATION_ERROR: 'Some details aren’t valid. Please check and try again.',
    INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
    INVALID_PASSWORD: 'That password isn’t right.',
    fallback: 'Something went wrong. Please try again.',
  } as Record<string, string> & { fallback: string },
}
