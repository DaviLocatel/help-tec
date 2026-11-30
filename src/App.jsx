import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CardDestaque from "./components/CardDestaque";
import CatalogoSection from "./components/CatalogoSection";
import EquipeSection from "./components/EquipeSection";
import SuporteCelesteSection from "./components/SuporteCelesteSection";
import PedidosSection from "./components/PedidosSection";
import Footer from "./components/Footer";
import { EQUIPE, PRODUTOS } from "./data/dadosHelpTec";

const STORAGE_KEYS = {
  carrinho: "helptec:carrinho",
  pedidos: "helptec:pedidos-demo",
  perfil: "helptec:perfil-demo",
};

function lerLista(chave, validarItem) {
  try {
    const salvo = window.localStorage.getItem(chave);
    if (!salvo) return [];

    const dados = JSON.parse(salvo);
    if (!Array.isArray(dados)) {
      throw new TypeError(`O valor salvo em ${chave} não é uma lista.`);
    }

    return dados.filter(validarItem);
  } catch (erro) {
    console.error(`Não foi possível carregar ${chave} do navegador.`, erro);
    return [];
  }
}

function itemDeCarrinhoValido(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.uid === "string" &&
    Number.isInteger(item.id) &&
    typeof item.nome === "string" &&
    Number.isFinite(item.preco)
  );
}

function pedidoValido(pedido) {
  return (
    pedido !== null &&
    typeof pedido === "object" &&
    Number.isInteger(pedido.id) &&
    typeof pedido.data === "string" &&
    Array.isArray(pedido.itens) &&
    pedido.itens.every(itemDeCarrinhoValido) &&
    Number.isFinite(pedido.total)
  );
}

function lerPerfil() {
  try {
    const salvo = window.localStorage.getItem(STORAGE_KEYS.perfil);
    if (!salvo) return null;

    const perfil = JSON.parse(salvo);
    return perfil && typeof perfil.nome === "string" ? perfil : null;
  } catch (erro) {
    console.error("Não foi possível carregar o perfil local.", erro);
    return null;
  }
}

function formatarPreco(valor) {
  return `R$ ${valor.toFixed(2).replace(".", ",")}`;
}

