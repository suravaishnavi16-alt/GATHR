import { describe, expect, it } from 'vitest'
import {
  calculateConnectionCompatibility,
  calculateTeamCompatibility,
} from './matchingEngine'
import type { DiscoverableAttendee } from './discoveryTypes'

const baseUser = {
  skills: ['React', 'TypeScript'],
  interests: ['Civic Tech', 'Design Systems', 'Open Source'],
  languages: ['English', 'Hindi'],
  organization: 'IIIT Hyderabad',
}

const cloneCandidate: DiscoverableAttendee = {
  user_id: 'user-clone',
  display_name: 'Clone User',
  avatar_url: null,
  organization: 'IIIT Hyderabad',
  bio: 'Frontend dev',
  skills: ['React', 'TypeScript'],
  interests: ['Civic Tech', 'Design Systems'],
  languages: ['English'],
  participation_intent: 'Finding project collaborators',
  allow_connection_requests: true,
  allow_group_requests: true,
}

const complementaryCandidate: DiscoverableAttendee = {
  user_id: 'user-comp',
  display_name: 'Complementary Builder',
  avatar_url: null,
  organization: 'IIIT Hyderabad',
  bio: 'Backend and ML engineer',
  skills: ['Python', 'PostgreSQL', 'ML'],
  interests: ['Civic Tech', 'Design Systems'],
  languages: ['English'],
  participation_intent: 'Finding project collaborators',
  allow_connection_requests: true,
  allow_group_requests: true,
}

describe('GATHR matchingEngine', () => {
  it('calculates deterministic connection compatibility with accurate explanations', () => {
    const result = calculateConnectionCompatibility({
      currentUser: baseUser,
      currentIntent: 'Finding project collaborators',
      candidate: cloneCandidate,
    })

    expect(result.score).toBeGreaterThanOrEqual(70)
    expect(result.score).toBeLessThanOrEqual(100)
    expect(result.explanations).toContain('Same event goal')
    expect(result.explanations).toContain('2 shared interests')
    expect(result.sharedInterests).toEqual(['Civic Tech', 'Design Systems'])
  })

  it('prefers complementary skills over identical-skill clones in team mode', () => {
    const cloneTeamScore = calculateTeamCompatibility({
      currentUser: baseUser,
      currentIntent: 'Finding project collaborators',
      candidate: cloneCandidate,
    })

    const complementaryTeamScore = calculateTeamCompatibility({
      currentUser: baseUser,
      currentIntent: 'Finding project collaborators',
      candidate: complementaryCandidate,
    })

    expect(complementaryTeamScore.score).toBeGreaterThan(cloneTeamScore.score)
    expect(complementaryTeamScore.explanations).toContain('Complementary skills for teams')
    expect(complementaryTeamScore.highlightedSkills).toEqual(['Python', 'PostgreSQL', 'ML'])
  })

  it('returns bounded 0-100 scores even when candidate lists are empty', () => {
    const emptyCandidate: DiscoverableAttendee = {
      ...cloneCandidate,
      skills: [],
      interests: [],
      languages: [],
      participation_intent: null,
    }

    const result = calculateConnectionCompatibility({
      currentUser: baseUser,
      currentIntent: null,
      candidate: emptyCandidate,
    })

    expect(result.score).toBeGreaterThanOrEqual(0)
    expect(result.score).toBeLessThanOrEqual(100)
  })
})
