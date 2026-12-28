import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getBab, listBab } from "@/lib/panduan";

export function generateStaticParams() {
  return listBab().map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const r = getBab((await params).slug);
  return { title: r ? `${r.bab.title} | Panduan` : "Panduan" };
}

export default async function BabPage({ params }: { params: Promise<{ slug: string }> }) {
  const r = getBab((await params).slug);
  if (!r) notFound();
  const { bab, prev, next, all } = r;
  return (
    <div className="docs">
      <aside>
        <strong>Panduan</strong>
        <ol>
          {all.map((b) => (
            <li key={b.slug}>
              <Link href={`/panduan/${b.slug}`} className={b.slug === bab.slug ? "active" : ""}>{b.title}</Link>
            </li>
          ))}
        </ol>
      </aside>
      <article className="card prose">
        <h1>{bab.title}</h1>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{bab.body}</ReactMarkdown>
        <div className="pager">
          {prev ? <Link href={`/panduan/${prev.slug}`}>← {prev.title}</Link> : <span />}
          {next ? <Link href={`/panduan/${next.slug}`}>{next.title} →</Link> : <span />}
        </div>
      </article>
    </div>
  );
}
