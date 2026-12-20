export type RequestStatus = 'idle' | 'loading' | 'success' | 'error'

export type VerificationStatus = 'unverified' | 'self_reported' | 'verified'

export interface ApiError {
  message: string
  code?: string
  status?: number
}
