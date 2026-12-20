import { decalerJour, jourParis } from './horaire';

/** La dernière semaine ISO terminée, à Paris, avec borne de fin exclusive. */
export function semaineEcoulee(maintenant = new Date()) {
  const jour = jourParis(maintenant);
  const lundi = decalerJour(jour, -((new Date(jour + 'T12:00:00Z').getUTCDay() + 6) % 7));
  const debut = decalerJour(lundi, -7);
  const jeudi = new Date(decalerJour(debut, 3) + 'T12:00:00Z');
  const annee = jeudi.getUTCFullYear();
  const numero = Math.ceil(((jeudi.getTime() - Date.UTC(annee, 0, 1, 12)) / 86400000 + 1) / 7);
  return { debut, fin: lundi, semaine: `${annee}s${String(numero).padStart(2, '0')}` };
}

export interface LigneJournalBilan {
  jour: string;
  source: string;
  tache: string;
  publie: boolean;
  rapport: unknown;
}

/** Compte les journées d'envoi réussi par canal, pas les relances ni les vues. */
export function envoisSemaine(journal: LigneJournalBilan[]) {
  const cles = new Set<string>();
  const references = new Set<string>();
  const plateformes = ['instagram', 'facebook'];
  for (const j of journal) {
    if (!j.publie) continue;
    if (j.tache === 'story' && plateformes.includes(j.source)) {
      cles.add(`story:${j.source}:${j.jour}`);
    } else if (j.tache === 'youtube') {
      cles.add(`short:youtube:${j.jour}`);
    } else if (j.tache === 'publier-planifie') {
      const rapport = j.rapport as { rapports?: { plateforme?: string; publie?: boolean; reference?: string }[] } | null;
      if (!Array.isArray(rapport?.rapports)) continue;
      for (const r of rapport.rapports) {
        if (r?.publie && plateformes.includes(r.plateforme ?? '')) {
          cles.add(`publication:${r.plateforme}:${j.jour}`);
          if (r.reference && /\d{4}s\d{2}-/.test(r.reference)) references.add(r.reference);
        }
      }
    }
  }
  const compte = (prefixe: string) => [...cles].filter((c) => c.startsWith(prefixe + ':')).length;
  return { instagram: compte('publication:instagram'), facebook: compte('publication:facebook'),
    storiesInstagram: compte('story:instagram'), storiesFacebook: compte('story:facebook'),
    youtube: compte('short:youtube'), references: [...references] };
}
