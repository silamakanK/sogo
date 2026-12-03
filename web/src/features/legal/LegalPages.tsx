import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BackIcon } from '../../components/icons'
import { Logo } from '../../components/Logo'
import { usePublicShop, type PublicShop } from '../../lib/shop'

const UPDATED = '3 décembre 2026'

export const LEGAL_LINKS = [
  { to: '/mentions-legales', label: 'Mentions légales' },
  { to: '/confidentialite', label: 'Confidentialité' },
  { to: '/conditions-de-vente', label: 'Conditions de vente' },
] as const

/** The three legal links, for the bottom of the sign-in and account pages. */
export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Informations légales" className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm ${className}`}>
      {LEGAL_LINKS.map((link) => (
        <Link key={link.to} to={link.to} className="text-muted underline-offset-2 hover:text-ink hover:underline">
          {link.label}
        </Link>
      ))}
    </nav>
  )
}

function LegalPage({ title, children }: { title: string; children: (shop: PublicShop | undefined) => ReactNode }) {
  const navigate = useNavigate()
  const shop = usePublicShop()
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate('/'))

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-6 pt-8 pb-12 md:px-10">
      <div className="flex items-center justify-between">
        <button type="button" onClick={back} aria-label="Retour" className="flex size-12 items-center justify-center rounded-xl bg-white text-ink">
          <BackIcon />
        </button>
        <Logo size={36} />
      </div>
      <article className="legal flex flex-col gap-4 rounded-[24px] bg-white p-6 text-[17px] leading-relaxed md:p-10">
        <h1 className="font-display text-[30px] leading-tight font-bold">{title}</h1>
        <p className="text-sm text-muted">Dernière mise à jour : {UPDATED}</p>
        {children(shop.data)}
      </article>
      <LegalLinks />
    </main>
  )
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-3 text-xl font-bold">{children}</h2>
}

function ShopIdentity({ shop }: { shop: PublicShop | undefined }) {
  return (
    <ul className="list-none rounded-xl bg-sand px-4 py-3">
      <li><b>{shop?.name ?? 'La boucherie'}</b></li>
      {shop?.address && <li>{shop.address}</li>}
      {shop?.phone && <li>Téléphone : <a href={`tel:${shop.phone}`}>{shop.phone}</a></li>}
      {shop?.siret && <li>SIRET : {shop.siret}</li>}
      {shop?.vat_number && <li>N° de TVA : {shop.vat_number}</li>}
    </ul>
  )
}

const contact = (shop: PublicShop | undefined) =>
  `${shop?.phone ? ` par téléphone au ${shop.phone} ou` : ''} par la messagerie de l’application`

export function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      {(shop) => (
        <>
          <H2>Éditeur</H2>
          <p>Cette application de commande est éditée par la boucherie :</p>
          <ShopIdentity shop={shop} />
          <p>Directeur de la publication : le gérant de la boucherie.</p>

          <H2>Hébergement</H2>
          <ul className="list-disc pl-6">
            <li>Application : Vercel Inc. (vercel.com)</li>
            <li>Serveur : Render Services, Inc. (render.com)</li>
            <li>Base de données : Supabase, Inc. (supabase.com)</li>
          </ul>

          <H2>Propriété</H2>
          <p>
            Les textes, logos et photos de l’application appartiennent à la boucherie ou sont utilisés avec autorisation. Toute
            reproduction sans accord est interdite.
          </p>

          <H2>Contact</H2>
          <p>Pour toute question, contactez la boucherie{contact(shop)}.</p>
        </>
      )}
    </LegalPage>
  )
}

