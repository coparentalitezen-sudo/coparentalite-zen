import { construireLien } from './utm';

export const DEBUT_RELANCE = '2026-12-25';
export const FIN_RELANCE = '2027-01-23';
export function dansRelance2027(jour: string): boolean {
  return jour >= DEBUT_RELANCE && jour <= FIN_RELANCE;
}

export function lienRelanceFacebook(jour: string, base: string, chemin = '/calendrier-garde-alternee'): string {
  return construireLien(base, { source: 'facebook', campagne: 'garde-2027', contenu: `quotidien-${jour}` }, chemin);
}
