export default function PedidosSection({ pedidos }) {
  return (
    <section className="secao-pedidos" id="pedidos">
      <header className="topo-pagina">
        <span className="tag-destaque">Demonstração local</span>
        <h1>Meus Pedidos</h1>
        <p>
          Os pedidos ficam salvos apenas neste navegador. Login, pagamento real,
          emissão fiscal e processamento de pedidos exigem um backend.
        </p>
      </header>

      {pedidos.length === 0 ? (
        <div className="card estado-vazio">
          <h2>Nenhum pedido de demonstração</h2>
          <p>Adicione produtos ao carrinho e registre um pedido de teste.</p>
        </div>
      ) : (
        <div className="lista-pedidos">
          {pedidos.map((pedido) => (
            <article className="card pedido-card" key={pedido.id}>
              <div className="pedido-cabecalho">
                <h2>Pedido de teste #{pedido.id}</h2>
                <span className="tag-destaque">{pedido.data}</span>
              </div>
              <ul>
                {pedido.itens.map((item) => (
                  <li key={item.uid}>
                    {item.nome} — R$ {item.preco.toFixed(2).replace(".", ",")}
                  </li>
                ))}
              </ul>
              <p className="preco-card">
                Total demonstrativo: R$ {pedido.total.toFixed(2).replace(".", ",")}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