export function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité">
      {(shop) => (
        <>
          <p>
            Cette page explique quelles informations la boucherie garde sur vous, pourquoi, et comment vous pouvez les consulter ou
            les faire supprimer, conformément au Règlement général sur la protection des données (RGPD).
          </p>

          <H2>Qui est responsable</H2>
          <ShopIdentity shop={shop} />

          <H2>Ce que nous gardons</H2>
          <ul className="list-disc pl-6">
            <li>Votre compte : nom, numéro de téléphone, e-mail (facultatif), adresse de livraison, restaurant ou particulier.</li>
            <li>Vos commandes, factures et, pour les restaurants, les soldes de la semaine.</li>
            <li>Les messages écrits et vocaux échangés avec la boucherie.</li>
            <li>Votre choix d’être prévenu sur WhatsApp.</li>
          </ul>
          <p>Nous ne gardons aucune donnée bancaire : le paiement se fait en espèces ou directement auprès de la boucherie.</p>

          <H2>Pourquoi</H2>
          <ul className="list-disc pl-6">
            <li>Préparer, livrer et facturer vos commandes, et vous répondre (exécution de la vente).</li>
            <li>Conserver les factures comme la loi l’exige (obligation légale).</li>
            <li>Vous prévenir sur WhatsApp, uniquement si vous l’avez demandé (consentement, retirable à tout moment dans « Mon compte »).</li>
          </ul>
          <p>Vos informations ne sont jamais vendues ni utilisées pour de la publicité.</p>

          <H2>Qui y a accès</H2>
          <p>
            Seule la boucherie voit vos informations. Des prestataires techniques les hébergent ou les traitent pour elle, sans
            pouvoir les utiliser pour leur compte :
          </p>
          <ul className="list-disc pl-6">
            <li>Vercel, Render et Supabase : hébergement de l’application, du serveur et de la base de données.</li>
            <li>Google : connexion avec un compte Google (si vous la choisissez), et compréhension des commandes vocales du boucher.</li>
            <li>Meta (WhatsApp) : envoi des notifications, si vous les avez activées.</li>
            <li>Sentry : signalement des pannes, sans votre nom, téléphone ni adresse.</li>
          </ul>
          <p>
            Certains de ces prestataires sont situés aux États-Unis ; les transferts sont encadrés par les clauses contractuelles
            types de la Commission européenne ou le cadre de protection des données UE–États-Unis.
          </p>

          <H2>Combien de temps</H2>
          <ul className="list-disc pl-6">
            <li>Compte, messages et commandes : tant que le compte est utilisé, puis 3 ans après la dernière commande.</li>
            <li>Factures : 10 ans, comme l’impose le Code de commerce.</li>
          </ul>

          <H2>Vos droits</H2>
          <p>
            Vous pouvez consulter, corriger, faire supprimer ou recevoir une copie de vos informations, et vous opposer à leur
            utilisation. Vous corrigez vous-même nom, téléphone, e-mail et adresse dans « Mon compte ». Pour le reste, demandez-le à
            la boucherie{contact(shop)} ; elle vous répond sous un mois.
          </p>
          <p>
            Si vous pensez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (cnil.fr).
          </p>

          <H2>Cookies</H2>
          <p>
            L’application n’utilise ni cookie publicitaire ni mesure d’audience. Elle garde seulement, sur votre appareil, ce qui vous
            maintient connecté et le contenu de votre panier.
          </p>
        </>
      )}
    </LegalPage>
  )
}

export function TermsPage() {
  return (
    <LegalPage title="Conditions générales de vente">
      {(shop) => (
        <>
          <p>
            Ces conditions s’appliquent à toute commande passée dans l’application auprès de la boucherie :
          </p>
          <ShopIdentity shop={shop} />

          <H2>Produits</H2>
          <p>
            La boucherie vend de la viande en sacs (5, 10 ou 20 kg selon les produits) et des bêtes entières sur commande. Les photos
            sont des illustrations ; le poids d’un sac est celui annoncé.
          </p>

          <H2>Prix</H2>
          <p>
            Les prix sont indiqués en euros, toutes taxes comprises. Le prix appliqué est celui affiché au moment de la commande,
            ou celui convenu avec la boucherie pour une bête entière.
          </p>

          <H2>Commande</H2>
          <ul className="list-disc pl-6">
            <li>Une commande de sacs est confirmée quand la boucherie la valide ; vous en êtes prévenu dans l’application.</li>
            <li>Une bête entière est commandée au fournisseur par la boucherie ; le délai vous est indiqué par message.</li>
            <li>La boucherie peut refuser une commande, par exemple en cas de rupture de stock.</li>
          </ul>

          <H2>Retrait et livraison</H2>
          <p>
            Vous choisissez le retrait en boutique ou la livraison à l’adresse indiquée, au créneau proposé. Vérifiez votre commande
            à la remise et signalez tout problème immédiatement à la boucherie.
          </p>

          <H2>Paiement</H2>
          <ul className="list-disc pl-6">
            <li>Particuliers : paiement en espèces au retrait ou à la livraison.</li>
            <li>Restaurants : paiement du solde de la semaine, selon le relevé disponible dans l’application.</li>
          </ul>
          <p>Une facture est disponible dans l’application une fois la commande remise.</p>

          <H2>Annulation</H2>
          <p>
            Pour annuler, contactez la boucherie{contact(shop)} avant la préparation. Une bête entière déjà commandée au
            fournisseur ne peut plus être annulée sans l’accord de la boucherie.
          </p>
          <p>
            Les denrées périssables comme la viande sont exclues du droit de rétractation (article L221-28 du Code de la
            consommation).
          </p>

          <H2>Réclamations et litiges</H2>
          <p>
            Pour toute réclamation, contactez d’abord la boucherie{contact(shop)}. Un particulier peut aussi recourir gratuitement
            à un médiateur de la consommation, dont la boucherie communique les coordonnées sur demande. Ces conditions sont soumises
            au droit français.
          </p>
        </>
      )}
    </LegalPage>
  )
}
