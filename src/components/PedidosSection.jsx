export default function PedidosSection({
  pedidos,
  carregando,
  erro,
  usuarioLogado,
  status,
}) {
  return (
    <section className="secao-pedidos" id="pedidos">
      <header className="topo-pagina">
        <span className="tag-destaque">Dados no Supabase</span>
        <h1>Meus Pedidos</h1>
        <p>
          Os pedidos são buscados do banco na nuvem e vinculados à conta
          autenticada. Nenhum dado pessoal é salvo no localStorage.
        </p>
      </header>

      <p role="status" aria-live="polite">
        {status}
      </p>

      {erro && (
        <p className="auth-mensagem auth-mensagem-erro" role="alert">
          {erro}
        </p>
      )}

      {!usuarioLogado ? (
        <div className="card estado-vazio">
          <h2>Entre na conta para ver os pedidos</h2>
          <p>
            Os pedidos ficam separados por usuário e persistem no Supabase.
          </p>
        </div>
      ) : carregando ? (
        <div className="card estado-vazio" role="status" aria-live="polite">
          <h2>Carregando pedidos...</h2>
        </div>
      ) : pedidos.length === 0 ? (
        <div className="card estado-vazio">
          <h2>Nenhum pedido registrado</h2>
          <p>Adicione produtos ao carrinho e registre o pedido no Supabase.</p>
        </div>
      ) : (
        <div className="lista-pedidos">
          {pedidos.map((pedido) => (
            <article className="card pedido-card" key={pedido.id}>
              <div className="pedido-cabecalho">
                <h2>Pedido #{pedido.id.slice(0, 8)}</h2>
                <span className="tag-destaque">
                  {new Date(pedido.created_at).toLocaleString("pt-BR")}
                </span>
              </div>
              <p>
                Status: <strong>{pedido.status || "registrado"}</strong>
              </p>
              {pedido.tracking_code && (
                <p>Rastreio: <strong>{pedido.tracking_code}</strong></p>
              )}
              <ul>
                {pedido.itens.map((item, indice) => (
                  <li key={`${item.id}-${indice}`}>
                    {item.nome} — R$ {Number(item.preco).toFixed(2).replace(".", ",")}
                  </li>
                ))}
              </ul>
              <p className="preco-card">
                Total: R$ {Number(pedido.total).toFixed(2).replace(".", ",")}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
