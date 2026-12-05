import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { hacherJeton, jetonPlausible } from "@/lib/jetons";
import { synchroniserSession } from "@/lib/paiements";
import { modePaiement } from "@/lib/stripe";
import { formaterEuros } from "@/lib/argent";
import { aujourdhuiA, formaterDateCourte } from "@/lib/validation";
import { urlPublique } from "@/lib/navigation";
import Link from "next/link";
import { IcoBouclier, IcoCadenas, IcoCalendrier, IcoCarte, IcoCheck, IcoChevronBas, IcoDocument, IcoEpingle, IcoEtincelle, IcoGateau, IcoPersonnes, IcoSac } from "@/components/icones";
import { EtapesCommande } from "@/components/EtapesCommande";
import { BoutonsReponse, BoutonPayer } from "./Client";

export const metadata: Metadata = { title: "Votre devis", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function DevisClient({
  params,
  searchParams,
}: {
  params: Promise<{ jeton: string }>;
  searchParams: Promise<{ paiement?: string; session?: string }>;
}) {
  const { jeton } = await params;
  const sp = await searchParams;
  if (!jetonPlausible(jeton)) notFound();
  const admin = createAdminClient();

  if (sp.paiement === "retour" && sp.session) await synchroniserSession(sp.session);

  const { data: dv } = await admin
    .from("devis")
    .select("id, statut, description, total_cents, acompte_cents, valide_jusqu, date_retrait, heure_retrait, mode, modalites, atelier_id, demande_id")
    .eq("jeton_hash", hacherJeton(jeton))
    .maybeSingle();
  if (!dv) notFound();
  const [{ data: atelier }, { data: d }, { data: cmd }] = await Promise.all([
    admin.from("ateliers").select("nom, slug, ville, logo_path, fuseau, zone_retrait, contact_public").eq("id", dv.atelier_id).single(),
    admin.from("demandes").select("prenom, theme, nb_parts, date_souhaitee, photo_path").eq("id", dv.demande_id).single(),
    admin.from("commandes_suivi").select("id, paye_cents, reste_cents, statut").eq("devis_id", dv.id).maybeSingle(),
  ]);
  const photo = d?.photo_path ? (await admin.storage.from("inspirations").createSignedUrl(d.photo_path, 900)).data?.signedUrl : null;
  const aujourdhui = aujourdhuiA(atelier?.fuseau ?? "Europe/Paris");
  const expire = dv.statut === "expire" || ((dv.statut === "envoye" || (dv.statut === "accepte" && !cmd)) && dv.valide_jusqu && dv.valide_jusqu < aujourdhui);
  const quand = [dv.date_retrait && formaterDateCourte(dv.date_retrait), dv.heure_retrait].filter(Boolean).join(", ");

  const acompteRecu = !!cmd && dv.acompte_cents > 0 && cmd.paye_cents >= dv.acompte_cents;
  const confirme = !!cmd && (acompteRecu || dv.acompte_cents === 0);
  const etape = confirme ? 4 : dv.statut === "accepte" ? 2 : 1;
  const pctAcompte = dv.total_cents > 0 ? Math.round((dv.acompte_cents / dv.total_cents) * 100) : 0;
  const logo = urlPublique(atelier?.logo_path);
  const libelleMode = dv.mode === "livraison" ? "Livraison" : "Retrait";

  const entete = (
    <header className="centre" style={{ padding: "22px 0 8px" }}>
      <span className="logo-marque" style={{ justifyContent: "center", fontSize: "1.3rem" }}><IcoGateau taille={28} /> Atelier Sucré</span>
    </header>
  );

  const carteAtelier = (
    <div className="recap-atelier">
      <span className="avatar">{logo ? <img src={logo} alt="" /> : <IcoGateau />}</span>
      <div style={{ minWidth: 0 }}>
        <div className="nom">{atelier?.nom}</div>
        <div className="petit doux rangee" style={{ gap: 4 }}>
          Pâtisserie artisanale{atelier?.ville && <> · <IcoEpingle taille={14} /> {atelier.ville}</>}
        </div>
        {atelier?.contact_public && <div className="petit" style={{ overflowWrap: "anywhere" }}>Contact : {atelier.contact_public}</div>}
      </div>
      {atelier?.slug && <Link href={`/p/${atelier.slug}`} className="btn btn-fantome btn-petit" style={{ background: "var(--blanc)" }}>Voir la vitrine</Link>}
    </div>
  );

  // Écran de confirmation (acompte reçu ou commande sans acompte)
  if (acompteRecu) {
    return (
      <main className="conteneur-etroit" style={{ paddingBottom: 40, maxWidth: 620 }}>
        {entete}
        <EtapesCommande courante={4} />
        <section className="carte-arche">
          <span className="rond-icone" style={{ background: "var(--prune)", color: "#fff" }}><IcoCheck taille={44} /></span>
          <h1 style={{ fontSize: "2.2rem" }}>{cmd!.reste_cents === 0 ? "Commande réglée" : "Acompte reçu"}</h1>
          <p className="carte-rose serif" style={{ fontSize: "1.9rem", color: "var(--prune-fonce)", margin: "0 0 14px" }}>{formaterEuros(cmd!.paye_cents)} payés</p>
          <div className="lignes-prix" style={{ textAlign: "left" }}>
            <div><span>Total de la commande</span><strong>{formaterEuros(dv.total_cents)}</strong></div>
            <div><span>Déjà payé</span><strong style={{ color: "var(--vert)" }}>− {formaterEuros(cmd!.paye_cents)}</strong></div>
          </div>
          <div className="total-ligne"><strong>Reste à payer</strong><strong>{formaterEuros(cmd!.reste_cents)}</strong></div>
          {quand && <p className="ligne-icone" style={{ justifyContent: "center" }}><IcoCalendrier taille={18} /> {libelleMode} : {quand}</p>}
          {dv.mode !== "livraison" && atelier?.zone_retrait && <p className="ligne-icone" style={{ justifyContent: "center" }}><IcoEpingle taille={18} /> {atelier.zone_retrait}</p>}
          <p className="btn btn-primaire btn-large" style={{ marginTop: 10 }} role="status"><IcoCheck /> Commande confirmée</p>
          <p className="doux petit" style={{ margin: "10px 0 0" }}>Un e-mail de confirmation vous a été envoyé.</p>
        </section>
        {carteAtelier}
      </main>
    );
  }

  return (
    <main className="conteneur-etroit" style={{ paddingBottom: 40, maxWidth: 620 }}>
      {entete}
      <EtapesCommande courante={etape as 1 | 2 | 4} />
      {sp.paiement === "annule" && <div className="alerte alerte-info" role="status">Paiement annulé : rien n&apos;a été débité. Vous pouvez réessayer.</div>}
      {sp.paiement === "retour" && !cmd && <div className="alerte alerte-info" role="status">Paiement en cours de confirmation… actualisez la page dans quelques secondes.</div>}

      <section className="carte">
        <div className="recap-produit">
          <div className="photo">
            {photo ? <img src={photo} alt="Votre photo d'inspiration" /> : logo ? <img src={logo} alt="" /> : <IcoGateau taille={48} />}
          </div>
          <div>
            <h1 style={{ fontSize: "1.6rem", marginBottom: 10 }}>{d?.theme ? `Gâteau « ${d.theme} »` : "Gâteau sur mesure"}</h1>
            <div className="pile" style={{ gap: 6 }}>
              {d && <span className="ligne-icone"><IcoPersonnes taille={18} /> {d.nb_parts} parts</span>}
              {quand && <span className="ligne-icone"><IcoCalendrier taille={18} /> {libelleMode} : {quand}</span>}
              {d?.theme && <span className="ligne-icone"><IcoEtincelle taille={18} /> Thème : {d.theme}</span>}
            </div>
          </div>
        </div>
        {carteAtelier}
      </section>

      <section className="carte" style={{ marginTop: 16 }}>
        <div className="rangee espace-entre" style={{ marginBottom: 8 }}>
          <h2 style={{ fontSize: "1.35rem", margin: 0 }}>Récapitulatif du devis</h2>
          {dv.valide_jusqu && !expire && <span className="badge badge-rose">Valable jusqu&apos;au {formaterDateCourte(dv.valide_jusqu)}</span>}
        </div>
        <p style={{ whiteSpace: "pre-line" }}>{dv.description}</p>
        <div className="lignes-prix">
          <div><span>Prestation (gâteau sur mesure{d ? `, ${d.nb_parts} parts` : ""})</span><span>{formaterEuros(dv.total_cents)}</span></div>
          <div className="petit doux"><span>Frais de service Atelier Sucré</span><span>Aucun</span></div>
        </div>
        <div className="total-ligne"><strong>Total de la commande</strong><strong>{formaterEuros(dv.total_cents)}</strong></div>
        {dv.acompte_cents > 0 ? (
          <div className="echeancier">
            <div><IcoCarte /><span><strong>Acompte ({pctAcompte} %)</strong><br /><span className="petit doux">À payer en ligne pour confirmer</span></span><span className="montant">{formaterEuros(dv.acompte_cents)}</span></div>
            <div><IcoSac /><span><strong>Solde restant</strong><br /><span className="petit doux">À régler au {dv.mode === "livraison" ? "moment de la livraison" : "retrait"} ou par lien de paiement</span></span><span className="montant">{formaterEuros(dv.total_cents - dv.acompte_cents)}</span></div>
          </div>
        ) : (
          <p className="petit doux" style={{ margin: 0 }}>Aucun acompte demandé : le règlement se fait directement avec le pâtissier.</p>
        )}
      </section>

      <div className="garanties">
        {modePaiement() === "stripe" && <div><IcoCadenas taille={20} /> Paiement sécurisé par Stripe</div>}
        <div><IcoBouclier taille={20} /> Aucune donnée bancaire stockée par Atelier Sucré</div>
        <div><IcoDocument taille={20} /> Montants vérifiés par le serveur</div>
      </div>

      <details className="conditions">
        <summary><IcoDocument taille={20} /> Conditions de commande et d&apos;annulation <IcoChevronBas className="chev" taille={18} /></summary>
        {dv.modalites ? <p>{dv.modalites}</p> : <p className="doux">Le pâtissier n&apos;a pas précisé de conditions particulières.</p>}
        <p className="petit"><Link href="/annulation-remboursement">Annulation et remboursement : ce qu&apos;il faut savoir</Link></p>
      </details>

      <div>
        {expire ? (
          <div className="alerte alerte-ambre" role="status">Ce devis a expiré : il ne peut plus être accepté ni payé. {atelier?.contact_public && `Contact : ${atelier.contact_public}`}</div>
        ) : dv.statut === "envoye" ? (
          <>
            {modePaiement() === "simulation" && dv.acompte_cents > 0 && <p className="bandeau-apercu" style={{ borderRadius: 12, marginBottom: 10 }}>Mode test : paiement simulé, aucune carte débitée.</p>}
            <BoutonsReponse jeton={jeton} acompte={dv.acompte_cents} montantAcompte={formaterEuros(dv.acompte_cents)} />
          </>
        ) : dv.statut === "accepte" && !cmd ? (
          <>
            {modePaiement() === "simulation" && <p className="bandeau-apercu" style={{ borderRadius: 12, marginBottom: 10 }}>Mode test : paiement simulé, aucune carte débitée.</p>}
            <BoutonPayer jeton={jeton} montant={formaterEuros(dv.acompte_cents)} />
          </>
        ) : dv.statut === "accepte" && cmd ? (
          <div className="alerte alerte-succes" role="status">Devis accepté : votre commande est confirmée.</div>
        ) : dv.statut === "refuse" ? (
          <div className="alerte alerte-info">Vous avez refusé ce devis. Le pâtissier peut vous proposer une nouvelle version.</div>
        ) : (
          <div className="alerte alerte-ambre">Ce devis n&apos;est plus valable (remplacé ou retiré par le pâtissier). Utilisez le lien du dernier devis reçu.</div>
        )}
      </div>
    </main>
  );
}
