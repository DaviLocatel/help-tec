import { useEffect, useState } from "react";
import AuthModal from "./components/AuthModal";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CardDestaque from "./components/CardDestaque";
import CatalogoSection from "./components/CatalogoSection";
import EquipeSection from "./components/EquipeSection";
import SuporteCelesteSection from "./components/SuporteCelesteSection";
import PedidosSection from "./components/PedidosSection";
import ProductDetails from "./components/ProductDetails";
import Footer from "./components/Footer";
import { EQUIPE, PRODUTOS } from "./data/dadosHelpTec";
import {
  supabase,
  supabaseConfigError,
} from "./lib/supabaseClient";

const STORAGE_KEYS = {
  carrinho: "helptec:carrinho",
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
  const [produtoSelecionadoId, setProdutoSelecionadoId] = useState(null);
  const [produtos, setProdutos] = useState(PRODUTOS);
  const [favoritos, setFavoritos] = useState([]);
  const [carrinhoServidorCarregado, setCarrinhoServidorCarregado] =
    useState(false);
  const [carrinho, setCarrinho] = useState(() =>
    lerLista(STORAGE_KEYS.carrinho, itemDeCarrinhoValido).map((item) => ({
      ...item,
      quantidade: Number.isInteger(item.quantidade) && item.quantidade > 0
        ? item.quantidade
        : 1,
    })),
  );
  const [pedidos, setPedidos] = useState([]);
  const [usuario, setUsuario] = useState(null);
  const [papelUsuario, setPapelUsuario] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [pedidosLoading, setPedidosLoading] = useState(false);
  const [pedidosError, setPedidosError] = useState("");
  const [pedidoSaving, setPedidoSaving] = useState(false);
  const [pedidoStatus, setPedidoStatus] = useState("");
  const [modalCarrinhoAberto, setModalCarrinhoAberto] = useState(false);
  const [modalAuthAberto, setModalAuthAberto] = useState(false);
  const [erroPersistencia, setErroPersistencia] = useState("");

  useEffect(() => {
    const lerRota = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash.startsWith("produto/")) {
        setProdutoSelecionadoId(Number(hash.slice("produto/".length)));
        setAbaAtiva("produto");
      } else if (["inicio", "catalogo", "equipe", "suporte", "pedidos"].includes(hash)) {
        setAbaAtiva(hash);
        setProdutoSelecionadoId(null);
      }
    };
    lerRota();
    window.addEventListener("hashchange", lerRota);
    return () => window.removeEventListener("hashchange", lerRota);
  }, []);

  useEffect(() => {
    if (!supabase) return;

    let ativo = true;
    const carregarProdutos = async () => {
      try {
        const { data, error } = await supabase
          .from("helptec_produtos")
          .select("id, nome, categoria, preco, imagem, fallback, descricao, especificacoes")
          .order("id");

        if (!ativo) return;
        if (error) throw error;
        if (data?.length) setProdutos(data);
      } catch (erro) {
        if (!ativo) return;
        console.error("Não foi possível carregar produtos do Supabase.", erro);
      }
    };

    void carregarProdutos();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.carrinho,
        JSON.stringify(carrinho),
      );
      setErroPersistencia("");
    } catch (erro) {
      console.error("Não foi possível salvar o carrinho no navegador.", erro);
      setErroPersistencia(
        "O navegador não conseguiu salvar o carrinho localmente.",
      );
    }
  }, [carrinho]);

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
              : "Esta conta não recebeu um papel de acesso.",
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

  useEffect(() => {
    if (!usuario) {
      setPedidos([]);
      setPedidosError("");
      setPedidosLoading(false);
      return;
    }

    if (!supabase) {
      setPedidosError(supabaseConfigError);
      setPedidosLoading(false);
      return;
    }

    let ativo = true;

    const carregarPedidos = async () => {
      setPedidosLoading(true);
      setPedidosError("");
      try {
        const { data, error } = await supabase
          .from("helptec_pedidos")
          .select("id, itens, total, status, tracking_code, created_at")
          .eq("user_id", usuario.id)
          .order("created_at", { ascending: false });

        if (!ativo) return;
        if (error) throw error;
        setPedidos(data || []);
      } catch (erro) {
        if (!ativo) return;
        setPedidos([]);
        setPedidosError(
          `Não foi possível carregar os pedidos: ${mensagemErro(erro)}`,
        );
      } finally {
        if (ativo) setPedidosLoading(false);
      }
    };

    void carregarPedidos();
    return () => {
      ativo = false;
    };
  }, [usuario]);

  useEffect(() => {
    if (!usuario || !supabase) {
      setFavoritos([]);
      setCarrinhoServidorCarregado(false);
      return;
    }

    let ativo = true;

    const carregarDadosDoUsuario = async () => {
      setCarrinhoServidorCarregado(false);
      try {
        const [{ data: favoritosData, error: favoritosError },
          { data: carrinhoData, error: carrinhoError }] =
          await Promise.all([
            supabase
              .from("helptec_favoritos")
              .select("product_id")
              .eq("user_id", usuario.id),
            supabase
              .from("helptec_carrinhos")
              .select("itens")
              .eq("user_id", usuario.id)
              .maybeSingle(),
          ]);

        if (!ativo) return;
        if (favoritosError) throw favoritosError;
        if (carrinhoError) throw carrinhoError;

        setFavoritos(
          (favoritosData || []).map((item) => item.product_id),
        );

        if (carrinhoData?.itens && Array.isArray(carrinhoData.itens)) {
          setCarrinho(
            carrinhoData.itens
              .filter(itemDeCarrinhoValido)
              .map((item) => ({
                ...item,
                quantidade: Number.isInteger(item.quantidade) && item.quantidade > 0
                  ? item.quantidade
                  : 1,
              })),
          );
        }
      } catch (erro) {
        if (!ativo) return;
        setPedidosError(
          `Não foi possível carregar favoritos ou carrinho: ${mensagemErro(erro)}`,
        );
      } finally {
        if (ativo) setCarrinhoServidorCarregado(true);
      }
    };

    void carregarDadosDoUsuario();
    return () => {
      ativo = false;
    };
  }, [usuario]);

  useEffect(() => {
    if (!usuario || !supabase || !carrinhoServidorCarregado) return;

    const salvarCarrinho = async () => {
      try {
        const itens = carrinho.map(({ id, nome, preco, uid, quantidade }) => ({
          id,
          nome,
          preco,
          uid,
          quantidade,
        }));
        const { error } = await supabase
          .from("helptec_carrinhos")
          .upsert(
            {
              user_id: usuario.id,
              itens,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" },
          );
        if (error) throw error;
      } catch (erro) {
        setErroPersistencia(
          `Não foi possível sincronizar o carrinho: ${mensagemErro(erro)}`,
        );
      }
    };

    void salvarCarrinho();
  }, [usuario, carrinho, carrinhoServidorCarregado]);

  const adicionarAoCarrinho = (produto) => {
    setCarrinho((itens) => {
      const existente = itens.find((item) => item.id === produto.id);
      if (existente) {
        return itens.map((item) =>
          item.id === produto.id
            ? { ...item, quantidade: item.quantidade + 1 }
            : item,
        );
      }
      return [
        ...itens,
        {
          id: produto.id,
          nome: produto.nome,
          preco: Number(produto.preco),
          imagem: produto.imagem,
          uid: `${produto.id}-${Date.now()}`,
          quantidade: 1,
        },
      ];
    });
    setPedidoStatus(`${produto.nome} adicionado ao carrinho.`);
  };

  const alterarQuantidade = (id, diferenca) => {
    setCarrinho((itens) =>
      itens
        .map((item) =>
          item.id === id
            ? { ...item, quantidade: item.quantidade + diferenca }
            : item,
        )
        .filter((item) => item.quantidade > 0),
    );
  };

  const alternarFavorito = async (produtoId) => {
    if (!usuario) {
      setModalAuthAberto(true);
      return;
    }
    if (!supabase) {
      setPedidoStatus("O Supabase não está configurado.");
      return;
    }

    const marcado = favoritos.includes(produtoId);
    setFavoritos((atuais) =>
      marcado
        ? atuais.filter((id) => id !== produtoId)
        : [...atuais, produtoId],
    );

    try {
      if (marcado) {
        const { error } = await supabase
          .from("helptec_favoritos")
          .delete()
          .eq("user_id", usuario.id)
          .eq("product_id", produtoId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("helptec_favoritos")
          .insert([{ user_id: usuario.id, product_id: produtoId }]);
        if (error) throw error;
      }
    } catch (erro) {
      setFavoritos((atuais) =>
        marcado
          ? [...atuais, produtoId]
          : atuais.filter((id) => id !== produtoId),
      );
      setPedidoStatus(
        `Não foi possível atualizar favoritos: ${mensagemErro(erro)}`,
      );
    }
  };

  const removerDoCarrinho = (uid) => {
    setCarrinho((itens) => {
      const removido = itens.find((item) => item.uid === uid);
      if (removido) {
        setPedidoStatus(`${removido.nome} removido do carrinho.`);
      }
      return itens.filter((item) => item.uid !== uid);
    });
  };

  const totalCarrinho = carrinho.reduce(
    (total, item) => total + item.preco * item.quantidade,
    0,
  );

  const finalizarPedido = async () => {
    if (carrinho.length === 0) return;
    if (!usuario) {
      setPedidoStatus("Entre na conta antes de registrar um pedido.");
      setModalCarrinhoAberto(false);
      setModalAuthAberto(true);
      return;
    }
    if (!supabase) {
      setPedidoStatus("O Supabase não está configurado.");
      return;
    }

    setPedidoSaving(true);
    setPedidoStatus("Registrando pedido no Supabase...");

    const itens = carrinho.map(({ id, quantidade }) => ({
      id,
      quantidade,
    }));

    try {
      const { data, error } = await supabase.rpc(
        "helptec_create_order",
        { p_itens: itens },
      );

      if (error) throw error;

      setPedidos((atuais) => [data, ...atuais]);
      setCarrinho([]);
      setPedidoStatus("Pedido registrado com sucesso no Supabase.");
      setModalCarrinhoAberto(false);
      setAbaAtiva("pedidos");
    } catch (erro) {
      setPedidoStatus(
        `Não foi possível registrar o pedido: ${mensagemErro(erro)}`,
      );
    } finally {
      setPedidoSaving(false);
    }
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
      texto: "Explore produtos de tecnologia com busca, categorias e preços.",
    },
    {
      id: 2,
      titulo: "Desenvolvido por Davi",
      texto: "Projeto individual criado e desenvolvido por Davi Locatel.",
    },
    {
      id: 3,
      titulo: "Celeste, assistente da Help-Tec",
      texto: "Consulte o catálogo e tire dúvidas sobre pedidos e suporte.",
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
        onMudarAba={(aba) => {
          window.location.hash = aba;
        }}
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
            produtos={produtos}
            onAdicionar={adicionarAoCarrinho}
            favoritos={favoritos}
            onAlternarFavorito={alternarFavorito}
            onAbrirProduto={(id) => {
              window.location.hash = `produto/${id}`;
            }}
          />
        )}

        {abaAtiva === "produto" && (
          <ProductDetails
            produto={produtos.find((item) => item.id === produtoSelecionadoId)}
            onVoltar={() => {
              window.location.hash = "catalogo";
            }}
            onAdicionar={adicionarAoCarrinho}
          />
        )}

        {abaAtiva === "equipe" && <EquipeSection membros={EQUIPE} />}

        {abaAtiva === "suporte" && (
          <SuporteCelesteSection
            produtos={produtos}
            usuario={usuario}
            papelUsuario={papelUsuario}
          />
        )}

        {abaAtiva === "pedidos" && (
          <PedidosSection
            pedidos={pedidos}
            carregando={pedidosLoading}
            erro={pedidosError}
            usuarioLogado={Boolean(usuario)}
            status={pedidoStatus}
          />
        )}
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
              Confirmação de pedido: o pagamento será definido pelo canal de cobrança autorizado.
            </p>

            {carrinho.length === 0 ? (
              <p>Seu carrinho está vazio.</p>
            ) : (
              <>
                <ul className="itens-carrinho">
                  {carrinho.map((item) => (
                    <li key={item.uid}>
                      <span>{item.nome}</span>
                      <div className="controle-quantidade" aria-label={`Quantidade de ${item.nome}`}>
                        <button
                          type="button"
                          onClick={() => alterarQuantidade(item.id, -1)}
                          aria-label={`Diminuir quantidade de ${item.nome}`}
                        >
                          −
                        </button>
                        <span aria-live="polite">{item.quantidade}</span>
                        <button
                          type="button"
                          onClick={() => alterarQuantidade(item.id, 1)}
                          aria-label={`Aumentar quantidade de ${item.nome}`}
                        >
                          +
                        </button>
                      </div>
                      <strong>{formatarPreco(item.preco * item.quantidade)}</strong>
                      <button
                        type="button"
                        className="btn-remover"
                        onClick={() => removerDoCarrinho(item.uid)}
                        aria-label={`Remover ${item.nome} do carrinho`}
                      >
                        Remover
                      </button>
                    </li>
                  ))}
                </ul>

                <p className="preco-card">
                  Total do pedido: {formatarPreco(totalCarrinho)}
                </p>
                <div className="acoes-carrinho">
                  <button
                    type="button"
                    className="btn-carrinho"
                    onClick={() => {
                      setCarrinho([]);
                      setPedidoStatus("Carrinho esvaziado.");
                    }}
                  >
                    Esvaziar
                  </button>
                  <button
                    type="button"
                    className="btn-primario"
                    onClick={finalizarPedido}
                    disabled={pedidoSaving}
                    aria-describedby="pedido-status"
                  >
                    {pedidoSaving
                      ? "Registrando no Supabase..."
                      : "Registrar pedido no Supabase"}
                  </button>
                  <p
                    id="pedido-status"
                    className="aviso-sucesso"
                    role="status"
                    aria-live="polite"
                  >
                    {pedidoStatus}
                  </p>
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
