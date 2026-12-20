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
    greeting: (firstName: string) => `Hi, ${firstName} 👋`,
    viewLabel: 'View',
    list: 'List',
    map: 'Map',
    mapComingSoon: 'Map coming soon',
    filterLabel: 'Filter by interest',
    all: 'All',
    emptyText: 'Nothing nearby yet.',
    emptyCta: 'Start one?',
    join: 'I’m in',
    joined: 'You’re in ✓',
    spots: (filled: number, max: number) => `${filled} of ${max} spots filled`,
    endsIn: (minutes: number) => {
      if (minutes < 1) return 'Ending now'
      const h = Math.floor(minutes / 60)
      const m = minutes % 60
      if (h === 0) return `Ends in ${m} min`
      return m === 0 ? `Ends in ${h} h` : `Ends in ${h} h ${m} min`
    },
    post: '+ Post',
    postLabel: 'Post a hangout',
  },

  bell: {
    label: (unread: number) => (unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'),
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
    RATE_LIMITED: 'Too many tries. Please wait a moment and try again.',
    NETWORK_ERROR: 'Can’t reach the server. Check your connection and try again.',
    VALIDATION_ERROR: 'Some details aren’t valid. Please check and try again.',
    INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
    fallback: 'Something went wrong. Please try again.',
  } as Record<string, string> & { fallback: string },
}
