import { NextResponse } from 'next/server';
import { lirePoids, ecrirePoids, enregistrerBilan } from '@/lib/marketing/depot';
import { performances, regrouper } from '@/lib/marketing/mesures';
import { ajusterPoids } from '@/lib/marketing/bilan';
import { semaineEcoulee, envoisSemaine } from '@/lib/marketing/semaine-ecoulee';
import { decalerJour, jourParis } from '@/lib/marketing/horaire';
import { supabaseService } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function autorise(requete: Request): boolean {
  const attendu = process.env.CRON_SECRET;
  return !!attendu && requete.headers.get('authorization') === `Bearer ${attendu}`;
}

export async function GET(requete: Request) {
  if (!autorise(requete)) return NextResponse.json({ message: 'Non autorisé.' }, { status: 401 });
  const service = supabaseService();
  if (!service) return NextResponse.json({ message: 'Service indisponible.' }, { status: 503 });
  const maintenant = new Date();
  const { debut, fin, semaine } = semaineEcoulee(maintenant);
  // Marge d'un jour autour des horodatages UTC, puis filtrage au jour de Paris.
  const [journal, visites, inscrits, precedent] = await Promise.all([
    service.from('marketing_journal').select('jour,source,tache,publie,rapport').gte('jour', debut).lt('jour', fin),
    service.from('marketing_visites').select('contenu,source,clics').gte('jour', debut).lt('jour', fin),
    service.from('profiles').select('origine_contenu,origine_source,created_at').eq('is_placeholder', false).is('deleted_at', null)
      .gte('created_at', decalerJour(debut, -1) + 'T00:00:00Z').lt('created_at', decalerJour(fin, 1) + 'T00:00:00Z'),
    service.from('marketing_bilans').select('details,texte').eq('semaine', semaine).maybeSingle(),
  ]);
  if (journal.error || visites.error || inscrits.error || precedent.error) {
    return NextResponse.json({ message: 'Sources indisponibles : aucun zéro ni ajustement inventé.' }, { status: 503 });
  }
  const precedentDetails = precedent.data?.details as { periode?: string; etat?: string; ajustements?: unknown[]; appliques?: unknown[] } | null;
  if (precedentDetails?.periode === debut) {
    if (precedentDetails.etat === 'en_cours') {
      return NextResponse.json({ message: 'Bilan interrompu : vérifier les écritures avant tout nouvel ajustement.' }, { status: 409 });
    }
    return NextResponse.json({ semaine, ajustements_decides: precedentDetails.ajustements?.length ?? 0,
      ajustements_appliques: precedentDetails.appliques?.length ?? 0, bilan_enregistre: true,
      texte: precedent.data?.texte });
  }
  const envois = envoisSemaine(journal.data ?? []);
  const externes = (visites.data ?? []).filter((v) => v.source !== 'site');
  const nouveaux = (inscrits.data ?? []).filter((p) => {
    const jour = jourParis(new Date(p.created_at));
    return jour >= debut && jour < fin;
  });
  const origines = nouveaux.filter((p) => p.origine_source !== 'site')
    .map((p) => p.origine_contenu).filter((o): o is string => typeof o === 'string');
  const clics = externes.reduce((s, v) => s + (v.clics ?? 0), 0);
  // Seules les références effectivement envoyées et rattachables à une niche
  // peuvent modifier les poids. Réserve, stories et Shorts restent au bilan.
  const contenus = envois.references.length
    ? await service.from('marketing_contenus').select('reference,format,categorie,accroche,statut,marketing_opportunites(niche_id)').in('reference', envois.references)
    : { data: [], error: null };
  if (contenus.error) return NextResponse.json({ message: 'Références indisponibles.' }, { status: 503 });
  const lignes = performances((contenus.data ?? []).map((c) => ({
    reference: c.reference ?? '',
    niche: (c.marketing_opportunites as unknown as { niche_id?: string } | null)?.niche_id ?? 'inconnue',
    format: c.format, categorie: c.categorie, accroche: c.accroche, statut: c.statut,
  })).filter((c) => c.niche !== 'inconnue'), externes, origines);
  const parNiche = regrouper(lignes, 'niche');
  const poids = await lirePoids();
  const ajustements = !Object.keys(poids).length ? [] : ajusterPoids(parNiche, poids);
  const appliques: typeof ajustements = [];
  // Consigne d’abord la décision, afin qu’une reprise après une coupure ne
  // multiplie pas les poids. Si l’écriture échoue, aucun poids n’est touché.
  if (!await enregistrerBilan(semaine, 'Calcul hebdomadaire en cours ; ajustements non encore confirmés.', { periode: debut, fin, etat: 'en_cours', ajustements })) {
    return NextResponse.json({ message: 'Bilan non enregistré : aucun ajustement effectué.' }, { status: 503 });
  }
  for (const a of ajustements) {
    if (await ecrirePoids([a], jourParis(maintenant)) === 1) appliques.push(a);
  }
  const texte = [
    `Bilan de la semaine ${semaine} (${debut} au ${decalerJour(fin, -1)})`,
    'Journées d’envoi réussi (journaux, pas preuve de visibilité publique) :',
    `Instagram ${envois.instagram}, Facebook ${envois.facebook}, stories Instagram ${envois.storiesInstagram}, stories Facebook ${envois.storiesFacebook}, YouTube ${envois.youtube}.`,
    `${clics} visites externes suivies et ${nouveaux.length} nouveaux profils non provisoires ni supprimés. Ce ne sont ni des visiteurs uniques ni des ventes.`,
    `Références attribuables à une niche : ${lignes.length}. ${appliques.length} ajustement(s) appliqué(s) ; pas de décision sur des contenus non mesurés.`,
    'Pinterest et visibilité publique : à vérifier séparément. Paiements réels : non déduits des abonnements.',
  ].join('\n');
  const enregistre = await enregistrerBilan(semaine, texte, { periode: debut, fin, envois, clics, inscriptions: nouveaux.length, parNiche, ajustements, appliques });
  return NextResponse.json({ semaine, ajustements_decides: ajustements.length, ajustements_appliques: appliques.length,
    bilan_enregistre: enregistre, texte }, { status: enregistre ? 200 : 503 });
}
