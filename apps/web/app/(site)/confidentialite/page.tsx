import { Card, Notice, PageHeader } from '@/components/ui';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-6">
      <PageHeader
        title="Confidentialité"
        subtitle="Utilisation des données des clients et des partenaires."
      />
      <div className="flex flex-col gap-4">
        <Notice tone="warning">
          La notice de confidentialité complète est en cours de rédaction (À compléter). Cette page
          en présente les principes déjà fixés.
        </Notice>
        <Card>
          <div className="flex flex-col gap-3 text-sm leading-relaxed">
            <p>
              Les informations des clients servent uniquement à exécuter le service demandé et à
              traiter les incidents.
            </p>
            <p>
              Les partenaires limitent l&apos;accès à ces informations aux personnes habilitées et
              signalent toute perte ou divulgation au contact confidentialité [contact
              confidentialité] (À compléter).
            </p>
            <p>
              Les justificatifs transmis lors de l&apos;inscription d&apos;un partenaire servent à
              vérifier son dossier avant l&apos;activation de son compte.
            </p>
          </div>
        </Card>
        <Card title="Version de démonstration">
          <p className="text-sm text-text-secondary">
            Ce site fonctionne avec des données fictives enregistrées dans votre navigateur. Aucune
            donnée n&apos;est envoyée à un serveur.
          </p>
        </Card>
      </div>
    </div>
  );
}
