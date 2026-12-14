// content/hukuk/*.md → src/lib/hukuk/belgeler.generated.ts
// Hukuki metinlerin tek kaynağı content/hukuk'tur; site bu üretilmiş dosyadan
// okur (çalışma anında dosya sistemi gerekmez). `npm run hukuk` ile yenilenir,
// `prebuild` bunu her derlemede otomatik çalıştırır.
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { marked } from "marked"

const dir = "content/hukuk"
const out = "src/lib/hukuk/belgeler.generated.ts"

const docs = {}
for (const file of readdirSync(dir).sort()) {
  if (!file.endsWith(".md") || file === "KAYNAK-BILGILER.md") continue
  const raw = readFileSync(join(dir, file), "utf8")
  const m = raw.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) throw new Error(`${file}: ön bilgi (---) yok`)
  const meta = Object.fromEntries(
    m[1].split("\n").map((l) => {
      const i = l.indexOf(":")
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, "$1")]
    })
  )
  if (!meta.baslik || !meta.surum) throw new Error(`${file}: baslik/surum eksik`)
  // İlk H1 sayfa başlığı olarak ayrıca basıldığından gövdeden çıkarılır.
  const body = raw.slice(m[0].length).replace(/^\s*# .*\n/, "")
  docs[file.replace(/\.md$/, "")] = {
    baslik: meta.baslik,
    surum: meta.surum,
    html: marked.parse(body, { async: false, gfm: true }),
  }
}

writeFileSync(
  out,
  `// Otomatik üretildi: scripts/hukuk-derle.mjs — elle düzenlemeyin, content/hukuk/*.md'yi düzenleyin.\n` +
    `export const BELGELER: Record<string, { baslik: string; surum: string; html: string }> = ${JSON.stringify(docs, null, 2)}\n`
)
console.log(`${Object.keys(docs).length} hukuki metin → ${out}`)
