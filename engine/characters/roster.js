export const CHARACTER_ROSTER = {
  narrator: {
    id: 'narrator',
    label: 'Narrator',
    shirtColor: '#2563EB',
    accentColor: '#FACC15',
    accessory: 'tie',
    scale: 1.0,
  },
  detective: {
    id: 'detective',
    label: 'Detective',
    shirtColor: '#78350F',
    accentColor: '#D97706',
    accessory: 'hat',
    scale: 1.02,
  },
  scientist: {
    id: 'scientist',
    label: 'Scientist',
    shirtColor: '#E2E8F0',
    accentColor: '#0EA5E9',
    accessory: 'glasses',
    scale: 1.0,
  },
  tycoon: {
    id: 'tycoon',
    label: 'Tycoon',
    shirtColor: '#1E293B',
    accentColor: '#EAB308',
    accessory: 'tophat',
    scale: 1.08,
  },
  worker: {
    id: 'worker',
    label: 'Worker',
    shirtColor: '#EA580C',
    accentColor: '#FDE047',
    accessory: 'cap',
    scale: 0.98,
  },
  historian: {
    id: 'historian',
    label: 'Historian',
    shirtColor: '#065F46',
    accentColor: '#F59E0B',
    accessory: 'glasses',
    scale: 1.0,
  },
  kid: {
    id: 'kid',
    label: 'Kid',
    shirtColor: '#DC2626',
    accentColor: '#FFFFFF',
    accessory: 'cap',
    scale: 0.82,
  },
  guard: {
    id: 'guard',
    label: 'Guard',
    shirtColor: '#1D4ED8',
    accentColor: '#93C5FD',
    accessory: 'badge',
    scale: 1.06,
  },
};

export function getCharacterSpec(id) {
  return CHARACTER_ROSTER[id] || CHARACTER_ROSTER.narrator;
}
