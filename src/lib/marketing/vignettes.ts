/**
 * Textes des vignettes (image de couverture) des vidéos animées.
 *
 * La vignette est ce qu'on voit avant d'appuyer : grille du profil Instagram,
 * miniature YouTube, fil Facebook. L'accroche complète y était illisible
 * (une phrase de soixante caractères en petit sur une bande blanche) : la
 * vignette porte une version courte, en gros, qui pose la question.
 *
 * Une vignette par accroche de la banque, dans le même ordre : la vignette
 * annonce exactement ce que la vidéo raconte. Mêmes règles que banque.ts :
 * aucun chiffre ni témoignage ajouté (un nombre n'apparaît que s'il est déjà
 * dans l'accroche), aucun parent désigné fautif, aucune promesse de résultat.
 * 34 caractères au plus : trois lignes en très gros caractères.
 */

export const VIGNETTE_MAX = 34;

export const VIGNETTES: Record<string, readonly string[]> = {
  'garde-alternee': ['Encore à compter de tête ?', 'Jeudi prochain, chez qui ?', 'Ton rythme, écrit une fois'],
  'vacances-scolaires': ['Février ? Ça se joue déjà', 'Qui prend la première semaine ?', 'Réserver deux fois ? Non.'],
  'echange-enfants': ['Pourquoi l’échange coince ?', 'Le sac prêt la veille', 'L’échange sans surprise'],
  'depenses-partagees': ['Qui a payé les chaussures ?', 'Les comptes, au fil de l’eau', 'La dépense notée le jour même'],
  pension: ['Le justificatif de mars ?', 'Trente secondes ou une soirée ?', 'L’historique, pas la mémoire'],
  'ecole-activites': ['Réunion d’école : prévenu ?', 'Une seule convocation ?', 'Et l’autre parent, prévenu ?'],
  'rendez-vous-medicaux': ['Qui a le carnet de santé ?', 'Le médecin a dit quoi ?', 'Trois lignes suffisent'],
  'documents-familiaux': ['La carte d’identité, chez qui ?', 'Le livret de famille, partagé', 'Le papier qui manque…'],
  communication: ['Pas une conversation', 'Écrire moins, écrire précis', 'Fini les relances'],
  'nouveaux-conjoints': ['Mercredi, qui va les chercher ?', 'Un rôle clair pour chacun', 'Prévenir avant, pas après'],
  'familles-recomposees': ['Deux rythmes, une maison', 'Tout le monde là ce week-end ?', 'Deux calendriers de tête ?'],
  'longue-distance': ['À trois cents kilomètres…', 'Loin, et organisés', 'La distance s’organise'],
  imprevus: ['Un week-end échangé, et après ?', 'L’exception, à part', 'Convenu par message… perdu ?'],
  anniversaires: ['Deux fois le même cadeau ?', 'Mercredi : chez qui ?', 'L’anniversaire, à deux'],
  'conflits-planning': ['Ton souvenir contre le sien ?', '« On avait dit… »', 'Daté, donc plus discuté'],
  noel: [
    'Noël chez qui ?', 'Le 24 ou le 25 ?', 'Jour de l’An : chez qui ?',
    'Le 25 : à quelle heure ?', 'Deux familles, un réveillon', 'Les cadeaux : qui achète ?',
    'Et cette année, Noël ?', 'Et les grands-parents ?', 'Noël ne se devine pas',
    'Une semaine chacun ?', 'Le repas de famille, qui ?', 'Le 31 au soir, où ?',
    'Noël arrive vite', 'Noël, ça se décide par écrit',
  ],
};

/** Vignette de l'accroche : celle de même rang, sinon une des trois selon la graine. */
export function vignetteDe(niche: string, accroches: readonly string[], accroche: string, graine: number): string {
  const liste = VIGNETTES[niche];
  if (!liste) throw new Error(`Pas de vignettes pour la niche « ${niche} ».`);
  const rang = accroches.indexOf(accroche);
  return liste[rang >= 0 && rang < liste.length ? rang : graine % liste.length];
}
