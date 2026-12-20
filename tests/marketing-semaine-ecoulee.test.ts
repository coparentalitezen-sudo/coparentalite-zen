import { describe, it, expect } from 'vitest';
import { semaineEcoulee, envoisSemaine } from '../src/lib/marketing/semaine-ecoulee';

describe('bilan de la semaine terminée', () => {
  it('le lundi analyse les sept jours précédents', () => {
    expect(semaineEcoulee(new Date('2026-12-21T06:00:00Z'))).toEqual({ debut: '2026-12-14', fin: '2026-12-21', semaine: '2026s51' });
  });
  it('respecte le changement d’année ISO et minuit à Paris', () => {
    expect(semaineEcoulee(new Date('2027-01-03T23:30:00Z'))).toEqual({ debut: '2026-12-28', fin: '2027-01-04', semaine: '2026s53' });
  });
  it('compte réserve et stories, ignore les échecs et les reprises', () => {
    const ligne = { jour: '2026-12-20', source: 'quotidien', tache: 'publier-planifie', publie: true,
      rapport: { rapports: [{ plateforme: 'instagram', publie: true, reference: '123' }, { plateforme: 'facebook', publie: true, reference: '2026s51-reel-1' }] } };
    expect(envoisSemaine([ligne, ligne, { ...ligne, tache: 'story', source: 'instagram' },
      { ...ligne, tache: 'youtube', publie: false }])).toEqual({ instagram: 1, facebook: 1, storiesInstagram: 1, storiesFacebook: 0, youtube: 0, references: ['2026s51-reel-1'] });
  });
});

import { dansRelance2027, lienRelanceFacebook } from '../src/lib/marketing/campagne-2027';
it('attribue la campagne Facebook sans changer les dates hors campagne', () => {
  expect(dansRelance2027('2026-12-24')).toBe(false);
  expect(dansRelance2027('2026-12-25')).toBe(true);
  expect(dansRelance2027('2027-01-23')).toBe(true);
  expect(dansRelance2027('2027-01-24')).toBe(false);
  const lien = new URL(lienRelanceFacebook('2026-12-25', 'https://www.coparentalitezen.fr'));
  expect(lien.searchParams.get('utm_source')).toBe('facebook');
  expect(lien.searchParams.get('utm_campaign')).toBe('garde-2027');
  expect(lien.pathname).toBe('/calendrier-garde-alternee');
});
