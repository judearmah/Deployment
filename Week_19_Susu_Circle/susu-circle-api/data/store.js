import bcrypt from 'bcryptjs'

const DEMO_PASSWORD_HASH = bcrypt.hashSync('password123', 10)

const INITIAL_USERS = [
  {
    id: 1,
    name: 'Ama Mensah',
    email: 'ama@susu.test',
    passwordHash: DEMO_PASSWORD_HASH,
  },
]

const INITIAL_GROUPS = [
  { id: 1, ownerId: 1, name: 'Family Circle', amount: 100, frequency: 'weekly', startDate: '2026-09-01' },
  { id: 2, ownerId: 1, name: 'Office Colleagues', amount: 500, frequency: 'monthly', startDate: '2026-10-01' },
  { id: 3, ownerId: 1, name: 'Classmates Susu', amount: 50, frequency: 'weekly', startDate: '2026-11-02' },
]

const INITIAL_MEMBERS = [
  { id: 1, groupId: 1, name: 'Ama Mensah', paid: true },
  { id: 2, groupId: 1, name: 'Kofi Boateng', paid: true },
  { id: 3, groupId: 1, name: 'Akosua Owusu', paid: false },
  { id: 4, groupId: 1, name: 'Yaw Asante', paid: true },
  { id: 5, groupId: 1, name: 'Efua Quaye', paid: false },
  { id: 6, groupId: 2, name: 'Kwame Darko', paid: true },
  { id: 7, groupId: 2, name: 'Abena Sarpong', paid: true },
  { id: 8, groupId: 2, name: 'Kojo Appiah', paid: true },
  { id: 9, groupId: 2, name: 'Adwoa Tetteh', paid: false },
  { id: 10, groupId: 3, name: 'Esi Ankrah', paid: false },
  { id: 11, groupId: 3, name: 'Nana Yeboah', paid: false },
  { id: 12, groupId: 3, name: 'Fiifi Addo', paid: true },
  { id: 13, groupId: 3, name: 'Maame Serwaa', paid: false },
  { id: 14, groupId: 3, name: 'Kweku Opoku', paid: true },
  { id: 15, groupId: 3, name: 'Selina Nartey', paid: false },
]

const INITIAL_CONTRIBUTIONS = [
  { id: 1, groupId: 1, memberId: 1, memberName: 'Ama Mensah', amount: 100, date: '2026-09-01' },
  { id: 2, groupId: 1, memberId: 2, memberName: 'Kofi Boateng', amount: 100, date: '2026-09-01' },
  { id: 3, groupId: 1, memberId: 4, memberName: 'Yaw Asante', amount: 100, date: '2026-09-01' },
  { id: 4, groupId: 2, memberId: 6, memberName: 'Kwame Darko', amount: 500, date: '2026-10-01' },
  { id: 5, groupId: 2, memberId: 7, memberName: 'Abena Sarpong', amount: 500, date: '2026-10-01' },
  { id: 6, groupId: 2, memberId: 8, memberName: 'Kojo Appiah', amount: 500, date: '2026-10-01' },
  { id: 7, groupId: 3, memberId: 12, memberName: 'Fiifi Addo', amount: 50, date: '2026-11-02' },
  { id: 8, groupId: 3, memberId: 14, memberName: 'Kweku Opoku', amount: 50, date: '2026-11-02' },
]

function cloneStarterData() {
  return {
    users: INITIAL_USERS.map((user) => ({ ...user })),
    groups: INITIAL_GROUPS.map((group) => ({ ...group })),
    members: INITIAL_MEMBERS.map((member) => ({ ...member })),
    contributions: INITIAL_CONTRIBUTIONS.map((contribution) => ({ ...contribution })),
  }
}

let nextUserId = INITIAL_USERS.length + 1
let nextGroupId = INITIAL_GROUPS.length + 1
let nextMemberId = INITIAL_MEMBERS.length + 1
let nextContributionId = INITIAL_CONTRIBUTIONS.length + 1

const initial = cloneStarterData()

/**
 * Shared in-memory store pre-populated with starter Susu Circle data.
 */
export const store = {
  users: initial.users,
  groups: initial.groups,
  members: initial.members,
  contributions: initial.contributions,
  allocateUserId: () => nextUserId++,
  allocateGroupId: () => nextGroupId++,
  allocateMemberId: () => nextMemberId++,
  allocateContributionId: () => nextContributionId++,
}

/**
 * Resets the shared store back to starter data (used between automated tests).
 */
export function resetStore() {
  const fresh = cloneStarterData()
  store.users.splice(0, store.users.length, ...fresh.users)
  store.groups.splice(0, store.groups.length, ...fresh.groups)
  store.members.splice(0, store.members.length, ...fresh.members)
  store.contributions.splice(0, store.contributions.length, ...fresh.contributions)
  nextUserId = INITIAL_USERS.length + 1
  nextGroupId = INITIAL_GROUPS.length + 1
  nextMemberId = INITIAL_MEMBERS.length + 1
  nextContributionId = INITIAL_CONTRIBUTIONS.length + 1
}
