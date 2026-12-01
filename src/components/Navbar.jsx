import { useState } from "react";

export default function Navbar({
  totalCarrinho,
  totalPedidos,
  usuario,
  papelUsuario,
  authLoading,
  onAbrirCarrinho,
  onAbrirAuth,
  onSair,
  onMudarAba,
  abaAtiva,
}) {
  const [menuAberto, setMenuAberto] = useState(false);
  const nomeUsuario =
    usuario?.user_metadata?.full_name ||
    usuario?.email;
  const statusUsuario = authLoading
    ? "Verificando acesso"
    : papelUsuario === "owner"
      ? "Dono"
      : papelUsuario === "employee"
        ? "Funcionário"
        : usuario
          ? "Acesso não atribuído"
          : "Visitante";

  const navegar = (evento, aba) => {
    evento.preventDefault();
    onMudarAba(aba);
    setMenuAberto(false);
  };

  return (
    <header className="cabecalho">
      <nav className="navbar">
        <a
          href="#inicio"
          className="logo-link"
          onClick={(evento) => navegar(evento, "inicio")}
        >
          <img src="/hp.png" alt="Logo Help-Tec" className="logo-img" />
          <span className="logo-texto">Help-Tec</span>
        </a>

        <button
          type="button"
          className="menu-btn"
          onClick={() => setMenuAberto((aberto) => !aberto)}
          aria-label={menuAberto ? "Fechar Menu" : "Abrir Menu"}
          aria-expanded={menuAberto}
        >
          ☰
        </button>

        <div className={`menu-colapsavel ${menuAberto ? "aberto" : ""}`}>
          <ul className="menu-lista">
            <li>
              <a
                href="#inicio"
                className={abaAtiva === "inicio" ? "ativo" : ""}
                onClick={(evento) => navegar(evento, "inicio")}
              >
                Início
              </a>
            </li>
            <li>
              <a
                href="#catalogo"
                className={abaAtiva === "catalogo" ? "ativo" : ""}
                onClick={(evento) => navegar(evento, "catalogo")}
              >
                Catálogo
              </a>
            </li>
            <li>
              <a
                href="#equipe"
                className={abaAtiva === "equipe" ? "ativo" : ""}
                onClick={(evento) => navegar(evento, "equipe")}
              >
                Sobre o Projeto
              </a>
            </li>
            <li>
              <a
                href="#suporte"
                className={abaAtiva === "suporte" ? "ativo" : ""}
                onClick={(evento) => navegar(evento, "suporte")}
              >
                Celeste IA
              </a>
            </li>
            <li>
              <a
                href="#pedidos"
                className={abaAtiva === "pedidos" ? "ativo" : ""}
                onClick={(evento) => navegar(evento, "pedidos")}
              >
                Pedidos ({totalPedidos})
              </a>
            </li>
            <li>
              <button
                type="button"
                className="btn-carrinho-nav"
                onClick={onAbrirCarrinho}
              >
                🛒 Carrinho (<span>{totalCarrinho}</span>)
              </button>
            </li>
          </ul>

          <div className="painel-usuario-nav">
            <img src="/davi.png" alt="Avatar do Usuário" className="avatar-mini" />
            <div className="info-usuario-nav">
              {usuario ? (
                <>
                  <span className="nome-usuario-nav">{nomeUsuario}</span>
                  <span className="status-usuario-nav">{statusUsuario}</span>
                </>
              ) : (
                <span className="nome-usuario-nav">
                  {authLoading ? "Verificando..." : "Visitante"}
                </span>
              )}
            </div>
            <button
              type="button"
              className="link-login-nav"
              onClick={usuario ? onSair : onAbrirAuth}
              disabled={authLoading}
            >
              {usuario ? "Sair" : "Faça login"}
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}
