import "dotenv/config"
import { readdir, readFile } from "node:fs/promises"
import { join, sep } from "node:path"
import { fileURLToPath } from "node:url"

const raiz = process.env.CARROS_DIR || fileURLToPath(new URL("../../Carros/", import.meta.url))
const normalizar = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "_")
const modelos = new Map([
  ["byd/dolphinmini", "byd/dolphin_mini"],
  ["chevrolet/onixplus", "chevrolet/onix_plus"],
  ["gelly/ex5_eletrico", "geely/ex5_eletrico"],
])
const cores = new Set("azul branco cinza preto vermelho prata outro verde amarelo bege marrom laranja roxo rosa dourado vinho grafite".split(" "))

function destino(rel) {
  if (normalizar(rel) === "default.png") return "carros/default.png"
  const partes = normalizar(rel).split(sep)
  if (partes.length !== 3 || !partes.every(p => /^[a-z0-9_-]+(?:\.png)?$/.test(p))) return
  const [marca, modelo, nome] = partes
  const cor = nome.slice(0,-4).replace(/^outros$/, "outro").replace(/^vermalho$/, "vermelho")
  if (!cores.has(cor)) return
  const pasta = marca + "/" + modelo
  return "carros/" + (modelos.get(pasta) || pasta) + "/" + cor + ".png"
}

async function sincronizar(args) {
  const modos = new Set(args.length ? args : ["--local"])
  const comparar = modos.has("--atualizar")
  const simular = modos.has("--simular")
  if (args.some(arg => !["--local", "--simular", "--enviar", "--atualizar"].includes(arg)) ||
      (modos.size > 1 && !(modos.size === 2 && comparar && simular))) {
    throw Error("Use --local, --simular, --enviar ou --atualizar [--simular]")
  }
  const arquivos = new Map()
  const totais = { repetidos: 0, revisar: 0, existentes: 0, faltantes: 0, enviados: 0 }
  for (const rel of await readdir(raiz, { recursive: true })) {
    if (!/\.png$/i.test(rel)) continue
    const chave = destino(rel)
    if (!chave) {
      console.warn("Revisar nome:", rel)
      totais.revisar++
      continue
    }
    const caminho = join(raiz, rel)
    if (arquivos.has(chave)) {
      const anterior = arquivos.get(chave)
      if (!(await readFile(anterior)).equals(await readFile(caminho)))
        throw Error("Conflito para " + chave + " entre " + anterior + " e " + caminho)
      totais.repetidos++
    } else arquivos.set(chave, caminho)
  }
  console.log("Destinos únicos:", arquivos.size, totais)
  if (modos.has("--local")) return
  if (comparar) Object.assign(totais, { identicos: 0, diferentes: 0, atualizados: 0 })

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: token } = process.env
  if (!SUPABASE_URL || !token) throw Error("Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env da API")
  const url = new URL(SUPABASE_URL)
  if (url.protocol !== "https:" || url.pathname !== "/") throw Error("Use a URL base HTTPS do Supabase")
  const base = url.origin + "/storage/v1/object/"
  const auth = { apikey: token, Authorization: "Bearer " + token }
  async function iguais(chave, local) {
    const res = await fetch(base + "authenticated/neofrotabkt/" + chave, {
      headers: auth, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(60000)
    })
    if (res.status !== 200) throw Error("Erro ao comparar " + chave + " HTTP " + res.status)
    return local.equals(Buffer.from(await res.arrayBuffer()))
  }
  async function post(path, body, substituir = false) {
    const upload = Buffer.isBuffer(body)
    const res = await fetch(base + path, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(60000),
      headers: { ...auth,
        ...(upload ? { "Content-Type": "image/png", "x-upsert": String(substituir) } : { "Content-Type": "application/json" }) },
      body
    })
    const data = await res.json().catch(() => null)
    if (res.ok) return data
    if (upload && !substituir && [400,409].includes(res.status) &&
        (["Duplicate","ResourceAlreadyExists","KeyAlreadyExists"].includes(data?.error ?? data?.code) ||
         /already exists/i.test(data?.message || ""))) return false
    throw Error(path + " HTTP " + res.status + " " + (data?.message || res.statusText))
  }

  const pastas = new Set()
  const existentes = new Set()
  for (const [chave, caminho] of arquivos) {
    const prefix = chave.slice(0, chave.lastIndexOf("/"))
    if (!pastas.has(prefix)) {
      for (let offset = 0; ; offset += 100) {
        const itens = await post("list/neofrotabkt", JSON.stringify({
          prefix, limit: 100, offset, sortBy: { column: "name", order: "asc" }
        }))
        if (!Array.isArray(itens)) throw Error("Resposta inválida ao listar " + prefix)
        for (const item of itens) existentes.add(prefix + "/" + item.name)
        if (itens.length < 100) break
      }
      pastas.add(prefix)
    }
    if (existentes.has(chave)) {
      totais.existentes++
      if (!comparar) continue
      const local = await readFile(caminho)
      if (await iguais(chave, local)) {
        totais.identicos++
        continue
      }
      totais.diferentes++
      if (simular) {
        console.log("Atualizaria:", chave)
      } else {
        await post("neofrotabkt/" + chave, local, true)
        totais.atualizados++
        console.log("Atualizado:", chave)
      }
      continue
    }
    if (simular) {
      console.log("Falta:", chave)
      totais.faltantes++
    } else if (await post("neofrotabkt/" + chave, await readFile(caminho)) === false) {
      totais.existentes++
    } else {
      console.log("Enviado:", chave)
      totais.enviados++
    }
  }
  console.log(totais)
}

sincronizar(process.argv.slice(2)).catch(err => {
  console.error(err.message)
  process.exitCode = 1
})
