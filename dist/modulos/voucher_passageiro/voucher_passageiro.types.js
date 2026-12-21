"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.voucherPassageiroTypes = void 0;
const graphql_tag_1 = __importDefault(require("graphql-tag"));
exports.voucherPassageiroTypes = (0, graphql_tag_1.default) `
  enum StatusPresenca {
    Agendado
    Presente
    Ausente
  }

  type VoucherPassageiro {
    id: ID!

    voucherId: Voucher!
    passageiroId: Passageiro!

    horarioEmbarqueReal: DateTime
    rateio: Float
    statusPresenca: StatusPresenca!
  }

  input VoucherPassageiroCreateInput {
    passageiroId: ID!
    horarioEmbarqueReal: DateTime
    rateio: Float
    statusPresenca: StatusPresenca
  }

  input VoucherPassageiroUpdateInput {
    id: ID
    passageiroId: ID!
    horarioEmbarqueReal: DateTime
    rateio: Float
    statusPresenca: StatusPresenca
  }

  type Query {
    voucherPassageiro(id: ID!): VoucherPassageiro!
    voucherPassageiros: [VoucherPassageiro]
  }
`;
