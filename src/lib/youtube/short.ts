/**
 * Contenu d'un YouTube Short : sujet du jour, planches, titre, description.
 *
 * Fonctions pures, sans réseau ni base : le même jour produit toujours le
 * même Short, ce qui rend la tâche rejouable sans risque de publier deux
 * variantes, et permet de tout vérifier par des tests.
 *
 * Le fond vient de la banque éditoriale existante (banque.ts) : quinze
 * difficultés réelles, chacune avec plusieurs accroches, trois conseils
 * applicables sans l'application et ce que l'application apporte de plus.
 * Aucune affirmation juridique n'y figure, et ce module n'en ajoute pas.
 */

import { BANQUE, NOEL, type Sujet } from '@/lib/marketing/banque';
import {
  CHEMIN_PLANNING_NOEL, DEBUT_QUOTIDIEN, DEBUT_VIDEOS, dansCampagneNoel, lienPlanningNoel, rangAccrocheNoel,
} from '@/lib/marketing/campagne-noel';
import { DEBUT_RELANCE, dansRelance2027 } from '@/lib/marketing/campagne-2027';
import { pageDeLaNiche } from '@/lib/marketing/pages-thematiques';
import { construireLien } from '@/lib/marketing/utm';
import { dureeVideo } from '@/lib/marketing/video';
import type { Planche } from '@/lib/marketing/visuel';

/** Premier jour de la rotation. Le changer décalerait tous les sujets. */
const ORIGINE = Date.UTC(2026, 9, 1);
const JOUR_MS = 86_400_000;

// 30 jours de relance, après Noël et après les rendus déjà prêts.
const ROTATION_RELANCE = ['garde-alternee', 'depenses-partagees', 'vacances-scolaires',
  'echange-enfants', 'rendez-vous-medicaux', 'ecole-activites', 'communication'] as const;

export const SITE = 'www.coparentalitezen.fr';

export interface ShortDuJour {
  jour: string;
  sujet: Sujet;
  accroche: string;
  /** Rang dans la rotation, utile au journal. */
  rang: number;
}

/** Date du jour à Paris, au format AAAA-MM-JJ : le Short « du lundi » est celui du lundi français. */
export function jourAParis(maintenant = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(maintenant);
}

/**
 * Sujet et accroche d'un jour donné.
 *
 * Les sujets défilent un par jour ; l'accroche change à chaque tour complet.
 * Avec quinze sujets et trois accroches chacun, aucun Short ne reprend la
 * même accroche avant quarante-cinq jours, et deux jours consécutifs ne
 * traitent jamais le même sujet.
 */
export function shortDuJour(jour: string): ShortDuJour {
  const rang = Math.floor((Date.parse(`${jour}T00:00:00Z`) - ORIGINE) / JOUR_MS);
  const n = ((rang % BANQUE.length) + BANQUE.length) % BANQUE.length;
  const tour = Math.floor(rang / BANQUE.length);
  // Les dates passées et leurs vidéos restent inchangées. La relance privilégie
  // les fonctionnalités concrètes, sans changer le moteur ni les contrôles de rendu.
  if (dansRelance2027(jour)) {
    const index = Math.floor((Date.parse(`${jour}T00:00:00Z`) - Date.parse(`${DEBUT_RELANCE}T00:00:00Z`)) / JOUR_MS);
    const niche = ROTATION_RELANCE[index % ROTATION_RELANCE.length];
    const sujet = BANQUE.find((b) => b.niche === niche)!;
    const accroche = index === 0 ? 'Prépare ta garde pour 2027.' : sujet.accroches[Math.floor(index / ROTATION_RELANCE.length) % sujet.accroches.length];
    return { jour, sujet, accroche, rang };
  }
  // Campagne de Noël : quotidienne pendant la période prévue.
  if (dansCampagneNoel(jour, DEBUT_QUOTIDIEN)) {
    return { jour, sujet: NOEL, accroche: NOEL.accroches[rangAccrocheNoel(jour, NOEL.accroches.length)], rang };
  }
  // Avant le 25/11 : un jour sur deux, sur les trois premières accroches (Shorts déjà rendus).
  if (dansCampagneNoel(jour, DEBUT_VIDEOS) && rang % 2 === 1) {
    return { jour, sujet: NOEL, accroche: NOEL.accroches[Math.floor(rang / 2) % 3], rang };
  }
  const sujet = BANQUE[n];
  const accroche = sujet.accroches[((tour % sujet.accroches.length) + sujet.accroches.length)
    % sujet.accroches.length];
  return { jour, sujet, accroche, rang };
}

/**
 * Les planches de la vidéo, dans l'ordre de lecture.
 *
 * Sept planches de trois secondes et demie, fondus compris : environ vingt-quatre
 * secondes. L'accroche occupe les premières secondes, puis viennent le
 * problème, les trois conseils, ce que l'application apporte, et l'appel.
 * La mention « 3 mois gratuits » n'apparaît que si l'offre est confirmée par
 * la grille tarifaire au moment de la fabrication.
 */