export default function App() {
  const [abaAtiva, setAbaAtiva] = useState("inicio");
  const [carrinho, setCarrinho] = useState(() =>
    lerLista(STORAGE_KEYS.carrinho, itemDeCarrinhoValido),
  );
  const [pedidos, setPedidos] = useState(() =>
    lerLista(STORAGE_KEYS.pedidos, pedidoValido),
  );
  const [perfil, setPerfil] = useState(lerPerfil);
  const [modalCarrinhoAberto, setModalCarrinhoAberto] = useState(false);
  const [modalPerfilAberto, setModalPerfilAberto] = useState(false);
  const [nomePerfil, setNomePerfil] = useState(() => lerPerfil()?.nome ?? "");
  const [erroPersistencia, setErroPersistencia] = useState("");

  useEffect(() => {
    const dados = [
      [STORAGE_KEYS.carrinho, carrinho],
      [STORAGE_KEYS.pedidos, pedidos],
      [STORAGE_KEYS.perfil, perfil],
    ];
    const falhas = [];

    for (const [chave, valor] of dados) {
      try {
        if (valor === null) {
          window.localStorage.removeItem(chave);
        } else {
          window.localStorage.setItem(chave, JSON.stringify(valor));
        }
      } catch (erro) {
        console.error(`Não foi possível salvar ${chave} no navegador.`, erro);
        falhas.push(chave);
      }
    }

    setErroPersistencia(
      falhas.length
        ? "O navegador não conseguiu salvar alguns dados localmente. Suas alterações podem não permanecer após fechar a página."
        : "",
    );
  }, [carrinho, pedidos, perfil]);

  const adicionarAoCarrinho = (produto) => {
    setCarrinho((itens) => [
      ...itens,
      { ...produto, uid: `${produto.id}-${Date.now()}-${Math.random()}` },
    ]);
  };

  const removerDoCarrinho = (uid) => {
    setCarrinho((itens) => itens.filter((item) => item.uid !== uid));
  };

  const totalCarrinho = carrinho.reduce((total, item) => total + item.preco, 0);

  const finalizarPedidoDemo = () => {
    if (carrinho.length === 0) return;

    const pedido = {
      id: Date.now(),
      data: new Date().toLocaleString("pt-BR"),
      itens: carrinho,
      total: totalCarrinho,
    };

    setPedidos((atuais) => [pedido, ...atuais]);
    setCarrinho([]);
    setModalCarrinhoAberto(false);
    setAbaAtiva("pedidos");
  };

  const salvarPerfilDemo = (evento) => {
    evento.preventDefault();
    const nome = nomePerfil.trim();
    if (!nome) return;

    setPerfil({ nome });
    setModalPerfilAberto(false);
  };

  const destaques = [
    {
      id: 1,
      titulo: "Catálogo de tecnologia",
      texto: "Explore produtos demonstrativos com busca, categorias e preços.",
    },
    {
      id: 2,
      titulo: "Desenvolvido por Davi",
      texto: "Projeto individual criado e desenvolvido por Davi Locatel.",
    },
    {
      id: 3,
      titulo: "Celeste, assistente demonstrativa",
      texto: "Consulte o catálogo e tire dúvidas sobre o protótipo.",
    },
  ];

  return (
    <>
      <Navbar
        totalCarrinho={carrinho.length}
        totalPedidos={pedidos.length}
        perfil={perfil}
        onAbrirCarrinho={() => setModalCarrinhoAberto(true)}
        onAbrirPerfil={() => {
          setNomePerfil(perfil?.nome ?? "");
          setModalPerfilAberto(true);
        }}
        onMudarAba={setAbaAtiva}
        abaAtiva={abaAtiva}
      />

      <main className="container-principal">
        {abaAtiva === "inicio" && (
          <>
            <Hero onIrPara={setAbaAtiva} />
            <section className="grade-cards" id="destaques">
              {destaques.map((item) => (
                <CardDestaque
                  key={item.id}
                  titulo={item.titulo}
                  texto={item.texto}
                />
              ))}
            </section>
          </>
        )}

        {abaAtiva === "catalogo" && (
          <CatalogoSection
            produtos={PRODUTOS}
            onAdicionar={adicionarAoCarrinho}
          />
        )}

        {abaAtiva === "equipe" && <EquipeSection membros={EQUIPE} />}

        {abaAtiva === "suporte" && (
          <SuporteCelesteSection produtos={PRODUTOS} />
        )}

        {abaAtiva === "pedidos" && <PedidosSection pedidos={pedidos} />}
      </main>

      {erroPersistencia && (
        <p className="aviso-persistencia" role="alert">
          {erroPersistencia}
        </p>
      )}

      {modalCarrinhoAberto && (
        <div className="fundo-modal aberto" role="dialog" aria-modal="true">
          <section className="modal-conteudo card form-centralizado-largo modal-carrinho">
            <button
              type="button"
              className="btn-fechar"
              onClick={() => setModalCarrinhoAberto(false)}
              aria-label="Fechar carrinho"
            >
              X
            </button>
            <h2>Seu carrinho</h2>
            <p className="texto-apoio">
              Simulação local: nenhum pagamento será realizado.
            </p>

            {carrinho.length === 0 ? (
              <p>Seu carrinho está vazio.</p>
            ) : (
              <>
                <ul className="itens-carrinho">
                  {carrinho.map((item) => (
                    <li key={item.uid}>
                      <span>{item.nome}</span>
                      <strong>{formatarPreco(item.preco)}</strong>
                      <button
                        type="button"
                        className="btn-remover"
                        onClick={() => removerDoCarrinho(item.uid)}
                      >
                        Remover
                      </button>
                    </li>
                  ))}
                </ul>

                <p className="preco-card">
                  Total demonstrativo: {formatarPreco(totalCarrinho)}
                </p>
                <div className="acoes-carrinho">
                  <button
                    type="button"
                    className="btn-carrinho"
                    onClick={() => setCarrinho([])}
                  >
                    Esvaziar
                  </button>
                  <button
                    type="button"
                    className="btn-primario"
                    onClick={finalizarPedidoDemo}
                  >
                    Registrar pedido de teste
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {modalPerfilAberto && (
        <div className="fundo-modal aberto" role="dialog" aria-modal="true">
          <section className="modal-conteudo card modal-perfil">
            <button
              type="button"
              className="btn-fechar"
              onClick={() => setModalPerfilAberto(false)}
              aria-label="Fechar perfil"
            >
              X
            </button>
            <h2>Perfil de demonstração</h2>
            <p className="texto-apoio">
              Este nome fica salvo somente neste navegador. Não é uma conta nem
              autenticação real.
            </p>
            <form onSubmit={salvarPerfilDemo}>
              <label className="campo-grupo" htmlFor="nome-perfil-demo">
                Nome para exibição
                <input
                  id="nome-perfil-demo"
                  type="text"
                  maxLength={60}
                  value={nomePerfil}
                  onChange={(evento) => setNomePerfil(evento.target.value)}
                  required
                />
              </label>
              <button type="submit" className="btn-primario">
                Salvar neste navegador
              </button>
              {perfil && (
                <button
                  type="button"
                  className="btn-remover"
                  onClick={() => {
                    setPerfil(null);
                    setNomePerfil("");
                    setModalPerfilAberto(false);
                  }}
                >
                  Remover nome salvo
                </button>
              )}
            </form>
          </section>
        </div>
      )}

      <Footer />
    </>
  );
}
