import { useState } from "react";

const perguntasRapidas = [
  "Quais produtos estão no catálogo?",
  "Qual é o preço do headset?",
  "Como faço login?",
  "Como funciona a garantia?",
  "Como faço um pagamento?",
  "Como emito uma nota fiscal?",
  "Quero falar com um atendente.",
];

function normalizar(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function responderCeleste(pergunta, produtos) {
  const texto = normalizar(pergunta);
  const produto = produtos.find((item) =>
    texto.includes(normalizar(item.nome).split(" ")[0]),
  );

  if (
    texto.includes("catalogo") ||
    texto.includes("estoque") ||
    texto.includes("produtos")
  ) {
    const lista = produtos
      .map((item) => `${item.nome} — R$ ${item.preco.toFixed(2).replace(".", ",")}`)
      .join("\n");
    return `Catálogo e preços demonstrativos (não são ofertas):\n${lista}`;
  }

  if (texto.includes("garantia") || texto.includes("defeito")) {
    return "As condições reais de garantia não estão configuradas. A consulta de pedidos e políticas da loja exige um backend real.";
  }

  if (
    texto.includes("entrega") ||
    texto.includes("frete") ||
    texto.includes("prazo") ||
    texto.includes("rastreio") ||
    texto.includes("pedido")
  ) {
    return "Este protótipo não consulta frete nem rastreia entregas. Essas funções precisam de um servidor e de dados da transportadora.";
  }

  if (texto.includes("login") || texto.includes("conta") || texto.includes("senha")) {
    return "O perfil desta página é apenas local e demonstrativo. Login real, contas e proteção de dados exigem autenticação em um backend.";
  }

  if (
    texto.includes("pagamento") ||
    texto.includes("pagar") ||
    texto.includes("pix") ||
    texto.includes("cartao") ||
    texto.includes("boleto")
  ) {
    return "Esta vitrine não processa pagamentos. Cobranças reais exigem backend e integração segura com um provedor de pagamentos.";
  }

  if (
    texto.includes("nota fiscal") ||
    texto.includes("danfe") ||
    texto.includes("fiscal")
  ) {
    return "Nenhuma nota fiscal é emitida por este protótipo. Emissão fiscal real exige backend e integração com um serviço autorizado.";
  }

  if (
    texto.includes("atendente") ||
    texto.includes("humano") ||
    texto.includes("pessoa")
  ) {
    return "O atendimento humano ao vivo não está conectado. Ele exige um backend real; esta demonstração responde localmente no navegador.";
  }

  if (produto) {
    return `${produto.nome}: ${produto.descricao} Preço demonstrativo: R$ ${produto.preco.toFixed(2).replace(".", ",")}.`;
  }

  if (texto.includes("preco") || texto.includes("valor")) {
    return "Qual produto você quer consultar? Você também pode pedir para ver o catálogo completo.";
  }

  return "Olá! Sou a Celeste, assistente demonstrativa da Help-Tec. Posso ajudar a consultar o catálogo e explicar o que ainda não está conectado neste protótipo.";
}

export default function SuporteCelesteSection({ produtos }) {
  const [mensagens, setMensagens] = useState([
    {
      id: 1,
      autor: "celeste",
      texto: "Oi! Sou a Celeste ✨. Posso ajudar com o catálogo e dúvidas sobre esta demonstração.",
    },
  ]);
  const [entrada, setEntrada] = useState("");

  const enviar = (texto) => {
    const pergunta = texto.trim();
    if (!pergunta) return;

    const agora = Date.now();
    setMensagens((atuais) => [
      ...atuais,
      { id: agora, autor: "cliente", texto: pergunta },
      {
        id: agora + 1,
        autor: "celeste",
        texto: responderCeleste(pergunta, produtos),
      },
    ]);
    setEntrada("");
  };

  const enviarFormulario = (evento) => {
    evento.preventDefault();
    enviar(entrada);
  };

  return (
    <section className="secao-suporte" id="suporte">
      <header className="topo-pagina">
        <span className="tag-destaque">Respostas locais, sem backend</span>
        <h1>Celeste IA &amp; Suporte</h1>
        <p>
          A Celeste usa respostas predefinidas no navegador; não é uma IA em
          nuvem nem conecta a um servidor ou atendente em tempo real.
        </p>
      </header>

      <div className="chat-grid">
        <aside className="card perguntas-celeste">
          <h2>Perguntas rápidas</h2>
          <p>Escolha uma pergunta para conversar com a Celeste:</p>
          <div className="atalhos-celeste">
            {perguntasRapidas.map((pergunta) => (
              <button
                key={pergunta}
                type="button"
                className="btn-carrinho"
                onClick={() => enviar(pergunta)}
              >
                {pergunta}
              </button>
            ))}
          </div>
        </aside>

        <div className="card chat-celeste">
          <div className="cabecalho-chat">
            <h2>✨ Celeste</h2>
            <span className="tag-destaque">Modo local</span>
          </div>

          <div className="mensagens-container" aria-live="polite">
            {mensagens.map((mensagem) => (
              <p
                className={
                  mensagem.autor === "celeste"
                    ? "msg-bolha-celeste"
                    : "msg-bolha-cliente"
                }
                key={mensagem.id}
              >
                {mensagem.texto}
              </p>
            ))}
          </div>

          <form className="form-chat-celeste" onSubmit={enviarFormulario}>
            <label className="sr-only" htmlFor="pergunta-celeste">
              Sua pergunta para a Celeste
            </label>
            <input
              id="pergunta-celeste"
              className="input-busca"
              type="text"
              value={entrada}
              onChange={(evento) => setEntrada(evento.target.value)}
              placeholder="Escreva sua pergunta..."
            />
            <button type="submit" className="btn-primario">
              Enviar
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
