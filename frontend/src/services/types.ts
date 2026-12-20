// Shapes from docs/openapi.yaml. Keep in sync with the backend contract.

export interface Interest {
  id: string
  slug: string
  name: string
}

/** UserSummary in the OpenAPI spec. */
export interface User {
  id: string
  email: string
  displayName: string
}

export interface Me extends User {
  notificationsPaused: boolean
  interests: Interest[]
}

export interface AuthResponse {
  token: string
  user: User
}

export interface ApiErrorBody {
  error: { code: string; message: string }
}
