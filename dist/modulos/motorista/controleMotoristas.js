"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.classificadorCnh = classificadorCnh;
exports.listarMotoristasParaControle = listarMotoristasParaControle;
const prisma_1 = require("../../prisma");
const DIA = 86_400_000;
const texto = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
const calendario = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Bahia", year: "numeric", month: "numeric", day: "numeric",
});
function classificadorCnh(agora = new Date()) {
    const partes = calendario.formatToParts(agora);
    const valor = (tipo) => Number(partes.find(p => p.type === tipo)?.value);
    const hoje = Date.UTC(valor("year"), valor("month") - 1, valor("day")) / DIA;
    return (validade) => {
        if (!validade)
            return "semdata";
        const dias = Math.floor(validade.getTime() / DIA) - hoje;
        return dias < 0 ? "vencida" : dias <= 30 ? "avencer" : "valida";
    };
}
const normalizarNome = (valor) => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
const normalizarPlaca = (valor) => valor.toUpperCase().replace(/[^A-Z0-9]/g, "");
async function listarMotoristasParaControle(operadoraId, filtro) {
    if (![25, 50, 100].includes(filtro.limite) || filtro.pagina < 1) {
        throw new Error("Escolha uma página válida com 25, 50 ou 100 motoristas.");
    }
    // A projeção inicial reúne só os campos usados na pesquisa, na ordenação e nos indicadores.
    const base = await prisma_1.prisma.motorista.findMany({
        where: { operadoraId },
        select: {
            id: true, nome: true, email: true, cpf: true, tipoMotorista: true,
            statusMotorista: true, vCnh: true,
        },
        orderBy: { id: "asc" },
    });
    const idsDaOperadora = new Set(base.map(({ id }) => id));
    const ids = [...idsDaOperadora];
    const carros = await prisma_1.prisma.carro.findMany({
        where: {
            OR: [
                { operadoraId },
                { operadoraId: null, OR: [{ motoristaId: { in: ids } }, { agregadoId: { in: ids } }] },
            ],
        },
        select: { id: true, placa: true, marca: true, modelo: true, motoristaId: true, agregadoId: true },
        orderBy: [{ placa: "asc" }, { id: "asc" }],
    });
    const placa = normalizarPlaca(filtro.placa ?? "");
    const marca = normalizarNome(filtro.marca ?? "");
    const modelo = normalizarNome(filtro.modelo ?? "");
    const filtrarVeiculos = Boolean(placa || marca || modelo);
    const pares = new Map();
    const veiculosPorMotorista = new Map();
    const veiculosSemMotorista = [];
    for (const carro of carros) {
        const marcaCarro = carro.marca.trim();
        const modeloCarro = carro.modelo.trim();
        if (marcaCarro) {
            const chave = JSON.stringify([normalizarNome(marcaCarro), normalizarNome(modeloCarro)]);
            if (!pares.has(chave))
                pares.set(chave, { marca: marcaCarro, modelo: modeloCarro });
        }
        if ((placa && !normalizarPlaca(carro.placa).includes(placa)) ||
            (marca && normalizarNome(marcaCarro) !== marca) ||
            (modelo && normalizarNome(modeloCarro) !== modelo))
            continue;
        const motoristaId = carro.motoristaId ?? carro.agregadoId;
        const veiculo = {
            id: carro.id, placa: carro.placa, marca: marcaCarro, modelo: modeloCarro,
            vinculado: carro.motoristaId !== null,
        };
        if (motoristaId !== null && idsDaOperadora.has(motoristaId)) {
            const veiculos = veiculosPorMotorista.get(motoristaId) ?? [];
            veiculos.push(veiculo);
            veiculosPorMotorista.set(motoristaId, veiculos);
        }
        else if (!filtro.excluidos && filtrarVeiculos && !filtro.nome?.trim() && !filtro.cnh && !filtro.tipo) {
            veiculosSemMotorista.push(veiculo);
        }
    }
    const situacaoCnh = classificadorCnh();
    const registros = base.map((item) => {
        return {
            ...item,
            veiculosControle: veiculosPorMotorista.get(item.id) ?? [],
            situacao: situacaoCnh(item.vCnh),
        };
    });
    const operacionais = registros.filter(({ tipoMotorista }) => tipoMotorista !== "Excluido");
    const ativos = operacionais.filter(({ statusMotorista }) => statusMotorista === true);
    const nome = normalizarNome(filtro.nome ?? "");
    const faixa = (status) => status === true ? 0 : status === false ? 1 : 2;
    const ordenarPor = (item) => {
        if (filtro.coluna === "placas")
            return item.veiculosControle.map(({ placa }) => placa).join(", ");
        if (filtro.coluna === "vCnh")
            return item.vCnh?.toISOString() ?? "";
        return String(item[filtro.coluna] ?? "");
    };
    const filtrados = registros.filter((item) => (item.tipoMotorista === "Excluido") === filtro.excluidos &&
        normalizarNome(item.nome).includes(nome) &&
        (!filtrarVeiculos || item.veiculosControle.length > 0) &&
        (!filtro.cnh || filtro.cnh === item.situacao) &&
        (filtro.excluidos || !filtro.tipo || filtro.tipo === item.tipoMotorista)).sort((a, b) => {
        const grupo = filtro.excluidos ? 0 : faixa(a.statusMotorista) - faixa(b.statusMotorista);
        return grupo || texto.compare(ordenarPor(a), ordenarPor(b)) * (filtro.direcao === "asc" ? 1 : -1);
    });
    const total = filtrados.length;
    const pagina = Math.min(filtro.pagina, Math.max(1, Math.ceil(total / filtro.limite)));
    const inicio = (pagina - 1) * filtro.limite;
    const itens = filtrados.slice(inicio, inicio + filtro.limite);
    const fotos = itens.length ? await prisma_1.prisma.motorista.findMany({
        where: { operadoraId, id: { in: itens.map(({ id }) => id) } },
        select: { id: true, fotoMotorista: true },
    }) : [];
    const fotoPorId = new Map(fotos.map(({ id, fotoMotorista }) => [id, fotoMotorista]));
    return {
        pagina,
        total,
        motoristas: itens.map((item) => ({ ...item, fotoMotorista: fotoPorId.get(item.id) ?? null })),
        ativos: ativos.length,
        inativos: operacionais.filter(({ statusMotorista }) => statusMotorista === false).length,
        cnhsAVencer: ativos.filter(({ situacao }) => situacao === "avencer").length,
        cnhsVencidas: ativos.filter(({ situacao }) => situacao === "vencida").length,
        marcasModelos: [...pares.values()].sort((a, b) => texto.compare(a.marca, b.marca) || texto.compare(a.modelo, b.modelo)),
        veiculosSemMotorista,
        tipos: [...new Set(operacionais.flatMap(({ tipoMotorista }) => tipoMotorista ? [tipoMotorista] : []))]
            .sort(texto.compare),
    };
}
