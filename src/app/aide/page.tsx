import { Entete } from "@/components/ui";
import { RevoirGuide } from "@/components/revoir-guide";

export default function Aide() {
  const q: [string, string][] = [
    ["Comment dicter un devis ?", "Touchez « Dicter un devis » et parlez comme à votre client : son nom, les travaux, les quantités, les prix, l'avance et le délai. Touchez « Terminer » : ServiLink range tout et vous montre ce qu'il a compris."],
    ["Il manque une information ?", "ServiLink vous la demande en orange. Touchez « Parler à nouveau » et dites seulement ce qui manque, ou corrigez à la main."],
    ["Comment envoyer le devis ?", "Dans l'aperçu, touchez « Envoyer sur WhatsApp » puis choisissez votre client. Le PDF part avec un message."],
    ["Et sans réseau ?", "Vos documents sont enregistrés sur le téléphone et restent consultables. La dictée a besoin d'internet ; vous pouvez toujours remplir à la main."],
    ["Mes données sont-elles en sécurité ?", "Elles restent sur votre téléphone. Le texte de vos dictées est envoyé à notre service pour être lu, puis n'est pas gardé par ServiLink."],
  ];
  return (
    <>
      <Entete titre="Aide et support" droite={<span />} />
      <main className="page sans-nav">
        <RevoirGuide />
        {q.map(([t, r]) => <details key={t} className="carte"><summary className="gras">{t}</summary><p style={{ marginBottom: 0 }}>{r}</p></details>)}
      </main>
    </>
  );
}
