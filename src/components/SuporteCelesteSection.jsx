import { useEffect, useState } from "react";
import { supabase, supabaseConfigError } from "../lib/supabaseClient";

const perguntasRapidas = [
  "Quais produtos estão no catálogo?",
  "Qual é o preço do headset?",
  "Como faço login?",
  "Como funciona a garantia?",
  "Como faço um pagamento?",
  "Como emito uma nota fiscal?",
  "Quero falar com um atendente.",
];

export default function SuporteCelesteSection({ produtos, usuario, papelUsuario }) {
  const [assunto, setAssunto] = useState("");
  const [mensagemTicket, setMensagemTicket] = useState("");
  const [tickets, setTickets] = useState([]);
  const [ticketStatus, setTicketStatus] = useState("");
  const [conversas, setConversas] = useState([]);
  const [conversaAtiva, setConversaAtiva] = useState(null);
  const [mensagensConversa, setMensagensConversa] = useState([]);
  const [mensagemConversa, setMensagemConversa] = useState("");
  const [conversaStatus, setConversaStatus] = useState("");

  useEffect(() => {
    if (!usuario || !supabase) {
      setTickets([]);
      return;
    }

    let ativo = true;
    const carregarTickets = async () => {
      let consulta = supabase
        .from("helptec_tickets")
        .select("id, assunto, mensagem, status, resposta, created_at")
        .order("created_at", { ascending: false });
      if (papelUsuario !== "employee" && papelUsuario !== "owner") {
        consulta = consulta.eq("user_id", usuario.id);
      }
      const { data, error } = await consulta;

      if (!ativo) return;
      if (error) {
        setTicketStatus(`Não foi possível carregar chamados: ${error.message}`);
        return;
      }
      setTickets(data || []);
    };

    void carregarTickets();
    return () => {
      ativo = false;
    };
  }, [usuario, papelUsuario]);

  useEffect(() => {
    if (!usuario || !supabase) {
      setConversas([]);
      setConversaAtiva(null);
      setMensagensConversa([]);
      return;
    }

    let ativo = true;

    const carregarConversas = async () => {
      let consulta = supabase
        .from("helptec_conversas")
        .select("id, customer_id, assigned_employee_id, status, updated_at")
        .neq("status", "encerrada")
        .order("updated_at", { ascending: false });

      if (papelUsuario === "customer") {
        consulta = consulta.eq("customer_id", usuario.id);
      }

      const { data, error } = await consulta;
      if (!ativo) return;
      if (error) {
        setConversaStatus(`Não foi possível carregar atendimentos: ${error.message}`);
        return;
      }

      setConversas(data || []);

      if (papelUsuario === "customer") {
        if (data?.length) {
          setConversaAtiva(data[0]);
        } else {
          const { data: criada, error: erroCriacao } = await supabase
            .from("helptec_conversas")
            .insert([{ customer_id: usuario.id }])
            .select("id, customer_id, assigned_employee_id, status, updated_at")
            .single();
          if (!ativo) return;
          if (erroCriacao) {
            setConversaStatus(`Não foi possível iniciar o atendimento: ${erroCriacao.message}`);
          } else {
            setConversas([criada]);
            setConversaAtiva(criada);
          }
        }
      } else if (data?.length) {
        setConversaAtiva(data[0]);
      }
    };

    void carregarConversas();
    return () => {
      ativo = false;
    };
  }, [usuario, papelUsuario]);

  useEffect(() => {
    if (!conversaAtiva || !supabase) {
      setMensagensConversa([]);
      return;
    }

    let ativo = true;
    const carregarMensagens = async () => {
      const { data, error } = await supabase
        .from("helptec_mensagens")
        .select("id, sender_id, sender_type, content, created_at")
        .eq("conversation_id", conversaAtiva.id)
        .order("created_at", { ascending: true });
      if (!ativo) return;
      if (error) {
        setConversaStatus(`Não foi possível carregar mensagens: ${error.message}`);
        return;
      }
      setMensagensConversa(data || []);
    };

    void carregarMensagens();

    const canal = supabase
      .channel(`helptec-conversa-${conversaAtiva.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "helptec_mensagens",
          filter: `conversation_id=eq.${conversaAtiva.id}`,
        },
        (payload) => {
          setMensagensConversa((atuais) =>
            atuais.some((mensagem) => mensagem.id === payload.new.id)
              ? atuais
              : [...atuais, payload.new],
          );
        },
      )
      .subscribe();

    return () => {
      ativo = false;
      supabase.removeChannel(canal);
    };
  }, [conversaAtiva]);

  const enviarMensagemConversa = async (evento) => {
    evento.preventDefault();
    const texto = mensagemConversa.trim();
    if (!usuario || !conversaAtiva || !texto || !supabase) return;

    setConversaStatus("Enviando mensagem...");
    const senderType = papelUsuario === "employee" || papelUsuario === "owner"
      ? "employee"
      : "customer";

    const { data, error } = await supabase
      .from("helptec_mensagens")
      .insert([{
        conversation_id: conversaAtiva.id,
        sender_id: usuario.id,
        sender_type: senderType,
        content: texto,
      }])
      .select("id, sender_id, sender_type, content, created_at")
      .single();

    if (error) {
      setConversaStatus(`Não foi possível enviar: ${error.message}`);
      return;
    }

    setMensagensConversa((atuais) => [...atuais, data]);
    setMensagemConversa("");
    setConversaStatus("");

    if (senderType === "customer") {
      void supabase.functions.invoke("celeste", {
        body: {
          conversation_id: conversaAtiva.id,
          message: texto,
        },
      }).catch(() => {
        setConversaStatus("A Celeste está indisponível no momento.");
      });
    }
  };

  const enviarTicket = async (evento) => {
    evento.preventDefault();

    if (!usuario) {
      setTicketStatus("Entre na conta para enviar um chamado.");
      return;
    }
    if (!supabase) {
      setTicketStatus(supabaseConfigError);
      return;
    }

    const assuntoLimpo = assunto.trim();
    const mensagemLimpa = mensagemTicket.trim();
    if (!assuntoLimpo || !mensagemLimpa) return;

    setTicketStatus("Enviando chamado...");
    const { data, error } = await supabase
      .from("helptec_tickets")
      .insert([
        {
          user_id: usuario.id,
          assunto: assuntoLimpo,
          mensagem: mensagemLimpa,
        },
      ])
      .select("id, assunto, mensagem, status, resposta, created_at")
      .single();

    if (error) {
      setTicketStatus(`Não foi possível enviar o chamado: ${error.message}`);
      return;
    }

    setTickets((atuais) => [data, ...atuais]);
    setAssunto("");
    setMensagemTicket("");
    setTicketStatus("Chamado enviado e salvo no Supabase.");
  };

  return (
    <section className="secao-suporte" id="suporte">
      <header className="topo-pagina">
        <span className="tag-destaque">Suporte com dados no Supabase</span>
        <h1>Celeste IA &amp; Suporte</h1>
        <p>
          Atendimento conectado à conta autenticada e registrado no banco.
        </p>
      </header>

      {!usuario ? (
        <div className="card estado-vazio" role="status">
          <h2>Entre na conta para acessar a Celeste</h2>
          <p>Mensagens de atendimento exigem autenticação.</p>
        </div>
      ) : (
        <div className="chat-grid">
          <aside className="card perguntas-celeste">
            {papelUsuario === "employee" || papelUsuario === "owner" ? (
              <>
              <h2>Atendimentos</h2>
              {conversas.length === 0 ? (
                <p>Não há conversas abertas.</p>
              ) : (
                conversas.map((conversa) => (
                  <button
                    type="button"
                    className="btn-carrinho"
                    key={conversa.id}
                    onClick={() => setConversaAtiva(conversa)}
                  >
                    Conversa {conversa.id.slice(0, 8)}
                  </button>
                ))
              )}
              </>
            ) : (
              <>
              <h2>Perguntas rápidas</h2>
              {perguntasRapidas.map((pergunta) => (
                <button
                  key={pergunta}
                  type="button"
                  className="btn-carrinho"
                  onClick={() => setMensagemConversa(pergunta)}
                >
                  {pergunta}
                </button>
              ))}
              </>
            )}
            <form className="auth-form" onSubmit={enviarTicket}>
            <h2>Abrir chamado</h2>
            <label className="campo-grupo" htmlFor="assunto-ticket">
              Assunto
              <input
                id="assunto-ticket"
                value={assunto}
                onChange={(evento) => setAssunto(evento.target.value)}
                maxLength={120}
                required
              />
            </label>
            <label className="campo-grupo" htmlFor="mensagem-ticket">
              Mensagem
              <textarea
                id="mensagem-ticket"
                value={mensagemTicket}
                onChange={(evento) => setMensagemTicket(evento.target.value)}
                maxLength={2000}
                required
              />
            </label>
            <button type="submit" className="btn-primario" disabled={!usuario}>
              Enviar chamado
            </button>
            <p role="status" aria-live="polite">{ticketStatus}</p>
            </form>
            {tickets.length > 0 && (
              <div className="atalhos-celeste">
                <h2>Meus chamados</h2>
                {tickets.map((ticket) => (
                  <article className="card" key={ticket.id}>
                    <strong>{ticket.assunto}</strong>
                    <p>{ticket.mensagem}</p>
                    <span className="tag-destaque">{ticket.status}</span>
                    {ticket.resposta && <p>Resposta: {ticket.resposta}</p>}
                  </article>
                ))}
              </div>
            )}
          </aside>

        <div className="card chat-celeste">
          <div className="cabecalho-chat">
            <h2>✨ Celeste</h2>
            <span className="tag-destaque">Atendimento Help-Tec</span>
          </div>
          <div className="mensagens-container" aria-live="polite">
            {mensagensConversa.map((mensagem) => (
              <p
                className={
                  mensagem.sender_type === "customer"
                    ? "msg-bolha-cliente"
                    : "msg-bolha-celeste"
                }
                key={mensagem.id}
              >
                {mensagem.content}
              </p>
            ))}
          </div>
          <form className="form-chat-celeste" onSubmit={enviarMensagemConversa}>
            <label className="sr-only" htmlFor="mensagem-atendimento">Mensagem</label>
            <input
              id="mensagem-atendimento"
              className="input-busca"
              value={mensagemConversa}
              onChange={(evento) => setMensagemConversa(evento.target.value)}
              placeholder="Escreva sua mensagem..."
              maxLength={4000}
              required
            />
            <button type="submit" className="btn-primario">Enviar</button>
          </form>
          <p role="status" aria-live="polite">{conversaStatus}</p>
        </div>
        </div>
      )}
    </section>
  );
}
