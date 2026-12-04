"use client";

import Link from "next/link";
import LanguageButton from "@/components/LanguageButton";
import { tr } from "@/lib/i18n";

const CONTACT = process.env.NEXT_PUBLIC_PRIVACY_CONTACT;

export default function Privacy() {
  return (
    <article className="nb-card mx-auto max-w-2xl space-y-4 p-6 text-sm text-ink-2">
      <h1 className="text-xl font-black uppercase tracking-tight text-ink">
        {tr("Privacy notice", "Aviso de privacidade")}
      </h1>
      <p>
        {tr(
          "This instance of Coinance is a personal, non-commercial project run by an individual.",
          "Esta instância do Coinance é um projeto pessoal e sem fins comerciais, mantido por uma pessoa física."
        )}
      </p>

      <h2 className="font-black uppercase text-ink">{tr("What is stored", "O que é guardado")}</h2>
      <p>
        {tr(
          "Your email address, a hash of your password, and what you record in the app: transactions, categories, recurring bills, installments, budgets and goals.",
          "Seu e-mail, sua senha de forma cifrada (hash) e o que você registra no app: transações, categorias, contas fixas, parcelamentos, orçamentos e metas."
        )}
      </p>

      <h2 className="font-black uppercase text-ink">{tr("How it is used", "Como é usado")}</h2>
      <p>
        {tr(
          "Only to run the app for you. It is not sold, shared for advertising or analysed for other purposes.",
          "Somente para o app funcionar para você. Os dados não são vendidos, compartilhados para publicidade nem analisados para outros fins."
        )}
      </p>

      <h2 className="font-black uppercase text-ink">
        {tr("Where it lives and who can see it", "Onde fica e quem pode ver")}
      </h2>
      <p>
        {tr(
          "Data is stored with Supabase (database and sign-in) and the app is served by Vercel. Access rules keep each user from reading other users' data. The person who runs this instance has administrative access to the database and could technically read it.",
          "Os dados ficam no Supabase (banco de dados e login) e o app é servido pela Vercel. Regras de acesso impedem que um usuário leia os dados de outro. Quem mantém esta instância tem acesso administrativo ao banco de dados e tecnicamente consegue lê-los."
        )}
      </p>

      <h2 className="font-black uppercase text-ink">{tr("Your choices", "Suas opções")}</h2>
      <p>
        {tr(
          "You can edit your records at any time, and delete your account and all its data on the Account screen.",
          "Você pode editar seus registros quando quiser e excluir sua conta, com todos os dados, na tela Conta."
        )}
        {CONTACT ? ` ${tr("Questions or requests about your data", "Dúvidas ou pedidos sobre seus dados")}: ${CONTACT}.` : ""}
      </p>

      <p className="text-xs text-muted">
        {tr(
          "No guarantees of availability are given. Keep your own records of anything important.",
          "Não há garantia de disponibilidade. Guarde seus próprios registros do que for importante."
        )}
      </p>
      <div className="flex flex-wrap gap-4">
        <Link href="/" className="underline underline-offset-2">
          {tr("Back to the app", "Voltar ao app")}
        </Link>
        <LanguageButton className="font-bold underline underline-offset-2" />
      </div>
    </article>
  );
}