export function planchesDuShort(s: ShortDuJour, offreGratuite: boolean): Planche[] {
  const { sujet } = s;
  return [
    { texte: s.accroche, couverture: true },
    { surtitre: 'Le problème', texte: sujet.probleme },
    { surtitre: 'Ce qui aide · 1/3', texte: sujet.etapes[0] },
    { surtitre: 'Ce qui aide · 2/3', texte: sujet.etapes[1] },
    { surtitre: 'Ce qui aide · 3/3', texte: sujet.etapes[2] },
    { surtitre: 'Avec Coparentalité Zen', texte: sujet.apport },
    {
      surtitre: 'À découvrir',
      // Pas une couverture, et plus de 90 caractères à dessein : le texte passe au corps moyen, et
      // l'adresse, qui ne peut pas passer à la ligne, reste la plus grande.
      texte: offreGratuite
        ? 'Planning de garde, vacances scolaires et dépenses des enfants, au même endroit. 3 mois gratuits.'
        : 'Planning de garde, vacances scolaires et dépenses des enfants, partagés entre parents séparés.',
      appel: SITE,
    },
  ];
}

export function dureeDuShort(s: ShortDuJour): number {
  return dureeVideo(planchesDuShort(s, false).length);
}

/** YouTube refuse les chevrons dans les titres et descriptions. */
function nettoyer(texte: string): string {
  return texte.replace(/[<>]/g, '').replace(/[ \t]+\n/g, '\n').trim();
}

function majuscule(texte: string): string {
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** Longueur maximale d'un titre YouTube. */
export const TITRE_MAX = 100;

/**
 * Titre : l'accroche d'abord, puis la première recherche réelle des parents
 * qui tient dans la limite. « Qui a le carnet de santé ? | Carnet de santé
 * garde alternée ».
 *
 * L'ordre compte : le fil des Shorts coupe le titre après une quarantaine de
 * caractères, et c'est l'accroche qui doit être lue avant la coupure ; la
 * recherche, elle, sert au moteur, qui lit le titre entier. L'ancienne forme
 * (recherche d'abord, puis « #Shorts ») dépassait presque toujours 90
 * caractères et retombait sur l'accroche seule : la recherche disparaissait.
 * « #Shorts » reste dans la description, où il ne prend la place de rien.
 */
export function titreDuShort(s: ShortDuJour): string {
  const accroche = nettoyer(s.accroche);
  for (const r of s.sujet.recherches) {
    const complet = `${accroche} | ${majuscule(nettoyer(r))}`;
    if ([...complet].length <= TITRE_MAX) return complet;
  }
  return [...accroche].slice(0, TITRE_MAX).join('');
}

export function lienDuShort(s: ShortDuJour, base: string): string {
  const chemin = s.sujet.niche === NOEL.niche ? CHEMIN_PLANNING_NOEL : pageDeLaNiche(s.sujet.niche)?.chemin ?? '/';
  return construireLien(base, {
    source: 'youtube', campagne: dansRelance2027(s.jour) ? 'garde-2027' : 'shorts', contenu: `yt-${s.jour}`,
  }, chemin);
}

export function descriptionDuShort(s: ShortDuJour, base: string, offreGratuite: boolean): string {
  const { sujet } = s;
  // Pendant la campagne, le planning de Noël en deuxième ligne : visible sans déplier la description.
  const appelNoel = dansCampagneNoel(s.jour) && sujet.niche !== NOEL.niche
    ? [`🎄 Noël chez qui ? Ton planning gratuit en 1 minute : ${lienPlanningNoel('youtube', `yt-${s.jour}`, base)}`]
    : [];
  const lignes = [
    ...(dansRelance2027(s.jour) ? [`Prépare ton organisation familiale pour 2027 : ${lienDuShort(s, base)}`] : []),
    sujet.probleme,
    ...appelNoel,
    '',
    'Ce qui aide :',
    ...sujet.etapes.map((e) => `• ${e}`),
    '',
    `Avec Coparentalité Zen : ${sujet.apport}`,
    '',
    'Planning de garde alternée, vacances scolaires et dépenses des enfants, partagés '
      + 'entre parents séparés, et utilisable même si l’autre parent ne s’inscrit pas.'
      + (offreGratuite ? ' 3 mois gratuits, sans carte bancaire.' : ''),
    `👉 ${lienDuShort(s, base)}`,
    '',
    'Conseils d’organisation, pas un avis juridique : si une décision de justice fixe '
      + 'ton organisation, c’est elle qui s’applique.',
    '',
    '#Shorts #coparentalite #gardealternee #parentssepares',
  ];
  return nettoyer(lignes.join('\n')).slice(0, 4900);
}

/** Mots-clés : les recherches réelles du sujet, puis les termes génériques. 500 caractères au plus. */
export function motsClesDuShort(s: ShortDuJour): string[] {
  const tous = [...s.sujet.recherches, 'coparentalité', 'garde alternée', 'parents séparés',
    'Coparentalité Zen'];
  const retenus: string[] = [];
  let longueur = 0;
  for (const m of tous) {
    const propre = nettoyer(m);
    if (!propre || retenus.includes(propre)) continue;
    if (longueur + propre.length + 1 > 480) break;
    retenus.push(propre);
    longueur += propre.length + 1;
  }
  return retenus;
}
