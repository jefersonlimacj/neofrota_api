"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pedagioTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.pedagioTypes = (0, graphql_tag_1.default) `

    type Pedagio {
        id: ID
        nome: String
        valor: Float
        operadoraId: Operadora
    }

    type Query {
        pedagios: [Pedagio]
        pedagioOperadoraId(id: ID!): [Pedagio]
        pedagioId(id: ID!): Pedagio
    }

    input PedagioInput {
        nome: String
        valor: Float
        operadoraId: Int
    }

    type Mutation{
        createPedagio(data: PedagioInput!): Pedagio
        updatePedagio(id: ID!, data: PedagioInput!): Pedagio
        deletePedagio(id: ID!): Pedagio
    }
`;
