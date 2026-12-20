import type { ParticipationIntent } from '../events/eventTypes'
import type { UserProfile } from '../profile/profileSchema'
import type {
  DiscoverableAttendee,
  RecommendedAttendee,
  ScoringBreakdown,
} from './discoveryTypes'

export interface ScoringWeights {
  purpose: number
  interest: number
  skill: number
  language: number
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  purpose: 0.35,
  interest: 0.30,
  skill: 0.20,
  language: 0.15,
}

export interface CompatibilityInput {
  currentUser: Pick<UserProfile, 'skills' | 'interests' | 'languages' | 'organization'>
  currentIntent: ParticipationIntent | null
  candidate: DiscoverableAttendee
}

function normalizeList(items: string[]): string[] {
  return Array.from(new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean)))
}

function findSharedOriginal(source: string[], target: string[]): string[] {
  const targetSet = new Set(normalizeList(target))
  return source.filter((item) => targetSet.has(item.trim().toLowerCase()))
}

function findComplementaryOriginal(candidateSkills: string[], userSkills: string[]): string[] {
  const userSet = new Set(normalizeList(userSkills))
  return candidateSkills.filter((skill) => !userSet.has(skill.trim().toLowerCase()))
}

/**
 * Normalizes overlap between two string lists onto a 0–100 scale.
 */
function computeOverlapScore(listA: string[], listB: string[]): number {
  const a = normalizeList(listA)
  const b = normalizeList(listB)
  if (a.length === 0 || b.length === 0) return 0

  const setB = new Set(b)
  const intersectionCount = a.filter((item) => setB.has(item)).length
  const unionCount = new Set([...a, ...b]).size
  if (unionCount === 0) return 0

  // Blend Jaccard similarity with direct coverage so small focused lists still score fairly
  const jaccard = intersectionCount / unionCount
  const coverage = intersectionCount / Math.min(a.length, b.length)
  return Math.round(Math.min(100, (jaccard * 0.5 + coverage * 0.5) * 100))
}

const COLLABORATIVE_INTENTS = new Set<ParticipationIntent>([
  'Finding project collaborators',
  'Competition/team participation',
])

const COMPATIBLE_INTENT_PAIRS: Record<string, string[]> = {
  Learning: ['Learning', 'Networking'],
  Networking: ['Networking', 'Learning', 'Finding project collaborators', 'Social attendance'],
  'Finding project collaborators': [
    'Finding project collaborators',
    'Competition/team participation',
    'Networking',
  ],
  'Competition/team participation': [
    'Competition/team participation',
    'Finding project collaborators',
  ],
  'Social attendance': ['Social attendance', 'Networking'],
  'Independent attendance': ['Independent attendance'],
}

function computePurposeScore(
  intentA: ParticipationIntent | null,
  intentB: ParticipationIntent | null,
  mode: 'connection' | 'team',
): number {
  if (!intentA || !intentB) return 40

  if (intentA === intentB) {
    if (mode === 'team' && intentA === 'Independent attendance') {
      return 15
    }
    return 100
  }

  if (mode === 'team') {
    if (COLLABORATIVE_INTENTS.has(intentA) && COLLABORATIVE_INTENTS.has(intentB)) {
      return 90
    }
    if (COLLABORATIVE_INTENTS.has(intentB)) {
      return 65
    }
    return 25
  }

  const compatibleList = COMPATIBLE_INTENT_PAIRS[intentA] ?? []
  return compatibleList.includes(intentB) ? 70 : 30
}

function applyWeightedFormula(
  purposeCompatibility: number,
  interestCompatibility: number,
  skillCompatibility: number,
  languageCompatibility: number,
  weights: ScoringWeights,
): ScoringBreakdown {
  const totalScore = Math.round(
    weights.purpose * purposeCompatibility +
      weights.interest * interestCompatibility +
      weights.skill * skillCompatibility +
      weights.language * languageCompatibility,
  )

  return {
    purposeCompatibility,
    interestCompatibility,
    skillCompatibility,
    languageCompatibility,
    totalScore: Math.max(0, Math.min(100, totalScore)),
  }
}

/**
 * Connection compatibility:
 * Prioritises similarity in event purpose, shared interests, and shared languages,
 * with supporting credit for overlapping skills.
 */
