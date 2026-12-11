import { describe, expect, it } from "vitest";
import { casarFuncionario } from "@/lib/folhaFuncionario";

const funcionarios = [
  { id: "bruno", nome: "Bruno Silva Funari", cpf_cnpj: "111.111.111-11" },
  { id: "thais", nome: "Thaís dos Santos Bobroski", cpf_cnpj: "035.863.290-08" },
  { id: "jonas", nome: "Jonas Santos Hubner", cpf_cnpj: null },
];

describe("pareamento do recibo com o funcionário", () => {
  it("usa o CPF para associar nome resumido ao cadastro completo", () => {
    expect(casarFuncionario("THAIS DOS SANTOS", funcionarios, "03586329008")).toEqual({ id: "thais", status: "ok" });
  });

  it("aceita nome exato, mas pede confirmação quando o CPF diverge", () => {
    expect(casarFuncionario("BRUNO SILVA FUNARI", funcionarios, "022.288.780-06")).toEqual({ id: "bruno", status: "confirme" });
  });

  it("mantém nome exato como encontrado quando não há CPF para comparar", () => {
    expect(casarFuncionario("Jonas Santos Hubner", funcionarios)).toEqual({ id: "jonas", status: "ok" });
  });

  it("não associa um nome desconhecido", () => {
    expect(casarFuncionario("Pessoa Inexistente", funcionarios, "99999999999")).toEqual({ id: "", status: "nao" });
  });
});
