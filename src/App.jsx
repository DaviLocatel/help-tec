import { useEffect, useState } from "react";
import AuthModal from "./components/AuthModal";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CardDestaque from "./components/CardDestaque";
import CatalogoSection from "./components/CatalogoSection";
import EquipeSection from "./components/EquipeSection";
import SuporteCelesteSection from "./components/SuporteCelesteSection";
import PedidosSection from "./components/PedidosSection";
import Footer from "./components/Footer";
import { EQUIPE, PRODUTOS } from "./data/dadosHelpTec";
import { supabase } from "./lib/supabaseClient";

const STORAGE_KEYS = {
  carrinho: "helptec:carrinho",
  pedidos: "helptec:pedidos-demo",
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

function formatarPreco(valor) {
  return `R$ ${valor.toFixed(2).replace(".", ",")}`;
}

function mensagemErro(erro) {
  return erro instanceof Error
    ? erro.message
    : "Ocorreu um erro inesperado. Tente novamente.";
}

export default function App() {
  const [abaAtiva, setAbaAtiva] = useState("inicio");
  const [carrinho, setCarrinho] = useState(() =>
    lerLista(STORAGE_KEYS.carrinho, itemDeCarrinhoValido),
  );
  const [pedidos, setPedidos] = useState(() =>
    lerLista(STORAGE_KEYS.pedidos, pedidoValido),
  );
  const [usuario, setUsuario] = useState(null);
  const [papelUsuario, setPapelUsuario] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [modalCarrinhoAberto, setModalCarrinhoAberto] = useState(false);
  const [modalAuthAberto, setModalAuthAberto] = useState(false);
  const [erroPersistencia, setErroPersistencia] = useState("");

  useEffect(() => {
    const dados = [
      [STORAGE_KEYS.carrinho, carrinho],
      [STORAGE_KEYS.pedidos, pedidos],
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
  }, [carrinho, pedidos]);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let ativo = true;

    const aplicarSessao = async (sessao) => {
      if (!ativo) return;

      if (!sessao) {
        setUsuario(null);
        setPapelUsuario(null);
        setAuthError("");
        setAuthLoading(false);
        return;
      }

      setUsuario(sessao.user);
      setAuthLoading(true);

      try {
        const { data, error } = await supabase
          .from("helptec_user_roles")
          .select("role")
          .eq("user_id", sessao.user.id)
          .maybeSingle();

        if (!ativo) return;

        if (error) {
          setPapelUsuario(null);
          setAuthError(`Não foi possível verificar o acesso: ${error.message}`);
        } else {
          setPapelUsuario(data?.role ?? null);
          setAuthError(
            data
              ? ""
              : "Esta conta ainda não recebeu acesso de funcionário ou dono.",
          );
        }
      } catch (error) {
        if (!ativo) return;
        setPapelUsuario(null);
        setAuthError(
          `Não foi possível verificar o acesso: ${mensagemErro(error)}`,
        );
      } finally {
        if (ativo) setAuthLoading(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (evento === "INITIAL_SESSION") return;
      if (!sessao) {
        void aplicarSessao(null);
        return;
      }

      window.setTimeout(() => {
        void aplicarSessao(sessao);
      }, 0);
    });

    const carregarSessao = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!ativo) return;

        if (error) {
          setAuthError(`Não foi possível carregar a sessão: ${error.message}`);
          setAuthLoading(false);
          return;
        }

        await aplicarSessao(data.session);
      } catch (error) {
        if (!ativo) return;
        setAuthError(
          `Não foi possível carregar a sessão: ${mensagemErro(error)}`,
        );
        setAuthLoading(false);
      }
    };

    void carregarSessao();

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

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

  const autenticarUsuario = (novoUsuario, papel) => {
    setUsuario(novoUsuario);
    setPapelUsuario(papel);
    setAuthError("");
  };

  const sairDaConta = async () => {
    if (!supabase) return;
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(`Não foi possível sair da conta: ${error.message}`);
        setAuthLoading(false);
        return;
      }
      setUsuario(null);
      setPapelUsuario(null);
      setAuthError("");
      setAuthLoading(false);
    } catch (error) {
      setAuthError(`Não foi possível sair da conta: ${mensagemErro(error)}`);
      setAuthLoading(false);
    }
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
        usuario={usuario}
        papelUsuario={papelUsuario}
        authLoading={authLoading}
        onAbrirCarrinho={() => setModalCarrinhoAberto(true)}
        onAbrirAuth={() => setModalAuthAberto(true)}
        onSair={sairDaConta}
        onMudarAba={setAbaAtiva}
        abaAtiva={abaAtiva}
      />

      {authError && (
        <p className="auth-global-error" role="alert">
          {authError}
        </p>
      )}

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

      {modalAuthAberto && (
        <AuthModal
          onClose={() => setModalAuthAberto(false)}
          onAuthenticated={autenticarUsuario}
        />
      )}

      <Footer />
    </>
  );
}