export function calculateConnectionCompatibility(
  input: CompatibilityInput,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): RecommendedAttendee {
  const { currentUser, currentIntent, candidate } = input

  const purposeCompatibility = computePurposeScore(
    currentIntent,
    candidate.participation_intent,
    'connection',
  )
  const interestCompatibility = computeOverlapScore(currentUser.interests, candidate.interests)
  const skillCompatibility = computeOverlapScore(currentUser.skills, candidate.skills)
  const languageCompatibility = computeOverlapScore(currentUser.languages, candidate.languages)

  const breakdown = applyWeightedFormula(
    purposeCompatibility,
    interestCompatibility,
    skillCompatibility,
    languageCompatibility,
    weights,
  )

  const sharedInterests = findSharedOriginal(currentUser.interests, candidate.interests)
  const sharedSkills = findSharedOriginal(currentUser.skills, candidate.skills)
  const sharedLanguages = findSharedOriginal(currentUser.languages, candidate.languages)
  const sharedPurpose =
    currentIntent && candidate.participation_intent === currentIntent ? currentIntent : null

  const explanations: string[] = []
  if (sharedPurpose) {
    explanations.push('Same event goal')
  } else if (purposeCompatibility >= 70 && candidate.participation_intent) {
    explanations.push('Compatible event goal')
  }

  if (sharedInterests.length > 0) {
    explanations.push(
      `${sharedInterests.length} shared ${sharedInterests.length === 1 ? 'interest' : 'interests'}`,
    )
  }

  if (sharedSkills.length > 0) {
    explanations.push('Compatible technical skills')
  }

  if (sharedLanguages.length > 0) {
    explanations.push(`Shared language: ${sharedLanguages[0]}`)
  }

  if (explanations.length === 0) {
    explanations.push('Opted in for event networking')
  }

  return {
    attendee: candidate,
    mode: 'connection',
    score: breakdown.totalScore,
    breakdown,
    explanations,
    sharedInterests,
    highlightedSkills: sharedSkills,
    sharedPurpose,
  }
}

/**
 * Project group / team compatibility:
 * Prioritises complementary skills and compatible collaboration goals.
 * Avoids recommending people with identical skill sets merely because profiles look similar.
 */
export function calculateTeamCompatibility(
  input: CompatibilityInput,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): RecommendedAttendee {
  const { currentUser, currentIntent, candidate } = input

  const purposeCompatibility = computePurposeScore(
    currentIntent,
    candidate.participation_intent,
    'team',
  )
  const interestCompatibility = computeOverlapScore(currentUser.interests, candidate.interests)
  const languageCompatibility = computeOverlapScore(currentUser.languages, candidate.languages)

  const complementarySkills = findComplementaryOriginal(candidate.skills, currentUser.skills)
  const sharedSkills = findSharedOriginal(currentUser.skills, candidate.skills)

  let skillCompatibility = 0
  if (candidate.skills.length > 0) {
    const complementaryRatio = complementarySkills.length / candidate.skills.length
    const hasSomeCommonGround = sharedSkills.length > 0 ? 15 : 0
    // Reward complementary skills strongly; penalize 100% identical skill clones
    skillCompatibility = Math.round(Math.min(100, complementaryRatio * 85 + hasSomeCommonGround))
  }

  const breakdown = applyWeightedFormula(
    purposeCompatibility,
    interestCompatibility,
    skillCompatibility,
    languageCompatibility,
    weights,
  )

  const sharedInterests = findSharedOriginal(currentUser.interests, candidate.interests)
  const sharedLanguages = findSharedOriginal(currentUser.languages, candidate.languages)
  const sharedPurpose =
    currentIntent && candidate.participation_intent === currentIntent ? currentIntent : null

  const explanations: string[] = []
  if (complementarySkills.length > 0) {
    explanations.push('Complementary skills for teams')
  }
  if (sharedPurpose) {
    explanations.push('Same event goal')
  } else if (
    candidate.participation_intent &&
    COLLABORATIVE_INTENTS.has(candidate.participation_intent)
  ) {
    explanations.push('Open to team collaboration')
  }
  if (sharedInterests.length > 0) {
    explanations.push(
      `${sharedInterests.length} shared ${sharedInterests.length === 1 ? 'interest' : 'interests'}`,
    )
  }
  if (sharedLanguages.length > 0) {
    explanations.push(`Shared language: ${sharedLanguages[0]}`)
  }

  if (explanations.length === 0) {
    explanations.push('Open to group invitations')
  }

  return {
    attendee: candidate,
    mode: 'team',
    score: breakdown.totalScore,
    breakdown,
    explanations,
    sharedInterests,
    highlightedSkills:
      complementarySkills.length > 0 ? complementarySkills : candidate.skills.slice(0, 4),
    sharedPurpose,
  }
}
