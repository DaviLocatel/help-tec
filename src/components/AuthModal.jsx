import { useState } from "react";
import { supabase, supabaseConfigError } from "../lib/supabaseClient";

const roles = {
  employee: "funcionário",
  owner: "dono",
};

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : "Ocorreu um erro inesperado. Tente novamente.";
}

export default function AuthModal({ onClose, onAuthenticated }) {
  const [modo, setModo] = useState("login");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);

  const trocarModo = (novoModo) => {
    setModo(novoModo);
    setErro("");
    setAviso("");
  };

  const entrar = async (evento) => {
    evento.preventDefault();
    setErro("");
    setAviso("");

    const papelSolicitado = evento.nativeEvent.submitter?.value;
    if (!roles[papelSolicitado]) {
      setErro("Escolha entrar como funcionário ou como dono.");
      return;
    }

    if (!supabase) {
      setErro(supabaseConfigError);
      return;
    }

    setEnviando(true);
    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        });

      if (authError) {
        setErro(authError.message);
        return;
      }

      const { data: papelData, error: papelError } = await supabase
        .from("helptec_user_roles")
        .select("role")
        .eq("user_id", authData.user.id)
        .maybeSingle();

      if (papelError) {
        const { error: logoutError } = await supabase.auth.signOut();
        setErro(
          logoutError
            ? `Não foi possível verificar o acesso nem encerrar a sessão: ${logoutError.message}`
            : `Não foi possível verificar o papel da conta. Confira a tabela e as políticas do Supabase. ${papelError.message}`,
        );
        return;
      }

      if (papelData?.role !== papelSolicitado) {
        const { error: logoutError } = await supabase.auth.signOut();
        const mensagem =
          `Esta conta não está autorizada como ${roles[papelSolicitado]}. O papel deve ser atribuído pelo administrador no Supabase.`;
        setErro(
          logoutError
            ? `${mensagem} Não foi possível encerrar a sessão: ${logoutError.message}`
            : mensagem,
        );
        return;
      }

      onAuthenticated(authData.user, papelData.role);
      onClose();
    } catch (error) {
      setErro(getErrorMessage(error));
    } finally {
      setEnviando(false);
    }
  };

  const criarConta = async (evento) => {
    evento.preventDefault();
    setErro("");
    setAviso("");

    if (!supabase) {
      setErro(supabaseConfigError);
      return;
    }

    setEnviando(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: {
          data: { full_name: nome.trim() },
        },
      });

      if (error) {
        setErro(error.message);
        return;
      }

      if (data.session) {
        const { error: logoutError } = await supabase.auth.signOut();
        if (logoutError) {
          setErro(
            `Conta criada, mas não foi possível encerrar a sessão inicial: ${logoutError.message}`,
          );
          return;
        }
      }

      setSenha("");
      setAviso(
        "Conta criada. Se a confirmação de e-mail estiver habilitada, confirme o endereço. Depois, o administrador precisa atribuir o acesso no Supabase.",
      );
    } catch (error) {
      setErro(getErrorMessage(error));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="fundo-modal aberto" role="dialog" aria-modal="true">
      <section className="modal-conteudo card auth-modal">
        <button
          type="button"
          className="btn-fechar"
          onClick={onClose}
          aria-label="Fechar autenticação"
        >
          X
        </button>

        <h2>{modo === "login" ? "Entrar na Help-Tec" : "Criar conta"}</h2>
        <p className="texto-apoio">
          Funcionário e dono são papéis verificados pelo banco, não escolhidos
          pelo cadastro.
        </p>

        {!supabase && (
          <p className="auth-mensagem auth-config-message" role="alert">
            {supabaseConfigError}
          </p>
        )}

        <div className="auth-modos" role="tablist" aria-label="Acesso">
          <button
            type="button"
            role="tab"
            aria-selected={modo === "login"}
            className={modo === "login" ? "auth-modo ativo" : "auth-modo"}
            onClick={() => trocarModo("login")}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modo === "cadastro"}
            className={modo === "cadastro" ? "auth-modo ativo" : "auth-modo"}
            onClick={() => trocarModo("cadastro")}
          >
            Criar conta
          </button>
        </div>

        {modo === "login" ? (
          <form className="auth-form" onSubmit={entrar}>
            <label className="campo-grupo" htmlFor="auth-email-login">
              E-mail
              <input
                id="auth-email-login"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
                required
              />
            </label>
            <label className="campo-grupo" htmlFor="auth-senha-login">
              Senha
              <input
                id="auth-senha-login"
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(evento) => setSenha(evento.target.value)}
                required
              />
            </label>
            <div className="auth-papeis">
              <button
                type="submit"
                name="role"
                value="employee"
                className="btn-auth-papel"
                disabled={!supabase || enviando}
              >
                Entrar como funcionário
              </button>
              <button
                type="submit"
                name="role"
                value="owner"
                className="btn-auth-papel"
                disabled={!supabase || enviando}
              >
                Entrar como dono
              </button>
            </div>
          </form>
        ) : (
          <form className="auth-form" onSubmit={criarConta}>
            <label className="campo-grupo" htmlFor="auth-nome-cadastro">
              Nome
              <input
                id="auth-nome-cadastro"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={nome}
                onChange={(evento) => setNome(evento.target.value)}
                required
              />
            </label>
            <label className="campo-grupo" htmlFor="auth-email-cadastro">
              E-mail
              <input
                id="auth-email-cadastro"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(evento) => setEmail(evento.target.value)}
                required
              />
            </label>
            <label className="campo-grupo" htmlFor="auth-senha-cadastro">
              Senha
              <input
                id="auth-senha-cadastro"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={senha}
                onChange={(evento) => setSenha(evento.target.value)}
                required
              />
            </label>
            <button
              type="submit"
              className="btn-primario"
              disabled={!supabase || enviando}
            >
              Criar conta
            </button>
            <p className="auth-nota">
              O cadastro não concede automaticamente acesso de funcionário ou
              dono.
            </p>
          </form>
        )}

        {erro && (
          <p className="auth-mensagem auth-mensagem-erro" role="alert">
            {erro}
          </p>
        )}
        {aviso && (
          <p className="auth-mensagem auth-mensagem-sucesso" role="status">
            {aviso}
          </p>
        )}
      </section>
    </div>
  );
}
